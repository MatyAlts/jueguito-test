import * as T from "three";
import type { NeighborhoodLayout } from "../../../packages/shared/src/layout";
import type { ActorState, Snapshot, ZapEvent } from "../../../packages/shared/src/protocol";
import { EASTER_EGGS } from "../../../packages/shared/src/content/easter-eggs";

/** Adornos de la ruleta, huevos de pascua, rayo del taser y estrellitas del desmayo. Todo es dibujo: las reglas viven en el servidor. */

const paint = (color: number, extra: Partial<T.MeshStandardMaterialParameters> = {}) =>
  new T.MeshStandardMaterial({ color, flatShading: true, roughness: .8, ...extra });
function part(group: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z); mesh.castShadow = true; group.add(mesh); return mesh;
}

function gnome(gold = false) {
  const g = new T.Group();
  const metal = gold ? { metalness: .8, roughness: .3 } : {};
  part(g, new T.CylinderGeometry(.13, .17, .3, 8), paint(gold ? 0xe8b830 : 0x3d6fb6, metal), 0, .15, 0);
  part(g, new T.SphereGeometry(.11, 8, 6), paint(gold ? 0xf0c840 : 0xf0c3a0, metal), 0, .38, 0);
  part(g, new T.ConeGeometry(.09, .2, 8), paint(gold ? 0xf5d050 : 0xf4f1ea, metal), 0, .31, -.08).rotation.x = Math.PI;
  part(g, new T.ConeGeometry(.12, .26, 8), paint(gold ? 0xd9a520 : 0xc63b35, metal), 0, .58, 0);
  return g;
}
function decorModel(id: string) {
  const g = new T.Group();
  if (id === "flamenco") {
    const pink = paint(0xf27bb0);
    part(g, new T.SphereGeometry(.2, 8, 6), pink, 0, .72, 0).scale.set(1, .75, 1.5);
    part(g, new T.CylinderGeometry(.025, .03, .42, 6), pink, 0, 1.02, -.18);
    part(g, new T.SphereGeometry(.08, 8, 6), pink, 0, 1.24, -.2);
    part(g, new T.ConeGeometry(.03, .12, 6), paint(0x2a2a2a), 0, 1.21, -.31).rotation.x = -Math.PI / 2;
    for (const side of [-1, 1]) part(g, new T.CylinderGeometry(.012, .012, .6, 5), paint(0xe4639a), side * .05, .3, 0);
  }
  if (id === "enano") g.add(gnome());
  if (id === "guirnalda") {
    for (const side of [-1, 1]) part(g, new T.CylinderGeometry(.03, .03, 1.6, 6), paint(0x6b4f3a), side * .9, .8, 0);
    const colors = [0xffd65a, 0xff6b6b, 0x6be0ff, 0x9dff7a];
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = -.9 + 1.8 * t, y = 1.55 - Math.sin(t * Math.PI) * .3;
      part(g, new T.SphereGeometry(.045, 6, 4), new T.MeshBasicMaterial({ color: colors[i % 4] }), x, y, 0);
    }
  }
  if (id === "farol") {
    part(g, new T.CylinderGeometry(.04, .06, 1.5, 6), paint(0x24272b), 0, .75, 0);
    part(g, new T.BoxGeometry(.24, .3, .24), new T.MeshBasicMaterial({ color: 0xffe08a }), 0, 1.62, 0);
    part(g, new T.ConeGeometry(.2, .14, 4), paint(0x24272b), 0, 1.84, 0).rotation.y = Math.PI / 4;
  }
  if (id === "bebedero") {
    const stone = paint(0xbdb6a8);
    part(g, new T.CylinderGeometry(.1, .16, .7, 8), stone, 0, .35, 0);
    part(g, new T.CylinderGeometry(.38, .26, .12, 12), stone, 0, .76, 0);
    part(g, new T.CylinderGeometry(.33, .33, .02, 12), paint(0x6fb7e0, { roughness: .2 }), 0, .82, 0);
  }
  return g;
}
const decorSpots = [{ x: -6.3, z: 3.4 }, { x: 6.4, z: 3.8 }, { x: -6.2, z: .2 }, { x: 6.6, z: -1.2 }, { x: 4.9, z: 6.1 }];

