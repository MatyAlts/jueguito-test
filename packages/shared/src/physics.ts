import { builtinMaps } from "./maps.js";
import { extrasKey, houseExtraSolids, type HouseExtras } from "./content/house-extras.js";
import { createPhysicsFixtures,type PropBody } from "./physics-fixtures.js";
import { parcelsPerDock } from "./content/docks.js";
import { neighborhoodItems } from "./content/props.js";
import { NeighborhoodLayout } from "./layout.js";
import type { BarrioMap } from "./workshop.js";
import RAPIER from "@dimforge/rapier3d-compat";
import type { InputIntent, PropState, Vec3 } from "./protocol.js";

import { movement } from "./content/movement.js";

const initialized = RAPIER.init();
const height = movement.radius + movement.capsuleHalfSegment;
const zero = { x: 0, y: 0, z: 0 };
const ticksPerSecond = 30;
/** Tiempo que un paquete de corralón puede quedar abandonado antes de volver. */
export const strandedSeconds = 20;

interface ActorBody {
  body: RAPIER.RigidBody;
  intent?: InputIntent;
  jump: boolean;
  groundedAt: number;
  action: InputIntent["action"];
  downUntil: number;
  protectedUntil: number;
  lastInput: number;
  chargeStarted: number | null;
  /** Arranque y frenado graduales: los vecinos humanos sí, los bots siguen su ruta al pie de la letra. */
  smooth: boolean;
  /** Último tic en que se pidió saltar; sirve de ventana antes de aterrizar. */
  jumpAskedAt: number;
  boostUntil: number;
  /** Aguante para correr, en segundos (ODD-09). */
  stamina: number;
  /** Se quedó sin aguante: no corre hasta recuperar un 30 %. */
  winded: boolean;
  /** Último tic en que corrió; el aguante vuelve después de un respiro. */
  ranAt: number;
}
export class NeighborhoodPhysics {
  private readonly world = new RAPIER.World({ x: 0, y: movement.gravity, z: 0 });
  private readonly builtStages = new Map<number,string>();
  private readonly walls = new Map<string,RAPIER.Collider>();
  private readonly extras = new Map<number,RAPIER.Collider[]>();
  private readonly extrasStages = new Map<number,string>();
  private readonly events = new RAPIER.EventQueue(true);
  private readonly actors = new Map<string, ActorBody>();
  private readonly objects = new Map<string, PropBody>();
  tick = 0;

  static async create(map?:BarrioMap) {
    await initialized;
    return new NeighborhoodPhysics(new NeighborhoodLayout(map??builtinMaps[0]));
  }

  private constructor(readonly layout:NeighborhoodLayout) {
    this.world.timestep = 1 / ticksPerSecond;
    createPhysicsFixtures(this.world,this.objects,this.layout);
  }

  syncConstruction(houses: readonly ({team:number;built:number;style?:number}&HouseExtras)[]) {
    for (const house of houses) {
      // Ambientes y muebles comprados (ODD-09): también frenan.
      const extras=extrasKey(house);
      if (this.extrasStages.get(house.team)!==extras) {
        this.extrasStages.set(house.team,extras);
        for (const collider of this.extras.get(house.team)??[]) this.world.removeCollider(collider,true);
        this.extras.set(house.team,houseExtraSolids(house).map(local=>{
          const s=this.layout.solid(this.layout.plot(house.team),local);
          return this.world.createCollider(RAPIER.ColliderDesc.cuboid(s.width/2,s.height/2,s.depth/2).setTranslation(s.x,s.y,s.z));
        }));
      }
    }
    for (const {team,built,style} of houses) {
      const stage=built+":"+style;
      if (this.builtStages.get(team) === stage) continue;
      this.builtStages.set(team,stage);
      const plot=this.layout.plot(team),x=0,z=0;
      const segments = [
        [4,x,1.53,z-2.44,8,2.7,.18], [5,x-3.95,1.53,z,.18,2.7,5],
        [6,x+3.95,1.53,z,.18,2.7,5], [12,x,1.25,z+2.5,1.48,2.14,.16],
        // Frentes de cada estilo: chapa de la casilla y postigos del chalet.
        [6,-2.22,1.4,2.48,2.7,2.5,.12,0], [6,-2.35,1.34,2.51,1.45,1.02,.16,2], [6,2.35,1.34,2.51,1.45,1.02,.16,2],
      ];
      for (const [index,[at,cx,cy,cz,w,h,d,only]] of segments.entries()) {
        const key = team+"-"+index, collider = this.walls.get(key);
        const standing = built >= at && (only === undefined || only === style);
        if (standing && !collider) {
          const s=this.layout.solid(plot,{x:cx,y:cy,z:cz,width:w,height:h,depth:d});
          this.walls.set(key,this.world.createCollider(RAPIER.ColliderDesc.cuboid(s.width/2,s.height/2,s.depth/2).setTranslation(s.x,s.y,s.z)));
        } else if (!standing && collider) {
          this.world.removeCollider(collider,true);
          this.walls.delete(key);
        }
      }
    }
  }

