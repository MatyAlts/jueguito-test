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

export function createAvatar(name: string, team: number) {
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
  const skin = "#da946c";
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
  shape(head, "#e5a637", 0, 0.24, -0.018, 0.43, 0.057, 0.35);
  shape(head, brass, 0, 0.28, 0.01, 0.36, 0.22, 0.28);
  shape(head, "#ffd364", 0, 0.34, 0.005, 0.085, 0.19, 0.275);
  const jaw = shape(head, "#762f36", 0, -0.166, -0.258, 0.105, 0.029, 0.05);
  const limbs = [-1, 1].map(side => {
    shape(head, skin, side * 0.365, -0.015, 0.022, 0.082, 0.11, 0.062);
    const eye = joint(head, side * 0.157, 0.08, -0.24);
    shape(eye, "#fffae9", 0, 0, 0, 0.15, 0.14, 0.102);
    const pupil = shape(eye, dark, 0, 0, -0.095, 0.061, 0.076, 0.025);
    const glint = shape(eye, "#fffef1", 0, 0, -0.119, 0.016, 0.019, 0.008);
    const brow = shape(head, dark, side * 0.16, 0.213, -0.236, 0.131, 0.025, 0.044);
    const moustache = shape(head, dark, side * 0.065, -0.09, -0.285, 0.086, 0.033, 0.05);
    moustache.rotation.z = side * -0.16;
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
  let gazeX = 0;
  let gazeY = 0;
  let mouth = 0;
  return {
    root,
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
      const cycle = 3.1 + (offset % 1.3);
      const blink = Math.max(0, 1 - Math.abs(((seconds + offset) % cycle) - 0.10) / 0.10);
      const emotion = actor.face.emotion;
      const surprise = Math.max(tumble, emotion === 1 ? 1 : 0);
      const shiver = emotion === 2 ? Math.sin(seconds * 26) : 0;
      const disgust = emotion === 3 ? 1 : 0;
      const dizzy = emotion === 5 ? 1 : 0;
      const proud = emotion === 6 ? 1 : 0;
      head.rotation.z += shiver * .045 + disgust * .18 + dizzy * Math.sin(seconds * 4) * .24;
      head.rotation.x -= proud * .21;
      jaw.scale.y = 0.025 + mouth * 0.122 + surprise * 0.038;
      jaw.position.y = -0.157 - mouth * 0.025;
      for (const { side, eye, pupil, glint, brow, arm, leg } of limbs) {
        eye.scale.y = (1 - blink * 0.91) * (1 + surprise * 0.12 + Math.abs(shiver) * .12 - disgust * (side > 0 ? .42 : .1) - proud * .23);
        pupil.position.x = gazeX * 0.069 - side * 0.009 + dizzy * Math.sin(seconds * 8) * .036;
        pupil.position.y = gazeY * 0.045 + dizzy * Math.cos(seconds * 8) * .032;
        glint.position.x = pupil.position.x - 0.011;
        glint.position.y = pupil.position.y + 0.026;
        brow.position.y = 0.213 + surprise * 0.047;
        brow.rotation.z = side * (actor.face.emotion === 4 ? 0.31 : -0.115 - surprise * 0.12);
        arm.rotation.set(-side * step * 0.59 + Math.max(0, -side * gazeX) * 0.47,
          tumble * side * 0.58, side * (0.08 + tumble * 0.9 + sway * 0.034));
        leg.rotation.set(side * step * 0.66 + side * tumble * 0.43, 0, side * tumble * 0.25);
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

