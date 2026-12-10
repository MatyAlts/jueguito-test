// Maqueta ODD-10: dos vecinos más humanos con las mismas articulaciones que el de hoy (ODD-08).
// «suave»: misma cabeza grande de caricatura, todo redondeado y con más detalle.
// «realista»: cabeza más chica y cuerpo más alto, más cerca de una persona.
// Igual que en el juego, son elipsoides en articulaciones: cada vecino sigue siendo un solo dibujo.
import * as T from "three";
export { createProposal as createToday, jumpAt } from "../ODD-08-mockups/rig.js";

const smooth = new T.SphereGeometry(1, 28, 20);
const materials = new Map();
const mat = (color, rough = .8) => {
  const key = color + rough;
  if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({ color, roughness: rough }));
  return materials.get(key);
};

const palette = {
  skin: "#da946c", cheek: "#e5866d", lip: "#a8574d", mouth: "#5e2229", hair: "#432c25", brow: "#3a2a26",
  denim: "#38556a", denimDark: "#2e4757", shirt: "#23888b", shirtDark: "#1a6668", brass: "#f5b843",
  boot: "#6b4a3c", sole: "#2b211d", eye: "#fffaf0", iris: "#6b4a2e", pupil: "#1f1a1c", hat: "#e5a637", hatTop: "#f5b843",
};

/**
 * p: proporciones. head = escala de la cabeza; body = alargue de torso y piernas; eye = tamaño de ojos.
 */
