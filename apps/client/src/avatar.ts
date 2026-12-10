import type {SocialKind} from "../../../packages/shared/src/social";
import {characters,characterIndex} from "../../../packages/shared/src/content/characters";
import * as T from "three";
import type { ActorState } from "@vecinos/shared/protocol";
import { emoteById, itemById, type Equipment } from "../../../packages/shared/src/content/wardrobe";
import { dress } from "./wardrobe-parts";

const teamColors = ["#23888b", "#e46d4f", "#8168ae", "#ebad36"];
/**
 * Piezas lisas de cerca y simples de lejos (ODD-10): la versión suave tiene más piezas y no debe
 * cargar la placa de video con vecinos que se ven chiquitos. Se comparten entre todos los vecinos.
 */
const nearPiece = new T.SphereGeometry(1, 16, 11);
const farPiece = new T.SphereGeometry(1, 9, 6);
/** Color de ojos de cada personaje (ODD-10). */
const irisColors = ["#6b4a2e", "#4f6b3a", "#3b2a22", "#5a6f86", "#6b4a2e", "#3b2a22", "#4a6a5a", "#5b4030"];

function makeNameplate(name: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#312b2a";
  ctx.beginPath();
  ctx.roundRect(4, 8, 504, 96, 40);
  ctx.fill();
  ctx.font = "bold 56px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff3d6";
  ctx.fillText(name, 256, 55, 446);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const material = new T.SpriteMaterial({ map: texture, depthWrite: false });
  const sprite = new T.Sprite(material);
  sprite.name = "nameplate";
  sprite.scale.set(0.94, 0.206, 1);
  return { sprite, dispose() { material.dispose(); texture.dispose(); } };
}

