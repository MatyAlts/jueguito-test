import RAPIER from "@dimforge/rapier3d-compat";
import type { InputIntent, PropState, Vec3 } from "./protocol.js";

import { movement, neighborhoodSolids } from "./content/movement.js";

const initialized = RAPIER.init();
const height = movement.radius + movement.capsuleHalfSegment;
const zero = { x: 0, y: 0, z: 0 };
const ticksPerSecond = 30;

interface ActorBody {
  body: RAPIER.RigidBody;
  intent?: InputIntent;
  jump: boolean;
  action: InputIntent["action"];
  downUntil: number;
  protectedUntil: number;
  lastInput: number;
  chargeStarted: number | null;
}
interface PropBody {
  body: RAPIER.RigidBody;
  kind: PropState["kind"];
  holder: string | null;
  thrownBy: string | null;
  activeUntil: number;
  material?: string;
  depot?: Vec3;
}

export class NeighborhoodPhysics {
  private readonly world = new RAPIER.World({ x: 0, y: movement.gravity, z: 0 });
  private readonly walls = new Map<string,RAPIER.Collider>();
  private readonly events = new RAPIER.EventQueue(true);
  private readonly actors = new Map<string, ActorBody>();
  private readonly objects = new Map<string, PropBody>();
  tick = 0;

  static async create() {
    await initialized;
    return new NeighborhoodPhysics();
  }

