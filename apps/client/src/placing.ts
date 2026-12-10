import * as T from "three";
import type { ActorState, Snapshot } from "../../../packages/shared/src/protocol";
import { requestedMaterial } from "../../../packages/shared/src/content/delivery";
import { capitalize, materialColors } from "./hand";

/** Ruedita de colocar (ODD-08): grande en el centro para el propio vecino y chica arriba de la cabeza de los demás. */
const tickMs = 1000 / 30;

interface Ring { root: HTMLElement; icon: HTMLElement }
function ring(className: string): Ring {
  const root = document.createElement("div"), icon = document.createElement("span");
  root.className = "place-ring " + className; icon.className = "place-icon";
  root.append(icon);
  return { root, icon };
}

export function createPlacing() {
  const host = document.getElementById("placing")!;
  const own = ring("own"), secs = document.createElement("span"), label = document.createElement("div");
  const title = document.createElement("b"), detail = document.createElement("small");
  secs.className = "place-secs"; label.className = "place-label";
  label.append(title, detail); own.root.append(secs);
  const center = document.createElement("div");
  center.className = "place-center"; center.hidden = true;
  center.append(own.root, label);
  host.append(center);
  const others = new Map<string, Ring & { name: HTMLElement; box: HTMLElement }>();
  // Cada ruedita se ancla al reloj local la primera vez que se ve, así avanza pareja entre fotos del servidor.
  const started = new Map<string, number>();
  let flash: { kind: "done" | "cut"; text: string; until: number } | undefined;
  const point = new T.Vector3();

  function progress(actor: ActorState, tick: number, now: number) {
    const placing = actor.placing!, key = actor.id + "@" + placing.at;
    if (!started.has(key)) started.set(key, now - Math.max(0, tick - placing.at) * tickMs);
    const total = placing.ticks * tickMs, elapsed = now - started.get(key)!;
    return { fraction: Math.min(1, elapsed / total), left: Math.max(0, (total - elapsed) / 1000) };
  }
  function paint(r: Ring, fraction: number, material: string) {
    r.root.style.setProperty("--p", String(fraction));
    r.icon.style.background = materialColors[material] ?? "var(--mat-ladrillos)";
    r.icon.textContent = capitalize(material).charAt(0);
  }

  return {
    /** Avisos del servidor: «✓ …» al terminar y «Se cortó…» al cortarse. */
    notice(text: string, wasPlacing: boolean) {
      if (text.startsWith("Se cortó")) flash = { kind: "cut", text, until: performance.now() + 2200 };
      else if (wasPlacing && text.startsWith("✓")) flash = { kind: "done", text, until: performance.now() + 1100 };
    },
    frame(snapshot: Snapshot, local: ActorState | undefined, camera: T.PerspectiveCamera, now: number, hidden = false) {
      const tick = snapshot.tick, houses = snapshot.match?.houses;
      if (flash && now > flash.until) flash = undefined;
      const mine = local?.placing && !hidden;
      center.hidden = !(mine || (flash && !hidden));
      if (!center.hidden && local) {
        const material = requestedMaterial(houses?.[local.team]?.built ?? 0);
        if (mine && !flash) {
          const { fraction, left } = progress(local, tick, now);
          center.dataset.state = "running";
          paint(own, fraction, material);
          secs.textContent = left.toFixed(1).replace(".", ",") + " s";
          title.textContent = "Colocando " + material;
          detail.textContent = "Quedate cerca de la obra";
        } else if (flash) {
          center.dataset.state = flash.kind;
          paint(own, flash.kind === "done" ? 1 : .45, material);
          secs.textContent = "";
          const [head, ...rest] = flash.text.split(": ");
          title.textContent = flash.kind === "cut" ? "Se cortó" : head;
          detail.textContent = flash.kind === "cut" ? capitalize(rest.join(": ") || flash.text) : "Material colocado";
        }
      }
      const shown = new Set<string>();
      if (!hidden) {
        const width = innerWidth, height = innerHeight;
        camera.updateMatrixWorld();
        for (const actor of snapshot.actors) {
          if (!actor.placing || actor.id === local?.id || actor.downUntil > tick) continue;
          point.set(actor.position.x, actor.position.y + 2.45, actor.position.z).applyMatrix4(camera.matrixWorldInverse);
          if (point.z > 0 || point.z < -45) continue;
          point.applyMatrix4(camera.projectionMatrix);
          const x = (point.x + 1) / 2 * width, y = (1 - point.y) / 2 * height;
          if (x < 0 || x > width || y < 0 || y > height) continue;
          let entry = others.get(actor.id);
          if (!entry) {
            const r = ring("other"), box = document.createElement("div"), name = document.createElement("span");
            box.className = "place-other"; name.className = "place-name";
            box.append(r.root, name); host.append(box);
            entry = { ...r, box, name }; others.set(actor.id, entry);
          }
          shown.add(actor.id);
          paint(entry, progress(actor, tick, now).fraction, requestedMaterial(houses?.[actor.team]?.built ?? 0));
          entry.name.textContent = actor.name;
          entry.box.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px) translate(-50%,-100%)";
          entry.box.hidden = false;
        }
      }
      for (const [id, entry] of others) if (!shown.has(id)) entry.box.hidden = true;
      if (started.size > 64) for (const key of [...started.keys()].slice(0, 32)) started.delete(key);
    },
  };
}
