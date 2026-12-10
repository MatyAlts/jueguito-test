// Maqueta ODD-08: el muñeco de hoy y el propuesto, con las mismas piezas (elipsoides en articulaciones)
// que usa apps/client/src/avatar.ts. El propuesto suma cuello, torso que gira aparte de la cadera,
// codos, muñecas, manos con dedos y pulgar, rodillas, tobillos y botines con suela.
import * as T from "three";

const sphere = new T.SphereGeometry(1, 16, 12);
const materials = new Map();
const mat = color => {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: .86 }));
  return materials.get(color);
};

const skin = "#da946c", denim = "#38556a", dark = "#352d30", brass = "#f5b843", glove = "#a9653e";
const uniform = "#23888b", uniformDark = "#1a6668", boot = "#644539", sole = "#2b211d";

function kit(root) {
  const joint = (parent, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  const shape = (parent, color, x, y, z, w, h, d) => {
    const m = new T.Mesh(sphere, mat(color)); m.position.set(x, y, z); m.scale.set(w, h, d);
    m.castShadow = true; parent.add(m); return m;
  };
  return { joint, shape };
}

/** La cabeza es la misma en los dos: Walter con casco. */
function head(shape, joint, parent, x, y, z) {
  const head = joint(parent, x, y, z);
  shape(head, skin, 0, 0, 0, .39, .35, .30);
  shape(head, "#eeaa77", 0, -.016, -.32, .105, .083, .10);
  shape(head, "#e5a637", 0, .24, -.018, .43, .057, .35);
  shape(head, brass, 0, .28, .01, .36, .22, .28);
  shape(head, "#ffd364", 0, .34, .005, .085, .19, .275);
  const jaw = shape(head, "#762f36", 0, -.166, -.258, .105, .029, .05);
  const eyes = [-1, 1].map(side => {
    shape(head, skin, side * .365, -.015, .022, .082, .11, .062);
    const eye = joint(head, side * .157, .08, -.24);
    shape(eye, "#fffae9", 0, 0, 0, .15, .14, .102);
    shape(eye, dark, 0, 0, -.095, .061, .076, .025);
    shape(eye, "#fffef1", -.011, .026, -.119, .016, .019, .008);
    shape(head, dark, side * .16, .213, -.236, .131, .025, .044).rotation.z = side * -.115;
    shape(head, dark, side * .065, -.09, -.285, .086, .033, .05).rotation.z = side * -.16;
    return eye;
  });
  return { head, jaw, eyes };
}

/** El muñeco de hoy: brazo y pierna de una sola pieza, mano y pie como un bollo. */
export function createToday() {
  const root = new T.Group(); const { joint, shape } = kit(root);
  const hip = joint(root, 0, .55, 0);
  shape(hip, denim, 0, 0, 0, .27, .19, .19);
  shape(hip, uniform, 0, .29, 0, .32, .35, .22);
  shape(hip, denim, 0, .17, -.14, .25, .22, .085);
  const h = head(shape, joint, hip, 0, .84, -.012);
  const limbs = [-1, 1].map(side => {
    shape(hip, denim, side * .17, .34, -.147, .048, .20, .04);
    shape(hip, brass, side * .17, .255, -.196, .026, .027, .011);
    const arm = joint(hip, side * .28, .40, 0);
    shape(arm, uniform, side * .036, -.085, 0, .114, .145, .115);
    shape(arm, skin, side * .069, -.243, -.009, .083, .142, .088);
    shape(arm, glove, side * .078, -.359, -.018, .098, .10, .096);
    const leg = joint(hip, side * .146, -.037, 0);
    shape(leg, denim, 0, -.159, 0, .118, .22, .133);
    shape(leg, boot, 0, -.385, -.044, .14, .116, .191);
    return { side, arm, leg };
  });
  const right = limbs[1];
  return {
    root, pieces: root.children.length,
    pose(name, t, motion) {
      const speed = motion.speed, stride = Math.min(1, speed / 4), step = Math.sin(t * 13) * stride, sway = Math.sin(t * 2.4);
      root.position.y = motion.y;
      hip.position.y = .55 + Math.abs(step) * .048; hip.rotation.set(step * .045, step * .08, step * .045);
      h.head.rotation.set(-stride * .055 + sway * .022, 0, -step * .072);
      for (const l of limbs) {
        l.arm.rotation.set(-l.side * step * .59, 0, l.side * (.08 + sway * .034));
        l.leg.rotation.set(l.side * step * .66, 0, 0);
      }
      const set = (node, axis, value) => { node.rotation[axis] = value; };
      if (name === "saludar") { set(right.arm, "x", 2.7); set(right.arm, "z", .35 + .45 * Math.sin(t * 11)); }
      if (name === "aplaudir") for (const l of limbs) { set(l.arm, "x", 1.35); set(l.arm, "z", -l.side * (.25 + .28 * Math.abs(Math.sin(t * 9)))); }
      if (name === "festejar") { for (const l of limbs) { set(l.arm, "x", 2.8); set(l.arm, "z", l.side * (.3 + .2 * Math.sin(t * 10))); } hip.position.y += Math.abs(Math.sin(t * 8)) * .14; }
      if (name === "pulgar") { set(right.arm, "x", 1.55); set(right.arm, "z", -.25); }
      if (name === "cumbia") {
        hip.rotation.z += Math.sin(t * 6) * .16; hip.rotation.y += Math.sin(t * 3) * .45;
        for (const l of limbs) { set(l.arm, "x", 1.05 + .35 * Math.sin(t * 6 + l.side)); set(l.arm, "z", l.side * .5); set(l.leg, "x", .35 * Math.sin(t * 6 + l.side * 1.6)); }
      }
      if (name === "robot") { const beat = Math.floor(t * 4); for (const l of limbs) { set(l.arm, "x", 1.57 * ((beat + (l.side > 0 ? 0 : 1)) % 2)); set(l.arm, "z", l.side * .08); } h.head.rotation.y = beat % 2 ? .4 : -.4; }
    },
  };
}

/** El muñeco propuesto: mismas medidas y la misma cabeza, con más articulaciones y detalle. */
export function createProposal() {
  const root = new T.Group(); const { joint, shape } = kit(root);
  const hip = joint(root, 0, .55, 0);
  shape(hip, denim, 0, 0, 0, .27, .19, .19);
  shape(hip, "#2e4757", 0, -.02, -.17, .2, .05, .03); // costura de la bragueta
  const spine = joint(hip, 0, .12, 0);
  const chest = joint(spine, 0, 0, 0);
  shape(chest, uniform, 0, .17, 0, .32, .35, .22);
  shape(chest, uniformDark, 0, .33, -.02, .2, .05, .17); // cuello de la remera
  shape(chest, denim, 0, .05, -.14, .25, .22, .085); // pechera
  shape(chest, "#2e4757", .02, .09, -.222, .1, .065, .014); // bolsillo
  shape(chest, "#d9d2bf", .055, .13, -.225, .012, .05, .012); // lápiz en el bolsillo
  const neck = joint(spine, 0, .40, 0);
  shape(neck, skin, 0, .02, -.005, .1, .09, .1);
  const h = head(shape, joint, neck, 0, .32, -.012);
  const limbs = [-1, 1].map(side => {
    shape(chest, denim, side * .17, .22, -.147, .048, .20, .04);
    shape(chest, brass, side * .17, .135, -.196, .026, .027, .011);
    const arm = joint(chest, side * .28, .28, 0);
    shape(arm, uniform, side * .036, -.075, 0, .115, .13, .115);
    shape(arm, skin, side * .05, -.16, -.004, .075, .09, .078);
    const elbow = joint(arm, side * .055, -.2, 0);
    shape(elbow, uniformDark, side * .004, .015, 0, .082, .03, .085); // manga arremangada
    shape(elbow, skin, side * .012, -.075, -.004, .074, .11, .078);
    const wrist = joint(elbow, side * .02, -.165, -.01);
    shape(wrist, "#8c5232", 0, .025, 0, .08, .03, .082); // puño del guante
    shape(wrist, glove, 0, -.03, -.005, .078, .07, .062); // palma
    const fingers = joint(wrist, 0, -.075, -.01);
    shape(fingers, glove, 0, -.035, -.005, .068, .06, .056);
    const thumb = joint(wrist, -side * .045, -.03, -.04);
    shape(thumb, glove, 0, -.03, 0, .026, .045, .028);
    const leg = joint(hip, side * .146, -.037, 0);
    shape(leg, denim, 0, -.115, 0, .12, .15, .134);
    const knee = joint(leg, 0, -.23, 0);
    shape(knee, "#2e4757", 0, 0, -.06, .085, .07, .04); // rodillera
    shape(knee, denim, 0, -.1, 0, .108, .14, .118);
    const ankle = joint(knee, 0, -.2, 0);
    shape(ankle, denim, 0, .02, 0, .112, .03, .122); // ruedo
    shape(ankle, boot, 0, -.035, -.035, .13, .07, .165);
    shape(ankle, "#7a5444", 0, -.04, -.17, .1, .05, .06); // puntera
    shape(ankle, "#e8d9b0", 0, .0, -.12, .05, .012, .04); // cordones
    shape(ankle, sole, 0, -.083, -.045, .14, .022, .19);
    return { side, arm, elbow, wrist, fingers, thumb, leg, knee, ankle };
  });
  const [left, right] = limbs;
  let landing = 0, airborne = false;
  return {
    root, pieces: root.children.length,
    pose(name, t, motion, dt) {
      const speed = motion.speed, stride = Math.min(1, speed / 6.3), run = Math.max(0, (speed - 6.3) / 3.7);
      // La zancada avanza con la distancia: a más velocidad, pasos más rápidos (no patina).
      const phase = motion.phase;
      const breath = Math.sin(t * 2.2), sway = Math.sin(t * 1.3);
      root.position.y = motion.y;
      if (motion.air && !airborne) airborne = true;
      if (!motion.air && airborne) { airborne = false; landing = 1; }
      landing = Math.max(0, landing - dt / .22);
      const squash = Math.sin(landing * Math.PI / 2);
      hip.position.y = .55 + Math.abs(Math.cos(phase)) * .045 * stride - .02 * stride - squash * .13;
      hip.rotation.set(0, -Math.sin(phase) * .12 * stride, Math.sin(phase) * .035 * stride);
      spine.rotation.set(-.06 * stride - .1 * run - squash * .28 + breath * .01, Math.sin(phase) * .2 * stride, 0);
      chest.scale.set(1, 1 + breath * .012 * (1 - stride), 1);
      neck.rotation.set(.04 * stride + .08 * run + squash * .2, -Math.sin(phase) * .08 * stride, 0);
      h.head.rotation.set(-.02 + sway * .02, 0, Math.cos(phase) * .03 * stride);
      for (const l of limbs) {
        const lp = phase + (l.side > 0 ? 0 : Math.PI);
        const swing = Math.sin(lp), lift = Math.max(0, Math.cos(lp));
        const amp = .55 + .25 * run;
        l.leg.rotation.set(swing * amp * stride, 0, l.side * .02);
        l.knee.rotation.set(-(.08 + lift * (.9 + .5 * run)) * stride, 0, 0);
        l.ankle.rotation.set(-(l.leg.rotation.x + l.knee.rotation.x) * .55, 0, 0);
        l.arm.rotation.set(-swing * (.5 + .4 * run) * stride, 0, l.side * (.1 + .02 * breath * (1 - stride)));
        l.elbow.rotation.set(.18 + (.35 + .6 * run) * stride + Math.max(0, -swing) * .3 * stride, 0, 0);
        l.wrist.rotation.set(0, 0, 0); l.fingers.rotation.set(.35 + .5 * run, 0, 0); l.thumb.rotation.set(0, 0, 0);
        if (motion.air) {
          // Subiendo: rodillas arriba y brazos arriba. Cayendo: piernas abajo y brazos abiertos para el equilibrio.
          const up = T.MathUtils.clamp(motion.vy / 7, -1, 1);
          const rise = Math.max(0, up), fall = Math.max(0, -up);
          l.leg.rotation.x = .25 + .75 * rise + .15 * fall + (l.side > 0 ? .25 : -.05) * rise;
          l.knee.rotation.x = -(.35 + 1.0 * rise + .1 * fall);
          l.ankle.rotation.x = .25 * fall + .2;
          l.arm.rotation.set(.6 + 1.6 * rise - .2 * fall, 0, l.side * (.25 + .9 * fall));
          l.elbow.rotation.x = .5 - .2 * fall;
          l.fingers.rotation.x = .1;
        }
        if (squash > 0) {
          l.leg.rotation.x += .75 * squash; l.knee.rotation.x -= 1.3 * squash; l.ankle.rotation.x += .5 * squash;
          l.arm.rotation.z += l.side * .35 * squash;
        }
      }
      const set = (node, axis, value) => { node.rotation[axis] = value; };
      if (name === "saludar") {
        set(right.arm, "x", 2.4); set(right.arm, "z", .35); set(right.elbow, "x", .55);
        set(right.elbow, "z", .5 * Math.sin(t * 9)); set(right.fingers, "x", 0); set(right.thumb, "z", .4);
        neck.rotation.z = .08; spine.rotation.z = -.05;
      }
      if (name === "aplaudir") for (const l of limbs) {
        const clap = Math.abs(Math.sin(t * 9));
        set(l.arm, "x", 1.0); set(l.arm, "z", -l.side * .18); set(l.elbow, "x", 1.0); set(l.elbow, "y", l.side * (.55 + .5 * clap)); set(l.fingers, "x", 0);
      }
      if (name === "festejar") {
        const hop = Math.abs(Math.sin(t * 8)); hip.position.y += hop * .14;
        for (const l of limbs) { set(l.arm, "x", 2.7); set(l.arm, "z", l.side * (.35 + .15 * Math.sin(t * 10))); set(l.elbow, "x", .3 + .4 * Math.abs(Math.sin(t * 10))); set(l.fingers, "x", 1.5); set(l.knee, "x", -.5 * (1 - hop)); set(l.leg, "x", .25 * (1 - hop)); }
        neck.rotation.x = -.25;
      }
      if (name === "pulgar") {
        set(right.arm, "x", 1.2); set(right.arm, "z", -.2); set(right.elbow, "x", 1.1); set(right.wrist, "z", -.3);
        set(right.fingers, "x", 1.6); set(right.thumb, "z", -2.2); neck.rotation.x = -.12; neck.rotation.z = -.08;
      }
      if (name === "cumbia") {
        const b = t * 6;
        hip.rotation.z = Math.sin(b) * .14; hip.rotation.y = Math.sin(t * 3) * .4; spine.rotation.y = -Math.sin(t * 3) * .2; spine.rotation.z = -Math.sin(b) * .1;
        hip.position.y = .53 - Math.abs(Math.sin(b)) * .04;
        for (const l of limbs) {
          const s = Math.sin(b + l.side * 1.6);
          set(l.arm, "x", .75 + .3 * Math.sin(b + l.side)); set(l.arm, "z", l.side * .35); set(l.elbow, "x", 1.5); set(l.elbow, "y", l.side * .25 * Math.sin(b));
          set(l.leg, "x", .3 * s + .15); set(l.knee, "x", -.35 - .3 * Math.max(0, s)); set(l.ankle, "x", .15); set(l.fingers, "x", 1.4);
        }
      }
      if (name === "robot") {
        const beat = Math.floor(t * 4);
        for (const l of limbs) {
          const up = (beat + (l.side > 0 ? 0 : 1)) % 2;
          set(l.arm, "x", up ? 1.57 : .2); set(l.arm, "z", l.side * .12); set(l.elbow, "x", up ? 0 : 1.57); set(l.wrist, "y", up ? 0 : l.side * .6); set(l.fingers, "x", 0);
        }
        neck.rotation.y = beat % 2 ? .45 : -.45; spine.rotation.y = beat % 4 < 2 ? .18 : -.18;
      }
    },
  };
}

export const jumpCycle = 1.35;
/** Un salto como el del juego: sube a 7,1 m/s con gravedad 18, cae con 27 y queda un respiro en el piso. */
export function jumpAt(t) {
  const s = t % jumpCycle, up = 7.1 / 18, peak = 7.1 * up - 9 * up * up, down = Math.sqrt(2 * peak / 27);
  if (s < up) return { y: 7.1 * s - 9 * s * s, vy: 7.1 - 18 * s, air: true };
  if (s < up + down) { const f = s - up; return { y: peak - 13.5 * f * f, vy: -27 * f, air: true }; }
  return { y: 0, vy: 0, air: false };
}