export function createAvatar(name: string, team: number, character = 0, outfit=0, cosmetic?: string, equipment: Equipment = {}) {
  const root = new T.Group();
  // Detached skeleton supplies avatar-local matrices to one instanced draw.
  const skeleton = new T.Group();
  const parts: Array<{ joint: T.Object3D; color: string }> = [];
  function joint(parent: T.Object3D, x: number, y: number, z: number) {
    const pivot = new T.Object3D();
    pivot.position.set(x, y, z);
    parent.add(pivot);
    return pivot;
  }
  function shape(parent: T.Object3D, color: string, x: number, y: number, z: number,
    width: number, height: number, depth: number) {
    const node = joint(parent, x, y, z);
    node.scale.set(width, height, depth);
    parts.push({ joint: node, color });
    return node;
  }
  const person=characters[characterIndex(character)];
  const skin = person.skin;
  const denim = "#38556a";
  const dark = "#352d30";
  const brass = "#f5b843";
  const uniform = teamColors[team % teamColors.length] ?? teamColors[0];
  const uniformDark = "#" + new T.Color(uniform).multiplyScalar(0.75).getHexString();
  const denimDark = "#2e4757";
  // ODD-10, versión «suave»: misma caricatura, más redondeada y humana (maqueta aprobada).
  const tone = (color: string, amount: number) => "#" + new T.Color(color).multiplyScalar(amount).getHexString();
  const cheek = "#" + new T.Color(skin).lerp(new T.Color("#e5866d"), .55).getHexString();
  const lip = "#" + new T.Color(skin).lerp(new T.Color("#8f3f3a"), .6).getHexString();
  const hip = joint(skeleton, 0, 0.55, 0);
  shape(hip, denim, 0, -0.01, 0, 0.25, 0.16, 0.18);
  shape(hip, denim, 0, -0.06, 0.05, 0.23, 0.12, 0.14);
  // ODD-08: el torso gira aparte de la cadera y la cabeza va sobre un cuello.
  const spine = joint(hip, 0, 0.12, 0);
  const chest = joint(spine, 0, 0, 0);
  // Ancla con las medidas de la cadera que sigue al torso: adornos de cada vecino y prendas del pecho.
  const torso = joint(chest, 0, -0.12, 0);
  // Torso con cintura y pecho en vez de un huevo.
  shape(chest, uniform, 0, 0.07, 0, 0.25, 0.17, 0.18);
  shape(chest, uniform, 0, 0.21, 0, 0.3, 0.2, 0.2);
  shape(chest, uniformDark, 0, 0.375, -0.01, 0.12, 0.03, 0.1);
  shape(chest, denim, 0, 0.08, -0.135, 0.22, 0.2, 0.07);
  shape(chest, denimDark, 0.03, 0.11, -0.198, 0.08, 0.055, 0.012);
  shape(chest, "#d9d2bf", 0.06, 0.15, -0.2, 0.012, 0.045, 0.012);
  const neck = joint(spine, 0, 0.40, 0);
  shape(neck, skin, 0, 0.04, -0.005, 0.085, 0.1, 0.085);
  const head = joint(neck, 0, 0.32, -0.012);
  // Cabeza: cráneo, mandíbula, mentón y mejillas; nariz con puente y punta.
  shape(head, skin, 0, 0.03, 0.01, 0.37, 0.33, 0.3);
  shape(head, skin, 0, -0.12, -0.06, 0.27, 0.2, 0.24);
  shape(head, skin, 0, -0.2, -0.17, 0.13, 0.08, 0.09);
  for (const side of [-1, 1]) shape(head, cheek, side * 0.19, -0.08, -0.2, 0.07, 0.05, 0.045);
  shape(head, skin, 0, 0.02, -0.29, 0.045, 0.08, 0.05);
  shape(head, tone(skin, 1.08), 0, -0.035, -0.325, 0.085, 0.065, 0.07);
  if(character===0){
  shape(head, "#e5a637", 0, 0.24, -0.018, 0.43, 0.057, 0.35);
  shape(head, brass, 0, 0.28, 0.01, 0.36, 0.22, 0.28);
  shape(head, "#ffd364", 0, 0.34, 0.005, 0.085, 0.19, 0.275);
  } else {
    shape(head,person.hair,0,.23,.04,.38,.16,.28);
    if(character===1) {
      shape(head,person.hair,0,.43,.17,.17,.19,.15);
      shape(head,"#a965a6",0,.25,-.02,.39,.042,.29);
      shape(torso,"#a8be90",-.29,.25,.15,.11,.36,.11);
    }else if(character===2){
      shape(head,"#81356f",0,.32,.02,.37,.15,.28);
      shape(head,"#c28c46",.02,.26,.28,.31,.036,.24);
      shape(torso,"#252a35",.4,.4,-.15,.085,.15,.04);
    }else if(character===3){
      for(let i=0;i<7;i++) {
        const a=i*Math.PI/3.5;
        shape(head,i%2?"#b98dbb":"#e3a6b7",.29*Math.cos(a),.28,.22*Math.sin(a),.12,.13,.1);
      }
      shape(torso,"#a079ab",0,.12,.01,.29,.16,.21);
    }else if(character===4){
      for(const side of [-1,1]) {
        shape(head,"#292e42",side*.16,.176,-.303,.15,.023,.021);
        shape(head,"#292e42",side*.3,.08,-.30,.018,.095,.021);
        shape(head,"#394b62",side*.36,.04,.01,.065,.13,.1);
      }
      shape(torso,"#526c81",0,.51,.12,.3,.1,.15);
    }else if(character===5){
      shape(head,"#e4c6a3",0,.27,-.01,.39,.075,.29);
      shape(head,"#ba6745",-.37,.13,.09,.065,.16,.07);
      shape(torso,"#eadbb5",0,.22,-.17,.21,.24,.06);
    }else if(character===6){
      shape(head,person.hair,-.29,.07,.18,.12,.25,.13);
      shape(torso,"#70a566",.32,.56,.02,.1,.17,.1);
      shape(torso,"#a8c76e",.34,.7,-.005,.086,.085,.084);
      shape(torso,"#e7ac46",.34,.68,-.09,.046,.045,.065);
    }else{
      shape(head,"#404f5a",0,.26,.04,.41,.18,.31);
      shape(head,"#da8053",0,.31,-.06,.065,.16,.28);
      shape(head,"#687c85",0,.23,-.19,.36,.045,.16);
    }
  }
  // Lo que lleva puesto: guardarropa, los conjuntos viejos del menú (outfit 1–3) y el accesorio de la
  // ruleta de esta partida, que manda sobre su lugar.
  const worn: Equipment = { ...equipment };
  if (outfit === 1) worn.cabeza ??= "vincha";
  if (outfit === 2) worn.cara ??= "lectura";
  if (outfit === 3) worn.cuello ??= "pijama";
  const prize = cosmetic ? itemById(cosmetic) : undefined;
  if (prize) worn[prize.slot] = prize.id;
  const jaw = shape(head, "#5e2229", 0, -0.155, -0.255, 0.085, 0.022, 0.04);
  shape(head, lip, 0, -0.132, -0.268, 0.09, 0.02, 0.035);
  shape(head, lip, 0, -0.178, -0.262, 0.075, 0.022, 0.033);
  const limbs = [-1, 1].map(side => {
    // Oreja con hueco.
    shape(head, skin, side * 0.355, -0.01, 0.03, 0.06, 0.1, 0.05);
    shape(head, tone(skin, .82), side * 0.37, -0.01, 0.025, 0.03, 0.06, 0.03);
    // Ojo con iris de color y párpado; el iris y la pupila se mueven juntos al mirar.
    const eye = joint(head, side * 0.14, 0.07, -0.24);
    shape(eye, "#fffaf0", 0, 0, 0, 0.13, 0.135, 0.097);
    const pupil = joint(eye, 0, 0, 0);
    shape(pupil, irisColors[characterIndex(character) % irisColors.length], 0, 0, -0.081, 0.07, 0.076, 0.032);
    shape(pupil, dark, 0, 0, -0.099, 0.038, 0.043, 0.022);
    const glint = shape(eye, "#ffffff", -0.019, 0.024, -0.108, 0.015, 0.017, 0.008);
    shape(eye, skin, 0, 0.121, 0, 0.135, 0.03, 0.097);
    const brow = shape(head, dark, side * 0.145, 0.2, -0.25, 0.1, 0.022, 0.035);
    if(character===0 || character===5){
    const moustache = shape(head, dark, side * 0.055, -0.1, -0.3, 0.075, 0.026, 0.04);
    moustache.rotation.z = side * -0.2;
    }
    shape(chest, denim, side * 0.15, 0.24, -0.14, 0.04, 0.16, 0.03);
    shape(chest, brass, side * 0.15, 0.13, -0.19, 0.022, 0.022, 0.01);
    // Brazo con codo, muñeca, dedos y pulgar; pierna con rodilla y tobillo (ODD-08).
    // Brazo: hombro, manga, codo, antebrazo afinado y mano con cuatro dedos y pulgar.
    const arm = joint(chest, side * 0.27, 0.28, 0);
    shape(arm, uniform, side * 0.03, -0.02, 0, 0.095, 0.09, 0.1);
    shape(arm, uniform, side * 0.035, -0.09, 0, 0.095, 0.1, 0.095);
    shape(arm, skin, side * 0.045, -0.17, -0.003, 0.065, 0.1, 0.068);
    const elbow = joint(arm, side * 0.05, -0.22, 0);
    shape(elbow, skin, 0, 0, 0, 0.055, 0.055, 0.055);
    shape(elbow, skin, side * 0.008, -0.08, -0.004, 0.058, 0.1, 0.06);
    shape(elbow, skin, side * 0.012, -0.15, -0.006, 0.045, 0.05, 0.048);
    const wrist = joint(elbow, side * 0.015, -0.18, -0.008);
    shape(wrist, skin, 0, -0.035, -0.004, 0.055, 0.055, 0.035);
    const fingers = joint(wrist, 0, -0.07, -0.005);
    for (const [i, dz] of [-0.028, -0.009, 0.01, 0.028].entries())
      shape(fingers, skin, side * 0.002, -0.03 - (i === 1 ? 0.006 : 0), dz, 0.017, 0.042 + (i === 1 || i === 2 ? 0.006 : 0), 0.016);
    const thumb = joint(wrist, -side * 0.03, -0.02, -0.035);
    shape(thumb, skin, 0, -0.025, -0.008, 0.018, 0.04, 0.018);
    // Las prendas de mano se escribieron con medidas del brazo entero: esta ancla las lleva en la muñeca.
    const grip = joint(wrist, -side * 0.065, 0.4, 0.008);
    const leg = joint(hip, side * 0.12, -0.04, 0);
    shape(leg, denim, 0, -0.12, 0, 0.105, 0.16, 0.115);
    const knee = joint(leg, 0, -0.24, 0);
    shape(knee, denim, 0, 0, -0.01, 0.085, 0.07, 0.095);
    shape(knee, denim, 0, -0.1, 0.005, 0.085, 0.13, 0.095);
    const ankle = joint(knee, 0, -0.21, 0);
    shape(ankle, denimDark, 0, 0.02, 0, 0.09, 0.03, 0.1);
    // Zapatilla redondeada con suela y puntera.
    shape(ankle, "#6b4a3c", 0, -0.025, -0.04, 0.095, 0.06, 0.15);
    shape(ankle, "#6b4a3c", 0, -0.04, -0.14, 0.08, 0.045, 0.07);
    shape(ankle, "#e8d9b0", 0, 0, -0.09, 0.045, 0.01, 0.04);
    shape(ankle, "#2b211d", 0, -0.068, -0.06, 0.1, 0.018, 0.175);
    // Igual para el calzado del guardarropa, escrito con medidas de la pierna entera.
    const foot = joint(ankle, 0, 0.45, 0);
    return { side, eye, pupil, glint, brow, arm, elbow, wrist, fingers, thumb, grip, leg, knee, ankle, foot };
  });

  dress({ shape, head, hip: torso, hand: limbs[1].grip, legs: limbs.map(limb => limb.foot) }, worn);
  const material = new T.MeshStandardMaterial({ roughness: 0.8 });
  const body = new T.InstancedMesh(nearPiece, material, parts.length);
  body.instanceMatrix.setUsage(T.DynamicDrawUsage);
  body.boundingSphere = new T.Sphere(new T.Vector3(0, 0.88, 0), 1.75);
  body.castShadow = true;
  body.receiveShadow = true;
  parts.forEach(({ color }, i) => body.setColorAt(i, new T.Color(color)));
  const plate = makeNameplate(name);
  plate.sprite.position.y = 2.14;
  root.add(body, plate.sprite);
  function pose() {
    skeleton.updateMatrixWorld(true);
    parts.forEach(({ joint: node }, i) => body.setMatrixAt(i, node.matrixWorld));
    body.instanceMatrix.needsUpdate = true;
  }
  pose();
  const offset = Array.from(name).reduce((n, letter) => n + letter.charCodeAt(0), 0) * 0.37;
  let last = Number.NaN;
  let tumble = 0;
  let action:SocialKind|undefined, actionAt=-10;
  // Emote en curso: se ancla al reloj local para que la animación no salte con cada foto del servidor.
  let dance="", danceStart=0, danceKey="";
  let gazeX = 0;
  let gazeY = 0;
  let mouth = 0;
  let blinkStart=-1, nextBlink=0;
  // Paso que avanza con la distancia y estado del salto (ODD-08).
  let phase = 0, airborne = false, groundTime = 0, landing = 0, lastVy = 0;
  /** Poses de cada emote (t: segundos desde que empezó; f: entrada y salida suaves, 0 a 1). */
  function perform(id:string,t:number,f:number){
    const right=limbs[1];
    const mix=(node:T.Object3D,axis:"x"|"y"|"z",value:number)=>{node.rotation[axis]+=(value-node.rotation[axis])*f;};
    if(id==="saludar"){
      mix(right.arm,"x",2.4);mix(right.arm,"z",.35);mix(right.elbow,"x",.55);mix(right.elbow,"z",.5*Math.sin(t*9));
      mix(right.fingers,"x",0);mix(right.thumb,"z",.4);neck.rotation.z+=.08*f;spine.rotation.z-=.05*f;
    }
    else if(id==="aplaudir"){
      const clap=Math.abs(Math.sin(t*9));
      for(const l of limbs){mix(l.arm,"x",1.0);mix(l.arm,"z",-l.side*.18);mix(l.elbow,"x",1.0);mix(l.elbow,"y",l.side*(.55+.5*clap));mix(l.fingers,"x",0);}
    }
    else if(id==="festejar"){
      const hop=Math.abs(Math.sin(t*8));hip.position.y+=hop*.14*f;neck.rotation.x-=.25*f;
      for(const l of limbs){
        mix(l.arm,"x",2.7);mix(l.arm,"z",l.side*(.35+.15*Math.sin(t*10)));mix(l.elbow,"x",.3+.4*Math.abs(Math.sin(t*10)));mix(l.fingers,"x",1.5);
        mix(l.leg,"x",.25*(1-hop));mix(l.knee,"x",-.5*(1-hop));
      }
    }
    else if(id==="pulgar"){
      mix(right.arm,"x",1.2);mix(right.arm,"z",-.2);mix(right.elbow,"x",1.1);mix(right.wrist,"z",-.3);
      mix(right.fingers,"x",1.6);mix(right.thumb,"x",1.5);neck.rotation.x-=.12*f;neck.rotation.z-=.08*f;
    }
    else if(id==="cumbia"){
      const b=t*6;
      hip.rotation.z+=Math.sin(b)*.14*f;hip.rotation.y+=Math.sin(t*3)*.4*f;spine.rotation.y-=Math.sin(t*3)*.2*f;spine.rotation.z-=Math.sin(b)*.1*f;
      hip.position.y-=(.02+Math.abs(Math.sin(b))*.04)*f;
      for(const l of limbs){
        const s=Math.sin(b+l.side*1.6);
        mix(l.arm,"x",.75+.3*Math.sin(b+l.side));mix(l.arm,"z",l.side*.35);mix(l.elbow,"x",1.5);mix(l.elbow,"y",l.side*.25*Math.sin(b));mix(l.fingers,"x",1.4);
        mix(l.leg,"x",.3*s+.15);mix(l.knee,"x",-.35-.3*Math.max(0,s));mix(l.ankle,"x",.15);
      }
    }
    else if(id==="brindis"){
      const up=t>.6;
      mix(right.arm,"x",up?2.2:1.0);mix(right.arm,"z",-.15);mix(right.elbow,"x",up?.6:1.2);mix(right.fingers,"x",1.2);
      neck.rotation.x-=(up?.25:0)*f;
    }
    else if(id==="ganador"){
      hip.rotation.y+=t*5*f;hip.position.y+=Math.abs(Math.sin(t*10))*.1*f;
      for(const l of limbs){mix(l.arm,"x",2.6+.5*Math.sin(t*12+l.side));mix(l.elbow,"x",.3);mix(l.fingers,"x",1.5);}
    }
    else if(id==="siesta"){
      hip.rotation.z+=1.48*f;hip.position.y-=.32*f;jaw.scale.y+=.05*f*Math.abs(Math.sin(t*1.5));
      for(const l of limbs){l.eye.scale.y*=1-.9*f;mix(l.knee,"x",-.5);mix(l.leg,"x",.35);mix(l.elbow,"x",.9);mix(l.fingers,"x",.6);}
    }
    else if(id==="robot"){
      const beat=Math.floor(t*4);
      for(const l of limbs){
        const up=(beat+(l.side>0?0:1))%2;
        mix(l.arm,"x",up?1.57:.2);mix(l.arm,"z",l.side*.12);mix(l.elbow,"x",up?0:1.57);mix(l.wrist,"y",up?0:l.side*.6);mix(l.fingers,"x",0);
      }
      neck.rotation.y+=(beat%2?.45:-.45)*f;spine.rotation.y+=(beat%4<2?.18:-.18)*f;
    }
    else if(id==="mareo"){
      head.rotation.z+=Math.sin(t*5)*.35*f;hip.rotation.z+=Math.sin(t*3.2)*.12*f;
      for(const l of limbs){
        l.pupil.position.x+=Math.sin(t*9)*.04*f;l.pupil.position.y+=Math.cos(t*9)*.035*f;
        mix(l.knee,"x",-.3-.2*Math.sin(t*3+l.side));mix(l.arm,"z",l.side*(.4+.3*Math.sin(t*4)));mix(l.elbow,"x",.4);
      }
    }
  }
  return {
    root,
    signal(kind:SocialKind,seconds:number){action=kind;actionAt=seconds;},
    update(actor: ActorState, tick: number, seconds: number) {
      const dt = Number.isFinite(last) ? T.MathUtils.clamp(seconds - last, 0, 0.1) : 1 / 30;
      last = seconds;
      const smooth = 1 - Math.exp(-20 * dt);
      const down = actor.downUntil > tick;
      tumble += ((down ? 1 : 0) - tumble) * (1 - Math.exp(-11 * dt));
      gazeX += (actor.face.gazeX - gazeX) * smooth;
      gazeY += (actor.face.gazeY - gazeY) * smooth;
      mouth += (actor.face.mouth - mouth) * smooth;
      // ODD-08: el paso avanza con la distancia (no patina) y el salto tiene pose.
      const speed = down ? 0 : Math.hypot(actor.velocity.x, actor.velocity.z);
      const stride = Math.min(1, speed / 6.3), run = T.MathUtils.clamp((speed - 6.3) / 3.7, 0, 1);
      phase += dt * (7 + speed);
      const vy = down ? 0 : actor.velocity.y;
      if (Math.abs(vy) > 1.2) { airborne = true; groundTime = 0; }
      else if (airborne) {
        groundTime += dt;
        // Aterriza cuando venía cayendo y la vertical se cortó; en la cima del salto vy pasa por cero muy rápido.
        if ((lastVy < -2 && Math.abs(vy) < .5) || groundTime > .12) { airborne = false; if (lastVy < -2 || groundTime > .12) landing = 1; }
      }
      lastVy = vy;
      landing = Math.max(0, landing - dt / .22);
      const squash = Math.sin(landing * Math.PI / 2) * (1 - tumble);
      const breath = Math.sin(seconds * 2.2 + offset), sway = Math.sin(seconds * 1.3 + offset);
      const bob = Math.cos(phase);
      hip.position.y = 0.55 + Math.abs(bob) * 0.045 * stride - 0.02 * stride - squash * 0.13 - tumble * 0.32;
      hip.rotation.set(0, -Math.sin(phase) * 0.12 * stride, tumble * 1.48 + Math.sin(phase) * 0.035 * stride);
      spine.rotation.set(-0.06 * stride - 0.1 * run - squash * 0.28 + breath * 0.01, Math.sin(phase) * 0.2 * stride, 0);
      chest.scale.set(1, 1 + breath * 0.012 * (1 - stride), 1);
      neck.rotation.set(0.04 * stride + 0.08 * run + squash * 0.2, -Math.sin(phase) * 0.08 * stride, 0);
      head.rotation.set(-0.02 + sway * 0.02, gazeX * 0.12, bob * 0.03 * stride);
      if(seconds>=nextBlink){
        blinkStart=seconds;
        const jitter=(Math.sin(seconds*2.37+offset)*43758.5)%1;
        nextBlink=seconds+2.1+Math.abs(jitter)*3.3;
      }
      const blink=Math.max(0,1-Math.abs(seconds-blinkStart-.10)/.10);
      const emotion = actor.face.emotion;
      const surprise = Math.max(tumble, emotion === 1 ? 1 : 0);
      const shiver = emotion === 2 ? Math.sin(seconds * 26) : 0;
      const disgust = emotion === 3 ? 1 : 0;
      const dizzy = emotion === 5 ? 1 : 0;
      const proud = emotion === 6 ? 1 : 0;
      head.rotation.z += shiver * .045 + disgust * .18 + dizzy * Math.sin(seconds * 4) * .24;
      head.rotation.x -= proud * .21;
      const shout=Math.max(0,(mouth-.7)/.3);
      head.scale.set(1+shout*.10,1+shout*.13,1-shout*.05);
      jaw.scale.y = 0.025 + mouth * 0.122 + surprise * 0.038;
      jaw.position.y = -0.157 - mouth * 0.025;
      for (const { side, eye, pupil, glint, brow } of limbs) {
        eye.scale.y = (1 - blink * 0.91) * (1 + surprise * 0.12 + Math.abs(shiver) * .12 - disgust * (side > 0 ? .42 : .1) - proud * .23);
        pupil.position.x = gazeX * .069 * (1-(actor.face.cross??0)) - side * (.009+.073*(actor.face.cross??0)) + dizzy * Math.sin(seconds * 8) * .036;
        pupil.position.y = gazeY * 0.045 + dizzy * Math.cos(seconds * 8) * .032;
        glint.position.x = pupil.position.x - 0.011;
        glint.position.y = pupil.position.y + 0.026;
        brow.position.y = 0.2 + surprise * 0.047 + (actor.face.brow??0)*.075;
        brow.rotation.z = side * (actor.face.emotion === 4 ? 0.31 : -0.115 - surprise * 0.12);
      }
      const up = T.MathUtils.clamp(vy / 7, -1, 1), rise = airborne ? Math.max(0, up) : 0, fall = airborne ? Math.max(0, -up) : 0;
      for (const { side, arm, elbow, wrist, fingers, thumb, leg, knee, ankle } of limbs) {
        const lp = phase + (side > 0 ? 0 : Math.PI), swing = Math.sin(lp), lift = Math.max(0, Math.cos(lp));
        leg.rotation.set(swing * (0.55 + 0.25 * run) * stride, 0, side * 0.02);
        knee.rotation.set(-(0.08 + lift * (0.9 + 0.5 * run)) * stride, 0, 0);
        arm.rotation.set(-swing * (0.5 + 0.4 * run) * stride + Math.max(0, -side * gazeX) * 0.47, 0, side * (0.1 + 0.02 * breath * (1 - stride)));
        elbow.rotation.set(0.18 + (0.35 + 0.6 * run) * stride + Math.max(0, -swing) * 0.3 * stride, 0, 0);
        wrist.rotation.set(0, 0, 0); thumb.rotation.set(0, 0, 0);
        fingers.rotation.set(0.35 + 0.5 * run, 0, 0);
        if (airborne) {
          // Subiendo: rodillas y brazos arriba. Cayendo: piernas abajo y brazos abiertos.
          leg.rotation.x = 0.25 + 0.75 * rise + 0.15 * fall + (side > 0 ? 0.25 : -0.05) * rise;
          knee.rotation.x = -(0.35 + rise + 0.1 * fall);
          arm.rotation.set(0.6 + 1.6 * rise - 0.2 * fall, 0, side * (0.25 + 0.9 * fall));
          elbow.rotation.x = 0.5 - 0.2 * fall;
          fingers.rotation.x = 0.1;
        }
        if (squash > 0) {
          leg.rotation.x += 0.75 * squash; knee.rotation.x -= 1.3 * squash;
          arm.rotation.z += side * 0.35 * squash;
        }
        ankle.rotation.set(airborne ? 0.2 + 0.25 * fall : -(leg.rotation.x + knee.rotation.x) * 0.55 + 0.5 * squash, 0, 0);
        // Inconsciente: brazos y piernas abiertos, como hasta ahora.
        arm.rotation.y += tumble * side * 0.58; arm.rotation.z += side * tumble * 0.9;
        leg.rotation.x += side * tumble * 0.43; leg.rotation.z += side * tumble * 0.25;
        elbow.rotation.x *= 1 - tumble * 0.7; knee.rotation.x *= 1 - tumble * 0.5;
      }
      const age=seconds-actionAt;
      if(action && age>=0 && age<1.25){
        const envelope=Math.sin(Math.PI*age/1.25), wave=Math.sin(age*(8+character*.8));
        if(action==="gesture"||action==="cry"||action==="laugh"){
          const side=character%2===0?0:1, arm=limbs[side].arm;
          arm.rotation.x+=(.55+.15*(character%4))*envelope;
          arm.rotation.z+=(side===0?-1:1)*envelope*(.65+.38*Math.sin(age*(5+character)));
          hip.rotation.z+=envelope*wave*(.06+.03*(character%3));
          head.rotation.x+=action==="laugh"?wave*.15:action==="cry"?-.24*envelope:envelope*.11;
          jaw.scale.y+=envelope*(action==="cry"?.13:.09*Math.abs(wave));
        } else {
          // Señalar: el brazo va adelante (el vecino mira hacia −z).
          limbs[1].arm.rotation.x+=1.47*envelope;
          head.rotation.z+=.13*envelope;
        }
      }
      const emote=actor.emote && !down ? emoteById(actor.emote.id) : undefined;
      if(emote && actor.emote){
        const key=emote.id+"@"+actor.emote.at;
        if(key!==danceKey){danceKey=key;dance=emote.id;danceStart=seconds-Math.max(0,tick-actor.emote.at)/30;}
        const t=seconds-danceStart, fade=Math.min(1,t/.25,Math.max(0,(emote.seconds-t)/.25));
        if(fade>0)perform(dance,t,fade);
      } else danceKey="";
      plate.sprite.position.y = 2.14 - tumble * 0.89 - (dance==="siesta"&&danceKey?.7:0);
      pose();
    },
    /** De cerca, piezas lisas; de lejos, simples. */
    detail(near: boolean) { body.geometry = near ? nearPiece : farPiece; },
    dispose() {
      root.removeFromParent();
      body.dispose();
      material.dispose();
      plate.dispose();
    },
  };
}