function eggModel(id: string) {
  const g = new T.Group();
  if (id === "ovni") {
    part(g, new T.CylinderGeometry(.42, .5, .1, 14), paint(0xa9b2bd, { metalness: .7, roughness: .3 }), 0, 0, 0);
    part(g, new T.SphereGeometry(.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), paint(0x9be8ff, { transparent: true, opacity: .7 }), 0, .04, 0);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      part(g, new T.SphereGeometry(.035, 6, 4), new T.MeshBasicMaterial({ color: 0x9dff7a }), Math.sin(a) * .42, -.04, Math.cos(a) * .42);
    }
  }
  if (id === "fantasma") {
    part(g, new T.ConeGeometry(.32, 1.1, 10, 1, true), new T.MeshStandardMaterial({ color: 0xf4f6ff, transparent: true, opacity: .55, side: T.DoubleSide }), 0, .75, 0);
    part(g, new T.SphereGeometry(.24, 10, 8), new T.MeshStandardMaterial({ color: 0xf4f6ff, transparent: true, opacity: .55 }), 0, 1.25, 0);
    for (const side of [-1, 1]) part(g, new T.SphereGeometry(.04, 6, 4), new T.MeshBasicMaterial({ color: 0x1b1b28 }), side * .08, 1.3, -.2);
  }
  if (id === "tesoro") {
    const red = paint(0xb8322c);
    for (const turn of [1, -1]) part(g, new T.BoxGeometry(1.1, .02, .14), red, 0, .02, 0).rotation.y = turn * Math.PI / 4;
    part(g, new T.BoxGeometry(.5, .22, .32), paint(0x7a4a24), .55, .08, .3).rotation.z = .25;
    part(g, new T.BoxGeometry(.52, .04, .34), paint(0xd9a520, { metalness: .6 }), .55, .2, .3).rotation.z = .25;
  }
  if (id === "gato") {
    const black = paint(0x23202a);
    part(g, new T.SphereGeometry(.16, 8, 6), black, 0, .18, 0).scale.set(1, .9, 1.5);
    part(g, new T.SphereGeometry(.12, 8, 6), black, 0, .34, -.2);
    for (const side of [-1, 1]) {
      part(g, new T.ConeGeometry(.04, .09, 4), black, side * .07, .46, -.2);
      part(g, new T.SphereGeometry(.022, 6, 4), new T.MeshBasicMaterial({ color: 0xd6ff5a }), side * .045, .36, -.31);
    }
    part(g, new T.CylinderGeometry(.02, .025, .35, 5), black, 0, .3, .26).rotation.x = -.6;
  }
  if (id === "enano") g.add(gnome(true));
  if (id === "mate") {
    part(g, new T.SphereGeometry(.1, 10, 8), paint(0x7d5132), 0, .1, 0).scale.set(1, 1.15, 1);
    part(g, new T.CylinderGeometry(.065, .065, .03, 10), paint(0x3f7d3a), 0, .21, 0);
    part(g, new T.CylinderGeometry(.008, .008, .22, 5), paint(0xd0d4d8, { metalness: .8, roughness: .3 }), .03, .28, 0).rotation.z = -.25;
  }
  if (id === "grafiti") {
    const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    ctx.font = "bold 70px system-ui"; ctx.textAlign = "center"; ctx.lineWidth = 10;
    ctx.strokeStyle = "#2b1d3a"; ctx.fillStyle = "#ff5fa8";
    ctx.strokeText("EL POSTE MÁS", 256, 100); ctx.fillText("EL POSTE MÁS", 256, 100);
    ctx.fillStyle = "#62e0ff"; ctx.strokeText("LEJANO ↯", 256, 190); ctx.fillText("LEJANO ↯", 256, 190);
    const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace;
    const plane = new T.Mesh(new T.PlaneGeometry(2.4, 1.2), new T.MeshBasicMaterial({ map: texture, transparent: true }));
    plane.rotation.y = Math.PI / 2; g.add(plane);
  }
  if (id === "moneda") {
    part(g, new T.CylinderGeometry(.09, .09, .02, 14), paint(0xe0b13a, { metalness: .85, roughness: .25 }), 0, .02, 0);
  }
  return g;
}

