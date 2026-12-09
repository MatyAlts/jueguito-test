import type {SocialKind} from "../../../packages/shared/src/social";
import {characters,characterIndex} from "../../../packages/shared/src/content/characters";
import * as T from "three";
import type { ActorState } from "@vecinos/shared/protocol";

const teamColors = ["#23888b", "#e46d4f", "#8168ae", "#ebad36"];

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

export function createAvatar(name: string, team: number, character = 0, outfit=0, cosmetic?: string) {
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
  const hip = joint(skeleton, 0, 0.55, 0);
  shape(hip, denim, 0, 0, 0, 0.27, 0.19, 0.19);
  shape(hip, uniform, 0, 0.29, 0, 0.32, 0.35, 0.22);
  shape(hip, denim, 0, 0.17, -0.14, 0.25, 0.22, 0.085);
  const head = joint(hip, 0, 0.84, -0.012);
  shape(head, skin, 0, 0, 0, 0.39, 0.35, 0.30);
  shape(head, "#eeaa77", 0, -0.016, -0.32, 0.105, 0.083, 0.10);
  if(character===0){
  shape(head, "#e5a637", 0, 0.24, -0.018, 0.43, 0.057, 0.35);
  shape(head, brass, 0, 0.28, 0.01, 0.36, 0.22, 0.28);
  shape(head, "#ffd364", 0, 0.34, 0.005, 0.085, 0.19, 0.275);
  } else {
    shape(head,person.hair,0,.23,.04,.38,.16,.28);
    if(character===1) {
      shape(head,person.hair,0,.43,.17,.17,.19,.15);
      shape(head,"#a965a6",0,.25,-.02,.39,.042,.29);
      shape(hip,"#a8be90",-.29,.25,.15,.11,.36,.11);
    }else if(character===2){
      shape(head,"#81356f",0,.32,.02,.37,.15,.28);
      shape(head,"#c28c46",.02,.26,.28,.31,.036,.24);
      shape(hip,"#252a35",.4,.4,-.15,.085,.15,.04);
    }else if(character===3){
      for(let i=0;i<7;i++) {
        const a=i*Math.PI/3.5;
        shape(head,i%2?"#b98dbb":"#e3a6b7",.29*Math.cos(a),.28,.22*Math.sin(a),.12,.13,.1);
      }
      shape(hip,"#a079ab",0,.14,.02,.36,.23,.24);
    }else if(character===4){
      for(const side of [-1,1]) {
        shape(head,"#292e42",side*.16,.176,-.303,.15,.023,.021);
        shape(head,"#292e42",side*.3,.08,-.30,.018,.095,.021);
        shape(head,"#394b62",side*.36,.04,.01,.065,.13,.1);
      }
      shape(hip,"#526c81",0,.51,.12,.3,.1,.15);
    }else if(character===5){
      shape(head,"#e4c6a3",0,.27,-.01,.39,.075,.29);
      shape(head,"#ba6745",-.37,.13,.09,.065,.16,.07);
      shape(hip,"#eadbb5",0,.25,-.16,.25,.28,.09);
    }else if(character===6){
      shape(head,person.hair,-.29,.07,.18,.12,.25,.13);
      shape(hip,"#70a566",.32,.56,.02,.1,.17,.1);
      shape(hip,"#a8c76e",.34,.7,-.005,.086,.085,.084);
      shape(hip,"#e7ac46",.34,.68,-.09,.046,.045,.065);
    }else{
      shape(head,"#404f5a",0,.26,.04,.41,.18,.31);
      shape(head,"#da8053",0,.31,-.06,.065,.16,.28);
      shape(head,"#687c85",0,.23,-.19,.36,.045,.16);
    }
  }
  if(outfit===1)shape(head,"#c44242",0,.258,-.035,.39,.045,.32);
  if(outfit===2)for(const side of [-1,1])shape(head,"#8c5a4a",side*.288,.094,-.294,.022,.1,.022);
  if(outfit===3)for(let i=0;i<4;i++)shape(hip,"#f2d594",0,.14+i*.087,-.153,.24,.02,.08);
  // Accesorios de la Ruleta del barrio, apoyados sobre el casco.
  if(cosmetic==="galera"){
    shape(head,"#26222a",0,.49,0,.42,.03,.36);shape(head,"#26222a",0,.66,0,.25,.2,.22);shape(head,"#c44242",0,.53,0,.26,.04,.23);
  }
  if(cosmetic==="gorra"){shape(head,"#2f6fb0",0,.5,0,.31,.1,.27);shape(head,"#24538a",0,.47,-.29,.22,.025,.17);}
  if(cosmetic==="lentes"){
    for(const side of [-1,1])shape(head,"#1d1f26",side*.157,.08,-.3,.12,.075,.03);
    shape(head,"#1d1f26",0,.1,-.31,.06,.016,.016);
  }
  if(cosmetic==="corona"){
    shape(head,"#f2c230",0,.5,0,.31,.05,.27);
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;shape(head,"#f7d65a",Math.sin(a)*.25,.57,Math.cos(a)*.21,.05,.08,.05);}
  }
  if(cosmetic==="antenitas")for(const side of [-1,1]){
    shape(head,"#2b2b2b",side*.11,.6,0,.018,.14,.018);shape(head,"#e8457a",side*.12,.76,0,.06,.06,.06);
  }
  const jaw = shape(head, "#762f36", 0, -0.166, -0.258, 0.105, 0.029, 0.05);
  const limbs = [-1, 1].map(side => {
    shape(head, skin, side * 0.365, -0.015, 0.022, 0.082, 0.11, 0.062);
    const eye = joint(head, side * 0.157, 0.08, -0.24);
    shape(eye, "#fffae9", 0, 0, 0, 0.15, 0.14, 0.102);
    const pupil = shape(eye, dark, 0, 0, -0.095, 0.061, 0.076, 0.025);
    const glint = shape(eye, "#fffef1", 0, 0, -0.119, 0.016, 0.019, 0.008);
    const brow = shape(head, dark, side * 0.16, 0.213, -0.236, 0.131, 0.025, 0.044);
    if(character===0 || character===5){
    const moustache = shape(head, dark, side * 0.065, -0.09, -0.285, 0.086, 0.033, 0.05);
    moustache.rotation.z = side * -0.16;
    }
    shape(hip, denim, side * 0.17, 0.34, -0.147, 0.048, 0.20, 0.04);
    shape(hip, brass, side * 0.17, 0.255, -0.196, 0.026, 0.027, 0.011);
    const arm = joint(hip, side * 0.28, 0.40, 0);
    shape(arm, uniform, side * 0.036, -0.085, 0, 0.114, 0.145, 0.115);
    shape(arm, skin, side * 0.069, -0.243, -0.009, 0.083, 0.142, 0.088);
    shape(arm, "#a9653e", side * 0.078, -0.359, -0.018, 0.098, 0.10, 0.096);
    const leg = joint(hip, side * 0.146, -0.037, 0);
    shape(leg, denim, 0, -0.159, 0, 0.118, 0.22, 0.133);
    shape(leg, "#644539", 0, -0.385, -0.044, 0.14, 0.116, 0.191);
    return { side, eye, pupil, glint, brow, arm, leg };
  });

  const geometry = new T.SphereGeometry(1, 12, 9);
  const material = new T.MeshStandardMaterial({ roughness: 0.86 });
  const body = new T.InstancedMesh(geometry, material, parts.length);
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
  let gazeX = 0;
  let gazeY = 0;
  let mouth = 0;
  let blinkStart=-1, nextBlink=0;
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
      const stride = Math.min(1, Math.hypot(actor.velocity.x, actor.velocity.z) / 4);
      const step = Math.sin(seconds * 13 + offset) * stride;
      const sway = Math.sin(seconds * 2.4 + offset);
      hip.position.y = 0.55 + Math.abs(step) * 0.048 - tumble * 0.32;
      hip.rotation.set(step * 0.045, step * 0.08, tumble * 1.48 + step * 0.045);
      head.rotation.set(-stride * 0.055 + sway * 0.022, gazeX * 0.12, -step * 0.072);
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
      for (const { side, eye, pupil, glint, brow, arm, leg } of limbs) {
        eye.scale.y = (1 - blink * 0.91) * (1 + surprise * 0.12 + Math.abs(shiver) * .12 - disgust * (side > 0 ? .42 : .1) - proud * .23);
        pupil.position.x = gazeX * .069 * (1-(actor.face.cross??0)) - side * (.009+.073*(actor.face.cross??0)) + dizzy * Math.sin(seconds * 8) * .036;
        pupil.position.y = gazeY * 0.045 + dizzy * Math.cos(seconds * 8) * .032;
        glint.position.x = pupil.position.x - 0.011;
        glint.position.y = pupil.position.y + 0.026;
        brow.position.y = 0.213 + surprise * 0.047 + (actor.face.brow??0)*.075;
        brow.rotation.z = side * (actor.face.emotion === 4 ? 0.31 : -0.115 - surprise * 0.12);
        arm.rotation.set(-side * step * 0.59 + Math.max(0, -side * gazeX) * 0.47,
          tumble * side * 0.58, side * (0.08 + tumble * 0.9 + sway * 0.034));
        leg.rotation.set(side * step * 0.66 + side * tumble * 0.43, 0, side * tumble * 0.25);
      }
      const age=seconds-actionAt;
      if(action && age>=0 && age<1.25){
        const envelope=Math.sin(Math.PI*age/1.25), wave=Math.sin(age*(8+character*.8));
        if(action==="gesture"||action==="cry"||action==="laugh"){
          const side=character%2===0?0:1, arm=limbs[side].arm;
          arm.rotation.x-=(.55+.15*(character%4))*envelope;
          arm.rotation.z+=(side===0?-1:1)*envelope*(.65+.38*Math.sin(age*(5+character)));
          hip.rotation.z+=envelope*wave*(.06+.03*(character%3));
          head.rotation.x+=action==="laugh"?wave*.15:action==="cry"?-.24*envelope:envelope*.11;
          jaw.scale.y+=envelope*(action==="cry"?.13:.09*Math.abs(wave));
        } else {
          limbs[1].arm.rotation.x-=1.47*envelope;
          head.rotation.z+=.13*envelope;
        }
      }
      plate.sprite.position.y = 2.14 - tumble * 0.89;
      pose();
    },
    dispose() {
      root.removeFromParent();
      body.dispose();
      geometry.dispose();
      material.dispose();
      plate.dispose();
    },
  };
}