  private constructor() {
    this.world.timestep = 1 / ticksPerSecond;
    const wall = (x: number, y: number, z: number, w: number, h: number, d: number) =>
      this.world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z));
    for (const s of neighborhoodSolids) wall(s.x,s.y,s.z,s.width,s.height,s.depth);
    for (const x of [-15,15]) for (const z of [-14,14]) wall(x-1,.5,z-5.6,10.4,1,.24);
    for (let i=0;i<32;i++) {
      const angle=i*2.4, r=25+(i%7)*2;
      this.world.createCollider(RAPIER.ColliderDesc.cylinder(1.6,0.32)
        .setTranslation(Math.sin(angle)*r,1.6,Math.cos(angle)*r));
    }
    const kinds = ["brick","bucket","ball"] as const;
    for (let i=0;i<8;i++) {
      const kind=kinds[i%kinds.length], x=[0,3,-3,6][i%4], z=i<4?6.5:12.5;
      const body=this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x,0.4,z).setCcdEnabled(true));
      const collider=kind==="brick"?RAPIER.ColliderDesc.cuboid(.34,.16,.2):
        kind==="bucket"?RAPIER.ColliderDesc.cylinder(.25,.24):RAPIER.ColliderDesc.ball(.29);
      this.world.createCollider(collider.setMass(1.5).setRestitution(kind==="ball"?.65:.15)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),body);
      this.objects.set(kind+"-"+i,{body,kind,holder:null,thrownBy:null,activeUntil:0});
    }
  }

  syncConstruction(houses: readonly {team:number;built:number}[]) {
    for (const {team,built} of houses) {
      const x = team%2 ? 15 : -15, z = team<2 ? -14 : 14;
      const segments = [
        [4,x,1.78,z-2.44,8,2.7,.18], [5,x-3.95,1.78,z,.18,2.7,5],
        [6,x+3.95,1.78,z,.18,2.7,5], [12,x,1.5,z+2.5,1.48,2.14,.16],
      ];
      for (const [at,cx,cy,cz,w,h,d] of segments) {
        const key = team+"-"+at, collider = this.walls.get(key);
        if (built >= at && !collider) {
          this.walls.set(key,this.world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(cx,cy,cz)));
        } else if (built < at && collider) {
          this.world.removeCollider(collider,true);
          this.walls.delete(key);
        }
      }
    }
  }

  stockMaterials() {
    for (let team = 0; team < 4; team++) for (let slot = 0; slot < 2; slot++) {
      const id = `material-${team}-${slot}`;
      const depot = { x: (team % 2 ? 9 : -9) + slot * 1.3, y: 0.4, z: team < 2 ? -6 : 6 };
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
    for (const slot of [0, 1]) {
      const p = this.objects.get(`material-${team}-${slot}`);
      if (!p || p.holder || !p.depot || p.material === requested) continue;
      const pos = p.body.translation();
      if (Math.hypot(pos.x-p.depot.x,pos.z-p.depot.z) < 2.5) p.material = requested;
    }
  }

  held(id: string) {
    for (const p of this.objects.values()) {
      if (p.holder === id) return { kind: p.kind, material: p.material ?? (p.kind === "brick" ? "ladrillos" : undefined) };
    }
  }

  deliver(id: string): boolean {
    for (const prop of this.objects.values()) {
      if (prop.holder !== id || prop.kind !== "brick") continue;
      this.resetProp(prop, prop.depot ?? { x: 0, y: .4, z: 6.5 });
      return true;
    }
    return false;
  }

  addActor(id:string, position:Vec3) {
    if (this.actors.has(id)) return;
    const body=this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(position.x,position.y+height,position.z).lockRotations().setCcdEnabled(true));
    this.world.createCollider(RAPIER.ColliderDesc.capsule(movement.capsuleHalfSegment,movement.radius).setMass(8).setFriction(.1),body);
    this.actors.set(id,{body,downUntil:0,protectedUntil:0,action:"none",jump:false,lastInput:0,chargeStarted:null});
  }

  removeActor(id:string) {
    const actor=this.actors.get(id);
    if (!actor) return;
    this.release(id,false);
    this.world.removeRigidBody(actor.body);
    this.actors.delete(id);
  }

  setTick(tick:number) { this.tick=tick; }

  correctActor(id:string,position:Vec3,velocity:Vec3,downUntil:number) {
    const actor=this.actors.get(id);
    if (!actor) return;
    actor.body.setTranslation({x:position.x,y:position.y+height,z:position.z},true);
    actor.body.setLinvel(velocity,true);
    actor.downUntil=downUntil;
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
    return {position:{x,y:y-height,z},velocity:{...actor.body.linvel()},downUntil:actor.downUntil};
  }

  props():PropState[] {
    return Array.from(this.objects,([id,p])=>({id,kind:p.kind,material:p.material,holder:p.holder,position:{...p.body.translation()},rotation:{...p.body.rotation()}}));
  }

  private hand(actor:ActorBody):Vec3 {
    const {x,y,z}=actor.body.translation(), yaw=actor.intent?.yaw??0;
    return {x:x-1.1*Math.sin(yaw),y:y+.32,z:z-1.1*Math.cos(yaw)};
  }

  private release(id:string,launch:boolean) {
    const actor=this.actors.get(id);
    if (!actor) return;
    for (const prop of this.objects.values()) {
      if (prop.holder!==id) continue;
      prop.holder=null;
      prop.body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);
      prop.body.collider(0).setSensor(false);
      const yaw=actor.intent?.yaw??0;
      const charge = actor.chargeStarted === null ? null : Math.min(1, (this.tick - actor.chargeStarted) / ticksPerSecond);
      const speed = charge === null ? 14 : 8 + 10 * charge;
      const lift = charge === null ? 3.4 : 2 + 3 * charge;
      actor.chargeStarted = null;
      prop.body.setLinvel(launch ? {x:-Math.sin(yaw)*speed, y:lift, z:-Math.cos(yaw)*speed} : zero,true);
      prop.body.setAngvel(launch?{x:4,y:1,z:2}:zero,true);
      prop.thrownBy=launch?id:null;
      prop.activeUntil=this.tick+24;
      return true;
    }
    return false;
  }

  private grab(id:string,actor:ActorBody) {
    if(this.release(id,false)) return;
    const hand=this.hand(actor);
    let nearest:PropBody|undefined, reach=1.7;
    for(const prop of this.objects.values()) {
      if(prop.holder) continue;
      const pos=prop.body.translation();
      const distance=Math.hypot(pos.x-hand.x,pos.y-hand.y,pos.z-hand.z);
      if(distance<reach) { nearest=prop; reach=distance; }
    }
    if(!nearest) return;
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
    const speed=(input.sprint?movement.sprint:movement.walk)/Math.max(1,Math.hypot(input.forward,input.strafe));
    const sin=Math.sin(input.yaw), cos=Math.cos(input.yaw);
    const vx=fresh?speed*(input.strafe*cos-input.forward*sin):0;
    const vz=fresh?speed*(-input.forward*cos-input.strafe*sin):0;
    let vy=actor.body.linvel().y;
    if(actor.jump && Math.abs(vy)<1.0) {
      const p=actor.body.translation();
      const hit=this.world.castRay(new RAPIER.Ray(p,{x:0,y:-1,z:0}),height+.13,true,
        RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,actor.body);
      if(hit) vy=movement.jump;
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
      if(owner) prop.body.setNextKinematicTranslation(this.hand(owner));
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