export function createHuman(style = "suave") {
  const p = style === "realista"
    ? { head: .74, eye: .72, torso: 1.2, leg: 1.33, neck: .08, hip: .7 }
    : { head: 1, eye: 1.08, torso: 1, leg: 1, neck: .02, hip: .55 };
  const root = new T.Group();
  const joint = (parent, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  const shape = (parent, color, x, y, z, w, h, d, rough) => {
    const m = new T.Mesh(smooth, mat(color, rough)); m.position.set(x, y, z); m.scale.set(w, h, d); m.castShadow = true; parent.add(m); return m;
  };
  const c = palette;
  const hip = joint(root, 0, p.hip, 0);
  // Cadera y cola: más anchas abajo, sin el «huevo» de hoy.
  shape(hip, c.denim, 0, -.01, 0, .25, .16, .18);
  shape(hip, c.denim, 0, -.06, .05, .23, .12, .14);
  const spine = joint(hip, 0, .1 * p.torso, 0);
  const chest = joint(spine, 0, 0, 0);
  // Torso afinado: cintura, pecho y hombros.
  shape(chest, c.shirt, 0, .07, 0, .25, .17, .18);
  shape(chest, c.shirt, 0, .21 * p.torso, 0, .3, .2 * p.torso, .2);
  shape(chest, c.shirtDark, 0, .375 * p.torso, -.01, .12, .03, .1); // cuello de la remera
  shape(chest, c.denim, 0, .08, -.135, .22, .2 * p.torso, .07); // pechera
  shape(chest, c.denimDark, .03, .11, -.198, .08, .055, .012);
  for (const side of [-1, 1]) {
    shape(chest, c.denim, side * .15, .24 * p.torso, -.14, .04, .16 * p.torso, .03);
    shape(chest, c.brass, side * .15, .13, -.19, .022, .022, .01);
  }
  const neck = joint(spine, 0, .38 * p.torso, 0);
  shape(neck, c.skin, 0, .03 + p.neck / 2, -.005, .085, .09 + p.neck, .085);
  const head = joint(neck, 0, (.3 + p.neck) * p.head, -.01);
  head.scale.setScalar(p.head);
  // Cabeza: cráneo, mandíbula y mejillas en lugar de una sola esfera.
  shape(head, c.skin, 0, .03, .01, .37, .33, .3);
  shape(head, c.skin, 0, -.12, -.06, .27, .2, .24);
  shape(head, c.skin, 0, -.2, -.17, .13, .08, .09); // mentón
  for (const side of [-1, 1]) shape(head, c.cheek, side * .19, -.08, -.2, .07, .05, .045, .9);
  // Nariz con puente y punta.
  shape(head, c.skin, 0, .02, -.29, .045, .08, .05);
  shape(head, "#e9a27c", 0, -.035, -.325, .085, .065, .07);
  // Boca: labios alrededor de la boca oscura.
  const mouth = shape(head, c.mouth, 0, -.155, -.255, .085, .022, .04);
  shape(head, c.lip, 0, -.132, -.268, .09, .02, .035, .6);
  shape(head, c.lip, 0, -.178, -.262, .075, .022, .033, .6);
  // Bigote de Walter: dos mechones.
  for (const side of [-1, 1]) shape(head, c.hair, side * .055, -.1, -.3, .075, .026, .04).rotation.z = side * -.2;
  const eyes = [-1, 1].map(side => {
    // Oreja con hueco.
    shape(head, c.skin, side * .355, -.01, .03, .06, .1, .05);
    shape(head, "#c27a58", side * .37, -.01, .025, .03, .06, .03);
    const eye = joint(head, side * .14, .07, -.24);
    eye.scale.setScalar(p.eye);
    shape(eye, c.eye, 0, 0, 0, .12, .125, .09, .3);
    shape(eye, c.iris, 0, 0, -.075, .065, .07, .03, .3);
    shape(eye, c.pupil, 0, 0, -.092, .035, .04, .02, .2);
    shape(eye, "#ffffff", -.018, .022, -.1, .014, .016, .008, .1);
    // Párpado de arriba: tapa un poco el ojo y da expresión.
    shape(eye, c.skin, 0, .112, 0, .125, .028, .09);
    shape(head, c.brow, side * .145, .2, -.25, .1, .022, .035).rotation.z = side * -.12;
    return eye;
  });
  // Casco con ala y franja.
  shape(head, c.hat, 0, .21, -.01, .42, .05, .36);
  shape(head, c.hatTop, 0, .27, .01, .34, .18, .29);
  shape(head, "#ffd364", 0, .33, .005, .08, .16, .27);
  const limbs = [-1, 1].map(side => {
    const arm = joint(chest, side * .27, .28 * p.torso, 0);
    shape(arm, c.shirt, side * .03, -.02, 0, .095, .09, .1); // hombro
    shape(arm, c.shirt, side * .035, -.09, 0, .095, .1, .095); // manga
    shape(arm, c.skin, side * .045, -.17 * p.leg, -.003, .065, .1 * p.leg, .068);
    const elbow = joint(arm, side * .05, -.22 * p.leg, 0);
    shape(elbow, c.skin, 0, 0, 0, .055, .055, .055);
    shape(elbow, c.skin, side * .008, -.08 * p.leg, -.004, .058, .1 * p.leg, .06);
    shape(elbow, c.skin, side * .012, -.15 * p.leg, -.006, .045, .05, .048); // muñeca
    const wrist = joint(elbow, side * .015, -.18 * p.leg, -.008);
    shape(wrist, c.skin, 0, -.035, -.004, .055, .055, .035); // palma
    const fingers = joint(wrist, 0, -.07, -.005);
    for (const [i, dz] of [-.028, -.009, .01, .028].entries())
      shape(fingers, c.skin, side * .002, -.03 - (i === 1 ? .006 : 0), dz, .017, .042 + (i === 1 || i === 2 ? .006 : 0), .016);
    const thumb = joint(wrist, -side * .03, -.02, -.035);
    shape(thumb, c.skin, 0, -.025, -.008, .018, .04, .018);
    const leg = joint(hip, side * .12, -.04, 0);
    shape(leg, c.denim, 0, -.12 * p.leg, 0, .105, .16 * p.leg, .115);
    const knee = joint(leg, 0, -.24 * p.leg, 0);
    shape(knee, c.denim, 0, 0, -.01, .085, .07, .095);
    shape(knee, c.denim, 0, -.1 * p.leg, .005, .085, .13 * p.leg, .095);
    const ankle = joint(knee, 0, -.21 * p.leg, 0);
    shape(ankle, c.denimDark, 0, .02, 0, .09, .03, .1);
    // Zapatilla redondeada con suela y puntera.
    shape(ankle, c.boot, 0, -.03, -.04, .095, .06, .15);
    shape(ankle, c.boot, 0, -.045, -.14, .08, .045, .07);
    shape(ankle, "#e8d9b0", 0, -.005, -.09, .045, .01, .04);
    shape(ankle, c.sole, 0, -.075, -.06, .1, .018, .175, .95);
    return { side, arm, elbow, wrist, fingers, thumb, leg, knee, ankle };
  });
  const [, right] = limbs;
  let landing = 0, airborne = false;
  return {
    root,
    pose(name, t, motion, dt) {
      const speed = motion.speed, stride = Math.min(1, speed / 6.3), run = Math.max(0, (speed - 6.3) / 3.7);
      const phase = motion.phase, breath = Math.sin(t * 2.2), sway = Math.sin(t * 1.3);
      root.position.y = motion.y;
      if (motion.air && !airborne) airborne = true;
      if (!motion.air && airborne) { airborne = false; landing = 1; }
      landing = Math.max(0, landing - dt / .22);
      const squash = Math.sin(landing * Math.PI / 2);
      hip.position.y = p.hip + Math.abs(Math.cos(phase)) * .045 * stride - .02 * stride - squash * .13;
      hip.rotation.set(0, -Math.sin(phase) * .12 * stride, Math.sin(phase) * .035 * stride);
      spine.rotation.set(-.06 * stride - .1 * run - squash * .28 + breath * .01, Math.sin(phase) * .2 * stride, 0);
      chest.scale.set(1, 1 + breath * .012 * (1 - stride), 1);
      neck.rotation.set(.04 * stride + .08 * run + squash * .2, -Math.sin(phase) * .08 * stride, 0);
      head.rotation.set(-.02 + sway * .02, 0, Math.cos(phase) * .03 * stride);
      mouth.scale.y = .022 + (name === "festejar" || name === "cumbia" ? .03 * Math.abs(Math.sin(t * 6)) : 0);
      const blink = Math.max(0, 1 - Math.abs((t % 3.4) - .1) / .1);
      for (const eye of eyes) eye.scale.y = p.eye * (1 - blink * .9);
      for (const l of limbs) {
        const lp = phase + (l.side > 0 ? 0 : Math.PI), swing = Math.sin(lp), lift = Math.max(0, Math.cos(lp));
        l.leg.rotation.set(swing * (.55 + .25 * run) * stride, 0, l.side * .02);
        l.knee.rotation.set(-(.08 + lift * (.9 + .5 * run)) * stride, 0, 0);
        l.ankle.rotation.set(-(l.leg.rotation.x + l.knee.rotation.x) * .55, 0, 0);
        l.arm.rotation.set(-swing * (.5 + .4 * run) * stride, 0, l.side * (.1 + .02 * breath * (1 - stride)));
        l.elbow.rotation.set(.18 + (.35 + .6 * run) * stride + Math.max(0, -swing) * .3 * stride, 0, 0);
        l.wrist.rotation.set(0, 0, 0); l.fingers.rotation.set(.35 + .5 * run, 0, 0); l.thumb.rotation.set(0, 0, 0);
        if (motion.air) {
          const up = T.MathUtils.clamp(motion.vy / 7, -1, 1), rise = Math.max(0, up), fall = Math.max(0, -up);
          l.leg.rotation.x = .25 + .75 * rise + .15 * fall + (l.side > 0 ? .25 : -.05) * rise;
          l.knee.rotation.x = -(.35 + rise + .1 * fall);
          l.ankle.rotation.x = .25 * fall + .2;
          l.arm.rotation.set(.6 + 1.6 * rise - .2 * fall, 0, l.side * (.25 + .9 * fall));
          l.elbow.rotation.x = .5 - .2 * fall;
        }
        if (squash > 0) { l.leg.rotation.x += .75 * squash; l.knee.rotation.x -= 1.3 * squash; l.ankle.rotation.x += .5 * squash; }
      }
      const set = (node, axis, value) => { node.rotation[axis] = value; };
      if (name === "saludar") {
        set(right.arm, "x", 2.4); set(right.arm, "z", .35); set(right.elbow, "x", .55);
        set(right.elbow, "z", .5 * Math.sin(t * 9)); set(right.fingers, "x", 0); set(right.thumb, "z", .4);
        neck.rotation.z = .08;
      }
      if (name === "pulgar") {
        set(right.arm, "x", 1.2); set(right.arm, "z", -.2); set(right.elbow, "x", 1.1);
        set(right.fingers, "x", 1.6); set(right.thumb, "x", 1.5); neck.rotation.x = -.12;
      }
      if (name === "cumbia") {
        const b = t * 6;
        hip.rotation.z = Math.sin(b) * .14; hip.rotation.y = Math.sin(t * 3) * .4; spine.rotation.y = -Math.sin(t * 3) * .2;
        for (const l of limbs) {
          const s = Math.sin(b + l.side * 1.6);
          set(l.arm, "x", .75 + .3 * Math.sin(b + l.side)); set(l.arm, "z", l.side * .35); set(l.elbow, "x", 1.5); set(l.fingers, "x", 1.4);
          set(l.leg, "x", .3 * s + .15); set(l.knee, "x", -.35 - .3 * Math.max(0, s));
        }
      }
      if (name === "festejar") {
        const hop = Math.abs(Math.sin(t * 8)); hip.position.y += hop * .14;
        for (const l of limbs) { set(l.arm, "x", 2.7); set(l.arm, "z", l.side * .35); set(l.elbow, "x", .3 + .4 * Math.abs(Math.sin(t * 10))); set(l.fingers, "x", 1.5); }
      }
    },
  };
}
