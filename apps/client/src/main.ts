import * as T from "three";
import { createNeighborhood } from "./world";
import "./style.css";

const canvas = document.querySelector<HTMLCanvasElement>("#world")!;
const button = document.querySelector<HTMLButtonElement>("#enter")!;
const status = document.querySelector<HTMLElement>("#status")!;
const welcome = document.querySelector<HTMLElement>("#welcome")!;
const hint = document.querySelector<HTMLElement>("#walk")!;

function boot() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  const scene = createNeighborhood();
  const camera = new T.PerspectiveCamera(54,1,.08,170);
  camera.rotation.order = "YXZ";
  const keys = new Set<string>();
  let walking = false;
  let yaw = 0;
  let pitch = 0;
  let previous = performance.now();
  function resize() {
    renderer.setSize(window.innerWidth,window.innerHeight,false);
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
  }
  function menu() {
    walking = false;
    keys.clear();
    welcome.hidden = false;
    hint.hidden = true;
    camera.position.set(23,18,35);
    camera.lookAt(-4,.7,2);
    button.focus({preventScroll:true});
  }
  function enter() {
    walking = true;
    welcome.hidden = true;
    hint.hidden = false;
    yaw = 0; pitch = 0;
    camera.position.set(0,1.8,11);
    camera.rotation.set(0,0,0);
    const lock = canvas.requestPointerLock?.();
    lock?.catch(() => {});
  }
  button.addEventListener("click",enter);
  window.addEventListener("keydown",e => {
    if (!walking) return;
    if (e.code === "Escape") {
      if (document.pointerLockElement) document.exitPointerLock();
      menu();
      return;
    }
    keys.add(e.code);
  });
  window.addEventListener("keyup",e => keys.delete(e.code));
  window.addEventListener("blur",() => keys.clear());
  document.addEventListener("pointerlockchange",() => {
    if (!document.pointerLockElement && walking) menu();
  });
  window.addEventListener("mousemove", e => {
    if (!walking) return;
    yaw -= e.movementX*.002;
    pitch = T.MathUtils.clamp(pitch-e.movementY*.002,-1.35,1.35);
    camera.rotation.set(pitch,yaw,0);
  });
  const heading = new T.Vector3();
  const up = new T.Vector3(0,1,0);
  renderer.setAnimationLoop(now => {
    const dt = Math.min((now-previous)/1000,.06);
    previous = now;
    if (walking) {
      heading.set(Number(keys.has("KeyD"))-Number(keys.has("KeyA")),0,
        Number(keys.has("KeyS"))-Number(keys.has("KeyW"))).normalize().applyAxisAngle(up,yaw);
      camera.position.addScaledVector(heading,dt*5);
      camera.position.x = T.MathUtils.clamp(camera.position.x,-42,42);
      camera.position.z = T.MathUtils.clamp(camera.position.z,-42,42);
    }
    renderer.render(scene,camera);
  });
  window.addEventListener("resize",resize);
  resize();
  button.disabled = false;
  status.textContent = "";
  menu();
}
try {
  if (matchMedia("(pointer: coarse) and (max-width: 850px)").matches) {
    status.textContent = "Para jugar necesitás una computadora con teclado y mouse.";
  } else {
    boot();
  }
} catch {
  status.textContent = "El barrio necesita WebGL 2. Activá la aceleración gráfica o probá con otro navegador de escritorio.";
}

