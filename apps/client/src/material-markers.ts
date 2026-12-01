import * as T from "three";
import { nextBaseStage, workPlan } from "../../../packages/shared/src/content/building";
import type { NeighborhoodLayout } from "../../../packages/shared/src/layout";
import type { ActorState, Snapshot, Vec3 } from "../../../packages/shared/src/protocol";
import { capitalize, materialColors } from "./hand";
import { houseNames } from "./plots";

export interface Marker {
  id: string; title: string; detail: string; material: string; wanted: boolean; at: Vec3;
  /** Rótulo al pie de un corralón, sin material ni flecha. */
  label?: boolean;
}
const rivalRange = 26;
/** Medio ancho del cartel más largo, para que no se corte contra el borde. */
const margin = 145;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.z - b.z);

/** Qué carteles mostrar: el corralón propio (o la obra, si ya llevás el material), los rivales cercanos y sus rótulos. */
export function planMarkers(snapshot: Snapshot, local: ActorState, layout: NeighborhoodLayout): Marker[] {
  if (snapshot.phase === "appraisal" || snapshot.match?.phase === "appraisal") return [];
  const match = snapshot.match && snapshot.match.phase !== "lobby" ? snapshot.match : undefined;
  const markers: Marker[] = [];
  const held = snapshot.props.find(p => p.holder === local.id);
  for (let team = 0; team < 4; team++) {
    const own = team === local.team;
    const dock = layout.dock(team), second = layout.dock(team, 1);
    const distance = flat(local.position, dock);
    const near = own || distance <= rivalRange;
    if (near) markers.push({ id: "label-" + team, label: true, material: "", detail: "", wanted: own,
      title: own ? "Tu corralón · " + houseNames[team] : houseNames[team],
      at: { x: (dock.x + second.x) / 2, y: 0, z: (dock.z + second.z) / 2 } });
    const meters = Math.round(distance) + " m";
    const above = { x: dock.x, y: 1.35, z: dock.z };
    const house = match?.houses.find(h => h.team === team);
    if (!house) {
      if (own) markers.push({ id: "dock-" + team, title: "Tu corralón", material: "cemento", wanted: true,
        detail: "Los materiales llegan al empezar · " + meters, at: above });
      continue;
    }
    const stage = nextBaseStage(house.built);
    if (own && held?.material) {
      if (stage && held.material !== stage.material) continue;
      const site = layout.site(team);
      // Avance dentro de la etapa actual, no de toda la obra.
      const before = stage ? workPlan.slice(0, workPlan.indexOf(stage)).reduce((sum, s) => sum + s.total, 0) : 0;
      markers.push({ id: "site", title: "Dejalo acá", material: held.material, wanted: true,
        detail: "Tu obra" + (stage ? " · " + stage.name + " " + (house.built - before) + " / " + stage.total : "")
          + " · " + Math.round(flat(local.position, site)) + " m",
        at: { x: site.x, y: 2.1, z: site.z } });
      continue;
    }
    const parcels = snapshot.props.filter(p => p.id.startsWith("material-" + team + "-") && p.material
      && !p.holder && flat(p.position, dock) < 4);
    if (!parcels.length) {
      // El propio no desaparece nunca: si está vacío, lo dice.
      if (own) markers.push({ id: "dock-" + team, title: "Tu corralón", material: stage?.material ?? "pintura", wanted: true,
        detail: "Vacío: tus paquetes están afuera · " + meters, at: above });
      continue;
    }
    if (!near) continue;
    const wanted = own && Boolean(stage && parcels.some(p => p.material === stage.material));
    const material = (wanted ? stage!.material : parcels[0].material)!;
    markers.push({ id: "dock-" + team, title: capitalize(material), material, wanted,
      detail: own ? "Tu corralón · " + (wanted ? "Lo necesitás · " : "") + meters : "", at: above });
  }
  return markers;
}

export function createMaterialMarkers() {
  const host = document.getElementById("markers")!;
  const nodes = new Map<string, { root: HTMLElement; title: HTMLElement; detail: HTMLElement; swatch: HTMLElement }>();
  const point = new T.Vector3();
  function node(id: string) {
    let entry = nodes.get(id);
    if (!entry) {
      const root = document.createElement("div"), plate = document.createElement("div"), swatch = document.createElement("i");
      const text = document.createElement("span"), title = document.createElement("b"), detail = document.createElement("small");
      root.className = "marker"; plate.className = "plate";
      text.append(title, detail); plate.append(swatch, text); root.append(plate); host.append(root);
      entry = { root, title, detail, swatch }; nodes.set(id, entry);
    }
    return entry;
  }
  function frame(markers: Marker[], camera: T.PerspectiveCamera) {
    const shown = new Set<string>();
    const width = window.innerWidth, height = window.innerHeight;
    camera.updateMatrixWorld();
    for (const marker of markers) {
      point.set(marker.at.x, marker.at.y, marker.at.z).applyMatrix4(camera.matrixWorldInverse);
      const behind = point.z > 0, side = point.x;
      point.applyMatrix4(camera.projectionMatrix);
      const x = (point.x + 1) / 2 * width, y = (1 - point.y) / 2 * height;
      const outside = behind || x < 0 || x > width || y < 0 || y > height;
      // Un rival fuera de la pantalla no aporta; el propio se queda pegado al borde.
      if (outside && (!marker.wanted || marker.label)) continue;
      const entry = node(marker.id);
      shown.add(marker.id);
      entry.title.textContent = marker.title;
      entry.detail.textContent = marker.detail;
      entry.swatch.style.background = materialColors[marker.material.toLowerCase()] ?? "var(--mat-ladrillos)";
      entry.root.classList.toggle("wanted", marker.wanted);
      entry.root.classList.toggle("other", !marker.wanted && !marker.label);
      entry.root.classList.toggle("dock-label", Boolean(marker.label));
      entry.swatch.hidden = Boolean(marker.label);
      entry.detail.hidden = !marker.detail;
      entry.root.classList.toggle("edge", outside);
      const left = outside ? (side < 0 ? margin : width - margin) : Math.max(margin, Math.min(width - margin, x));
      const top = outside ? height * .46 : Math.max(150, Math.min(height - 190, y));
      entry.root.dataset.side = outside ? (side < 0 ? "left" : "right") : "";
      entry.root.style.transform = "translate(" + Math.round(left) + "px," + Math.round(top) + "px) translate(-50%," + (marker.label ? "0" : "-100%") + ")";
      entry.root.hidden = false;
    }
    for (const [id, entry] of nodes) if (!shown.has(id)) entry.root.hidden = true;
  }
  return { frame, clear() { for (const entry of nodes.values()) entry.root.hidden = true; } };
}
