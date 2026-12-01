import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import type { Face } from "../../../packages/shared/src/protocol";
import { cameraExpression } from "./camera-expression";
import "./face-camera.css";

export function createFaceCamera() {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  let generation = 0;
  let phase: "off" | "starting" | "on" = "off";
  let stream: MediaStream | undefined;
  let detector: FaceLandmarker | undefined;
  let face: Partial<Face> | undefined;
  let previousTime = -1, nextFrame = 0, raf = 0;
  const panels: HTMLDetailsElement[] = [];
  const controls: HTMLButtonElement[] = [];
  const messages: HTMLElement[] = [];
  const badge = document.createElement("button");
  badge.type = "button";
  badge.id = "camera-indicator";
  badge.hidden = true;
  badge.onclick = () => stop();
  document.querySelector("main")!.append(badge);

  function show(message: string) {
    for (const label of messages) {
      if (label.textContent !== message) label.textContent = message;
    }
    const active = phase !== "off";
    for (const control of controls) {
      control.textContent = active ? "Apagar cámara" : "Activar mi cámara";
      control.setAttribute("aria-pressed",String(active));
    }
    badge.hidden = !active;
    badge.textContent = phase === "starting" ? "Preparando cámara · Cancelar" : "● Cámara encendida · Apagar";
  }

  function stop(message = "Cámara apagada.") {
    generation++;
    cancelAnimationFrame(raf);
    phase = "off";
    face = undefined;
    stream?.getTracks().forEach(track=>track.stop());
    stream = undefined;
    video.pause();
    video.srcObject = null;
    detector?.close();
    detector = undefined;
    show(message);
  }

  function track(now: number) {
    if (phase !== "on" || !detector) return;
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.currentTime !== previousTime && now >= nextFrame) {
      previousTime = video.currentTime;
      nextFrame = now + 1000/12;
      try {
        face = cameraExpression(detector.detectForVideo(video, now));
        show(face ? "Tu cara mueve al vecino." : "Acercá la cara y mirá hacia la cámara.");
      } catch {
        stop("La cámara dejó de leer la imagen. Podés volver a activarla.");
        return;
      }
    }
    raf = requestAnimationFrame(track);
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      show("Para usar la cámara, abrí el juego por HTTPS o en localhost.");
      return;
    }
    const revision = ++generation;
    phase = "starting";
    show("Esperando permiso de cámara…");
    try {
      const acquired = await navigator.mediaDevices.getUserMedia({
        audio:false, video:{width:{ideal:480},height:{ideal:360},frameRate:{ideal:15,max:24}},
      });
      if (revision !== generation) { acquired.getTracks().forEach(t=>t.stop()); return; }
      stream = acquired;
      for (const track of acquired.getTracks()) {
        track.addEventListener("ended",()=>{ if (revision === generation) stop("Se desconectó la cámara."); }, {once:true});
      }
      video.srcObject = stream;
      await video.play();
      if (revision !== generation) return;
      show("Cámara encendida. Cargando el lector de gestos…");
      badge.textContent = "● Cámara encendida · Apagar";
      const { createDetector } = await import("./camera-detector");
      if (revision !== generation) return;
      const ready = await createDetector();
      if (revision !== generation) { ready.close(); return; }
      detector = ready;
      previousTime = -1; nextFrame = 0; phase = "on";
      show("Buscando tu cara…");
      raf = requestAnimationFrame(track);
    } catch (error) {
      if (revision !== generation) return;
      const denied = error instanceof DOMException && error.name === "NotAllowedError";
      stop(denied ? "El permiso quedó apagado. Podés seguir usando E y la rueda de gestos." :
        "No se pudo preparar la cámara. Revisá el dispositivo y volvé a intentar.");
    }
  }

  for (const id of ["lobby","pause"]) {
    const host = document.getElementById(id==="pause"?"pause-extras":id);
    if (!host) continue;
    const panel = document.createElement("details");
    panel.id = "face-camera-"+id;
    panel.className = "face-camera";
    const summary = document.createElement("summary");
    summary.textContent = "Cámara para gestos";
    const info = document.createElement("small");
    info.textContent = "Tu video se procesa en esta compu. Al barrio llegan solo números de ojos, cejas y boca.";
    const button = document.createElement("button");
    button.type = "button";
    button.onclick = () => { if (phase === "off") void start(); else stop(); };
    const status = document.createElement("small");
    status.setAttribute("role","status");
    panel.append(summary,info,button,status);
    host.append(panel);
    controls.push(button); messages.push(status); panels.push(panel);
  }
  show("Cámara apagada.");
  const onPageHide = () => stop();
  window.addEventListener("pagehide",onPageHide);
  return {
    sample: () => face,
    dispose() {
      stop();
      panels.forEach(p=>p.remove());
      badge.remove();
      window.removeEventListener("pagehide",onPageHide);
    },
  };
}