export function createExtras(scene: T.Scene, layout: () => NeighborhoodLayout, calm: () => boolean) {
  const decor = new Map<string, T.Object3D>();
  const eggs = EASTER_EGGS.map(egg => {
    const model = eggModel(egg.id);
    model.position.set(egg.position.x, egg.position.y, egg.position.z);
    const twinkle = new T.Mesh(new T.OctahedronGeometry(.07), new T.MeshBasicMaterial({ color: 0xfff3b0 }));
    twinkle.position.set(egg.position.x, egg.position.y + .7, egg.position.z);
    scene.add(model, twinkle);
    return { egg, model, twinkle };
  });
  const bolts: Array<{ line: T.Line; from: T.Vector3; to: T.Vector3; ends: number }> = [];
  const stars: T.Mesh[] = [];
  const starMaterial = new T.MeshBasicMaterial({ color: 0x8fe8ff });
  function zap(event: ZapEvent) {
    const line = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xa8f0ff }));
    scene.add(line);
    bolts.push({ line, from: new T.Vector3(event.from.x, event.from.y - .2, event.from.z), to: new T.Vector3(event.to.x, event.to.y, event.to.z),
      ends: performance.now() + 450 });
  }
  function frame(snapshot: Snapshot, local: ActorState, now: number) {
    // Adornos de cada casa.
    const wanted = new Set<string>();
    for (const house of snapshot.match?.houses ?? []) (house.decor ?? []).forEach((id, slot) => {
      const key = house.team + ":" + id; wanted.add(key);
      if (decor.has(key)) return;
      const plot = layout().plot(house.team), spot = decorSpots[slot % decorSpots.length];
      const model = decorModel(id), p = layout().piecePoint(plot, { x: spot.x, y: .05, z: spot.z });
      model.position.set(p.x, p.y, p.z); model.rotation.y = -plot.rotation * Math.PI / 2;
      decor.set(key, model); scene.add(model);
    });
    for (const [key, model] of decor) if (!wanted.has(key)) { model.removeFromParent(); decor.delete(key); }
    // Huevos de pascua: solo en el barrio oficial y con la partida en marcha.
    const active = !layout().custom && Boolean(snapshot.match) && snapshot.phase !== "appraisal";
    const found = snapshot.shop?.eggs?.[local.id] ?? [];
    let hint = "";
    for (const { egg, model, twinkle } of eggs) {
      model.visible = !layout().custom;
      const distance = Math.hypot(egg.position.x - local.position.x, egg.position.z - local.position.z);
      const fresh = active && !found.includes(egg.id);
      twinkle.visible = fresh && distance < 9 && !calm();
      twinkle.rotation.y = now * .003;
      twinkle.scale.setScalar(.7 + .4 * Math.abs(Math.sin(now * .004 + egg.position.x)));
      if (!calm() && (egg.id === "ovni" || egg.id === "fantasma")) model.position.y = egg.position.y + Math.sin(now * .0018) * .12;
      if (!calm() && egg.id === "moneda") model.rotation.y = now * .002;
      if (fresh && distance < 1.8) hint = "Clic para revisar · ¿qué es eso?";
    }
    // Rayos del taser.
    for (let i = bolts.length - 1; i >= 0; i--) {
      const bolt = bolts[i];
      if (now > bolt.ends) { bolt.line.removeFromParent(); bolt.line.geometry.dispose(); (bolt.line.material as T.Material).dispose(); bolts.splice(i, 1); continue; }
      const points: T.Vector3[] = [];
      for (let k = 0; k <= 10; k++) {
        const p = bolt.from.clone().lerp(bolt.to, k / 10);
        if (k > 0 && k < 10) p.add(new T.Vector3((Math.random() - .5) * .3, (Math.random() - .5) * .3, (Math.random() - .5) * .3));
        points.push(p);
      }
      bolt.line.geometry.setFromPoints(points);
    }
    // Estrellitas sobre los desmayados por el taser (más de 3 s de desmayo por delante).
    const out = snapshot.actors.filter(actor => actor.downUntil - snapshot.tick > 90 && actor.id !== local.id);
    while (stars.length < out.length * 3) { const star = new T.Mesh(new T.OctahedronGeometry(.06), starMaterial); scene.add(star); stars.push(star); }
    stars.forEach((star, i) => {
      const actor = out[Math.floor(i / 3)];
      star.visible = Boolean(actor);
      if (!actor) return;
      const a = now * .004 + (i % 3) * Math.PI * 2 / 3;
      star.position.set(actor.position.x + Math.sin(a) * .35, actor.position.y + .7, actor.position.z + Math.cos(a) * .35);
    });
    return hint;
  }
  return { frame, zap };
}