  stockMaterials() {
    for (let team = 0; team < 4; team++) for (let slot = 0; slot < parcelsPerDock; slot++) {
      const id = `material-${team}-${slot}`;
      const depot = this.layout.dock(team,slot);
      const previous = this.objects.get(id);
      if (previous) {
        previous.material = "cemento";
        this.resetProp(previous, depot);
        continue;
      }
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(depot.x, depot.y, depot.z).setCcdEnabled(true));
      this.world.createCollider(RAPIER.ColliderDesc.cuboid(.36,.23,.28).setMass(2.5)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
      this.objects.set(id, { body, kind: "brick", material: "cemento",
        holder: null, thrownBy: null, activeUntil: 0, depot });
    }
  }

  private resetProp(prop: PropBody, position: Vec3) {
    prop.holder = null;
    prop.thrownBy = null;
    prop.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    prop.body.collider(0).setSensor(false);
    prop.body.setTranslation(position, true);
    prop.body.setLinvel(zero, true);
    prop.body.setAngvel(zero, true);
  }

  supply(team: number, requested: string) {
    for (let slot = 0; slot < parcelsPerDock; slot++) {
      const p = this.objects.get(`material-${team}-${slot}`);
      if (!p || p.holder || !p.depot || p.material === requested) continue;
      const pos = p.body.translation();
      if (Math.hypot(pos.x-p.depot.x,pos.z-p.depot.z) < 2.5) p.material = requested;
    }
  }

  /** Un paquete olvidado lejos de todos los corralones vuelve al suyo; el robado se queda donde está. */
  recoverMaterials() {
    for(const [id,p] of this.objects){
      if(!id.startsWith("material-") || !p.depot) continue;
      const pos=p.body.translation();
      const parked=p.holder || p.partner || [0,1,2,3].some(team=>{
        const dock=this.layout.dock(team);return Math.hypot(pos.x-dock.x,pos.z-dock.z)<3.5;
      });
      if(parked){p.strandedSince=undefined;continue;}
      p.strandedSince??=this.tick;
      if(this.tick-p.strandedSince>=strandedSeconds*ticksPerSecond){p.strandedSince=undefined;this.resetProp(p,p.depot);}
    }
  }

  divertMaterial(from:number,to:number): string|undefined {
    for(const [id,p] of this.objects){
      if(!id.startsWith("material-"+from+"-") || p.holder || !p.depot) continue;
      const pos=p.body.translation();
      if(Math.hypot(pos.x-p.depot.x,pos.z-p.depot.z)>2.5) continue;
      this.resetProp(p,this.layout.dock(to,1));
      return id;
    }
  }
  delivery(team:number, material:string, at:Vec3) {
    const id="delivery-"+team, previous=this.objects.get(id);
    if(previous?.holder) return;
    if(previous){
      previous.depot={...at};previous.material=material;this.resetProp(previous,at);return;
    }
    const body=this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(at.x,at.y+.4,at.z).setCcdEnabled(true));
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(.38,.23,.28).setMass(2.5),body);
    this.objects.set(id,{body,kind:"brick",holder:null,thrownBy:null,activeUntil:0,depot:{...at},material});
  }
  drop(id:string) {return this.release(id,false);}
  snatch(actor:string) {
    const item=[...this.objects].find(([,p])=>p.holder===actor && !p.partner && !p.item);
    if(!item)return;
    const [id,prop]=item;
    if(!this.release(actor,false))return;
    prop.holder="npc-chorizo";
    prop.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);
    prop.body.collider(0).setSensor(true);
    return id;
  }
  dogCarry(id:string,position:Vec3,release:boolean) {
    const p=this.objects.get(id);
    if(p?.holder!=="npc-chorizo")return;
    const mouth={...position,y:.42};
    if(release)this.resetProp(p,mouth);
    else p.body.setNextKinematicTranslation(mouth);
  }
  returnMaterial(id:string) {
    const p=this.objects.get(id);
    if(p && !p.holder && p.depot) this.resetProp(p,p.depot);
  }
  held(id: string) {
    for (const p of this.objects.values()) {
      if (p.holder === id || p.partner===id) return { item:p.item,kind: p.kind, material: p.material ?? (!p.item && p.kind === "brick" ? "ladrillos" : undefined) };
    }
  }

  deliver(id: string): boolean {
    for (const prop of this.objects.values()) {
      if (prop.holder !== id || prop.item || prop.kind !== "brick") continue;
      this.resetProp(prop, prop.depot ?? this.layout.shopPoint({ x: 0, y: .4, z: 6.5 }));
      return true;
    }
    return false;
  }

  addActor(id:string, position:Vec3, smooth=true) {
    if (this.actors.has(id)) return;
    const body=this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(position.x,position.y+height,position.z).lockRotations().setCcdEnabled(true));
    this.world.createCollider(RAPIER.ColliderDesc.capsule(movement.capsuleHalfSegment,movement.radius).setMass(8).setFriction(.1),body);
    this.actors.set(id,{body,downUntil:0,protectedUntil:0,action:"none",jump:false,lastInput:0,chargeStarted:null,groundedAt:-100,
      smooth,jumpAskedAt:-100,boostUntil:0,stamina:movement.stamina,winded:false,ranAt:-100});
  }
  /** Un mate cebado: salta más alto durante unos segundos. */
  boost(id:string,ticks:number) {
    const actor=this.actors.get(id);
    if(actor) actor.boostUntil=this.tick+ticks;
  }
  /** Desmayo largo (taser): suelta lo que lleva y queda tirado sin importar la protección corta. */
  knockOut(id:string,ticks:number) {
    const actor=this.actors.get(id);
    if(!actor || this.tick<actor.downUntil) return false;
    this.release(id,false);
    actor.downUntil=this.tick+ticks;
    actor.protectedUntil=actor.downUntil+90;
    actor.body.lockRotations(false,true);
    actor.body.setAngvel({x:2.4,y:.6,z:1.6},true);
    actor.body.applyImpulse({x:0,y:3,z:0},true);
    return true;
  }
  /** ¿Hay una pared o mueble fijo entre dos puntos? */
  clearShot(from:Vec3,to:Vec3) {
    const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,length=Math.hypot(dx,dy,dz);
    if(length<.01) return true;
    const hit=this.world.castRay(new RAPIER.Ray(from,{x:dx/length,y:dy/length,z:dz/length}),length,true,
      RAPIER.QueryFilterFlags.ONLY_FIXED|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
    return !hit;
  }

  private obstacles=new Map<string,RAPIER.Collider>();
  barrier(key:string,point:Vec3,enabled:boolean,height:number) {
    const current=this.obstacles.get(key);
    if(current){this.world.removeCollider(current,true);this.obstacles.delete(key);}
    if(enabled) this.obstacles.set(key,this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(1.5,height/2,.45).setTranslation(point.x,height/2,point.z-.8)));
  }
  push(id:string,direction:Vec3) {
    const actor=this.actors.get(id);
    if(actor) actor.body.applyImpulse(direction,true);
  }
  burst(center:Vec3, radius:number, force:number) {
    for(const prop of this.objects.values()) {
      const p=prop.body.translation(), distance=Math.hypot(p.x-center.x,p.z-center.z);
      if(prop.holder || distance>radius) continue;
      prop.body.applyImpulse({x:(p.x-center.x)*force/(1+distance),y:force,z:(p.z-center.z)*force/(1+distance)},true);
    }
  }
  stumble(id:string,ticks:number) {
    const actor=this.actors.get(id);
    if(!actor || this.tick<actor.protectedUntil) return;
    this.release(id,false);
    actor.downUntil=this.tick+Math.min(70,ticks);
    actor.protectedUntil=actor.downUntil+60;
    actor.body.lockRotations(false,true);
    actor.body.setAngvel({x:3,y:1,z:2},true);
    actor.body.applyImpulse({x:0,y:4,z:0},true);
  }
  removeActor(id:string) {
    const actor=this.actors.get(id);
    if (!actor) return;
    this.release(id,false);
    this.world.removeRigidBody(actor.body);
    this.actors.delete(id);
  }

  setTick(tick:number) { this.tick=tick; }

  correctActor(id:string,position:Vec3,velocity:Vec3,downUntil:number,stamina?:{stamina?:number;winded?:boolean}) {
    const actor=this.actors.get(id);
    if (!actor) return;
    actor.body.setTranslation({x:position.x,y:position.y+height,z:position.z},true);
    actor.body.setLinvel(velocity,true);
    actor.downUntil=downUntil;
    if (stamina?.stamina!==undefined) actor.stamina=stamina.stamina;
    if (stamina?.winded!==undefined) actor.winded=stamina.winded;
  }

  setIntent(id:string,input:InputIntent) {
    const actor=this.actors.get(id);
    if (!actor) return;
    actor.jump ||= input.jump && !actor.intent?.jump;
    if (input.action === "charge") {
      const holding = [...this.objects.values()].some(prop => prop.holder === id);
      if (holding) actor.chargeStarted ??= this.tick;
    } else if (input.action !== "none") {
      actor.action = input.action;
    } else if (actor.action !== "throw") {
      actor.chargeStarted = null;
    }
    actor.intent=input;
    actor.lastInput=this.tick;
  }

  actor(id:string) {
    const actor=this.actors.get(id);
    if (!actor) return;
    const {x,y,z}=actor.body.translation();
    // El aguante viaja redondeado: alcanza para la barrita y para que la predicción no se desfase.
    return {position:{x,y:y-height,z},velocity:{...actor.body.linvel()},downUntil:actor.downUntil,
      stamina:Math.round(actor.stamina*100)/100,winded:actor.winded};
  }

  props():PropState[] {
    return Array.from(this.objects,([id,p])=>({id,battery:p.battery===undefined?undefined:Math.round(p.battery*100)/100,item:p.item,partner:p.partner,kind:p.kind,material:p.material,holder:p.holder,position:{...p.body.translation()},rotation:{...p.body.rotation()}}));
  }

  private hand(actor:ActorBody):Vec3 {
    const {x,y,z}=actor.body.translation(), yaw=actor.intent?.yaw??0;
    return {x:x-1.1*Math.sin(yaw),y:y+.32,z:z-1.1*Math.cos(yaw)};
  }

  private release(id:string,launch:boolean) {
    const actor=this.actors.get(id);
    if (!actor) return;
    for (const prop of this.objects.values()) {
      if(prop.partner===id){prop.partner=undefined;return true;}
      if (prop.holder!==id) continue;
      if(prop.partner){prop.holder=prop.partner;prop.partner=undefined;return true;}
      prop.holder=null;
      prop.body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);
      prop.body.collider(0).setSensor(false);
      this.keepOnThisSide(actor,prop);
      const yaw=actor.intent?.yaw??0;
      const charge = actor.chargeStarted === null ? 0 : Math.min(1, (this.tick - actor.chargeStarted) / ticksPerSecond);
      const speed = 8 + 10 * charge;
      const lift = 2 + 3 * charge;
      actor.chargeStarted = null;
      prop.body.setLinvel(launch ? {x:-Math.sin(yaw)*speed, y:lift, z:-Math.cos(yaw)*speed} : zero,true);
      prop.body.setAngvel(launch?{x:4,y:1,z:2}:zero,true);
      prop.thrownBy=launch?id:null;
      prop.activeUntil=this.tick+24;
      return true;
    }
    return false;
  }

  /** La mano va 1,1 m adelante: sin esto, soltar contra una pared deja el objeto del otro lado. */
  private keepOnThisSide(actor:ActorBody,prop:PropBody) {
    const from=actor.body.translation(), to=prop.body.translation();
    const length=Math.hypot(to.x-from.x,to.z-from.z);
    if(length<.01)return;
    const dir={x:(to.x-from.x)/length,y:0,z:(to.z-from.z)/length};
    const hit=this.world.castRay(new RAPIER.Ray({x:from.x,y:to.y,z:from.z},dir),length,true,
      RAPIER.QueryFilterFlags.ONLY_FIXED|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
    if(!hit)return;
    const reach=Math.max(0,hit.timeOfImpact-.3);
    prop.body.setTranslation({x:from.x+dir.x*reach,y:to.y,z:from.z+dir.z*reach},true);
  }

  private grab(id:string,actor:ActorBody) {
    if(this.release(id,false)) return;
    const hand=this.hand(actor);
    let nearest:PropBody|undefined, reach=1.7;
    for(const prop of this.objects.values()) {
      if(prop.holder && (!prop.item || !neighborhoodItems[prop.item].heavy || prop.partner)) continue;
      const pos=prop.body.translation();
      const distance=Math.hypot(pos.x-hand.x,pos.y-hand.y,pos.z-hand.z);
      if(distance<reach) { nearest=prop; reach=distance; }
    }
    if(!nearest) return;
    if(nearest.holder){nearest.partner=id;return;}
    nearest.holder=id;
    nearest.thrownBy=null;
    nearest.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);
    nearest.body.collider(0).setSensor(true);
    nearest.body.setTranslation(hand,true);
  }

  private drive(id:string,actor:ActorBody) {
    const input=actor.intent;
    if(this.tick===actor.downUntil) {
      actor.body.setRotation({x:0,y:0,z:0,w:1},true);
      actor.body.setAngvel(zero,true);
      actor.body.lockRotations(true,true);
    }
    if(!input || this.tick<actor.downUntil) {
      actor.action="none"; actor.jump=false;
      return;
    }
    const fresh=this.tick-actor.lastInput<12;
    if (!fresh) actor.chargeStarted = null;
    let factor=1;
    for(const p of this.objects.values()) if(p.item && (p.holder===id || p.partner===id)){
      if(p.item==="walkie" || p.item==="megaphone") break;
      factor=neighborhoodItems[p.item].heavy?(p.partner?.length?1:.34):1.65;
      break;
    }
    // Correr (ODD-09): hacia adelante, con las manos libres y mientras quede aguante.
    const holding=factor!==1 || [...this.objects.values()].some(p=>p.holder===id || p.partner===id);
    if(actor.winded && actor.stamina>=movement.stamina*movement.staminaResume) actor.winded=false;
    const running=fresh && input.sprint && input.forward>.3 && !holding && !actor.winded && actor.stamina>0;
    if(running) {
      actor.stamina=Math.max(0,actor.stamina-1/ticksPerSecond);
      actor.ranAt=this.tick;
      if(actor.stamina===0) actor.winded=true;
    } else if(this.tick-actor.ranAt>movement.staminaDelaySeconds*ticksPerSecond) {
      actor.stamina=Math.min(movement.stamina,actor.stamina+movement.staminaRegen/ticksPerSecond);
    }
    const speed=factor*(running?movement.sprint:movement.walk)/Math.max(1,Math.hypot(input.forward,input.strafe));
    const sin=Math.sin(input.yaw), cos=Math.cos(input.yaw);
    const goalX=fresh?speed*(input.strafe*cos-input.forward*sin):0;
    const goalZ=fresh?speed*(-input.forward*cos-input.strafe*sin):0;
    const current=actor.body.linvel();
    let vy=current.y;
    if(Math.abs(vy)<1.0) {
      const p=actor.body.translation();
      const hit=this.world.castRay(new RAPIER.Ray(p,{x:0,y:-1,z:0}),height+.13,true,
        RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,actor.body);
      if(hit) actor.groundedAt=this.tick;
    }
    const grounded=this.tick-actor.groundedAt<=1;
    let vx=goalX, vz=goalZ;
    if(actor.smooth) {
      // Acelera hacia la velocidad pedida: en el piso arranca y frena rápido, en el aire corrige de a poco.
      const moving=Math.hypot(goalX,goalZ)>.01;
      const rate=(grounded?(moving?movement.accel:movement.brake):movement.airAccel)/ticksPerSecond;
      const dx=goalX-current.x, dz=goalZ-current.z, gap=Math.hypot(dx,dz);
      const share=gap>rate?rate/gap:1;
      vx=current.x+dx*share; vz=current.z+dz*share;
    }
    if(actor.jump) actor.jumpAskedAt=this.tick;
    const wantsJump=actor.smooth?this.tick-actor.jumpAskedAt<=movement.jumpBufferTicks:actor.jump;
    // Un margen corto permite saltar apenas después de dejar un borde.
    if(wantsJump && vy<1.0 && this.tick-actor.groundedAt<=movement.coyoteTicks) {
      vy=this.tick<actor.boostUntil?movement.boostedJump:movement.jump;
      actor.groundedAt=-100;
      actor.jumpAskedAt=-100;
    } else if(actor.smooth) {
      // Soltar la tecla mientras sube corta el salto; al caer pesa un poco más.
      // Se decide por la velocidad y no por una marca: así la predicción del cliente da igual que el servidor.
      if(vy>movement.jump*movement.jumpCut && !input.jump) vy*=movement.jumpCut;
      if(vy<0 && !grounded) vy-=movement.fallGravity/ticksPerSecond;
    }
    actor.body.setLinvel({x:vx,y:vy,z:vz},true);
    if(actor.action==="grab") this.grab(id,actor);
    if(actor.action==="throw") this.release(id,true);
    actor.action="none";
    actor.jump=false;
  }

  step() {
    this.tick++;
    for(const [id,actor] of this.actors) this.drive(id,actor);
    for(const prop of this.objects.values()) {
      const owner=prop.holder && this.actors.get(prop.holder);
      if(prop.battery!==undefined){
        if(owner && (owner.intent?.face.mouth??0)>.06) prop.battery=Math.max(0,prop.battery-1/1800);
        else if(!owner && Math.abs(prop.body.translation().x)<6 && prop.body.translation().z<6) prop.battery=Math.min(1,prop.battery+1/900);
      }
      if(!owner)continue;
      const hand=this.hand(owner);
      if(prop.item){
        const item=neighborhoodItems[prop.item];
        if(prop.partner){
          const helper=this.actors.get(prop.partner);
          if(helper){
            const other=this.hand(helper);
            if(Math.hypot(other.x-hand.x,other.z-hand.z)>3.5) prop.partner=undefined;
            else {hand.x=(hand.x+other.x)/2;hand.z=(hand.z+other.z)/2;}
          }
        }
        if(!item.heavy && prop.item!=="walkie" && prop.item!=="megaphone"){hand.y=owner.body.translation().y-height+item.h/2;hand.z+=.3;}
        const yaw=owner.intent?.yaw??0;
        prop.body.setNextKinematicRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)});
      }
      prop.body.setNextKinematicTranslation(hand);
    }
    this.world.step(this.events);
    this.events.drainCollisionEvents((a,b,started)=>{
      if(!started) return;
      for(const prop of this.objects.values()) {
        if(!prop.thrownBy || prop.activeUntil<this.tick) continue;
        const collider=prop.body.collider(0).handle;
        if(a!==collider && b!==collider) continue;
        const other=a===collider?b:a;
        for(const [id,actor] of this.actors) {
          if(id===prop.thrownBy || actor.body.collider(0).handle!==other || this.tick<actor.protectedUntil) continue;
          this.release(id,false);
          actor.downUntil=this.tick+42;
          actor.protectedUntil=this.tick+90;
          actor.body.lockRotations(false,true);
          actor.body.setAngvel({x:4,y:0,z:3},true);
          actor.body.applyImpulse({x:0,y:8,z:0},true);
          prop.thrownBy=null;
        }
      }
    });
  }

  dispose() { this.events.free(); this.world.free(); }
}




