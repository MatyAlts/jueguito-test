import { itemInfo } from "../../../packages/shared/src/content/item-info";
import { neighborhoodItems } from "../../../packages/shared/src/content/props";
import { nextBaseStage } from "../../../packages/shared/src/content/building";
import { shopPrice } from "../../../packages/shared/src/content/shop";
import type { ActorState, Snapshot } from "../../../packages/shared/src/protocol";
import { keyText, type GameSettings } from "./feel/settings";
import { propNames } from "./population";

export const materialColors: Record<string, string> = {
  cemento: "var(--mat-cemento)", ladrillos: "var(--mat-ladrillos)", madera: "var(--mat-madera)",
  tejas: "var(--mat-tejas)", caños: "var(--mat-canos)", cables: "var(--mat-cables)", pintura: "var(--mat-pintura)",
};
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export interface HandView {
  state: "empty" | "held" | "unpaid"; name: string; detail: string;
  initial: string; color?: string; keys: [string, string][];
}
const stageUse = { foundation: "tus cimientos", walls: "tus paredes", roof: "tu techo", water: "tu agua corriente",
  power: "tu instalación eléctrica", door: "tu puerta de calle" } as const;

export function describeHand(snapshot: Snapshot, local: ActorState, jumpKey: string, charging = false): HandView {
  const cargo = snapshot.shop?.cargo[local.id];
  if (cargo) {
    const info = itemInfo(cargo.sku);
    const name = info?.name ?? cargo.sku;
    const kind = info?.kindLabel ?? "Paquete";
    if (!cargo.paid) {
      const price = snapshot.match ? shopPrice(cargo.sku, local.team, snapshot.match.houses) : info?.price;
      return { state: "unpaid", name: name + " · $" + price, initial: name.charAt(0),
        detail: "⚠ Sin pagar. Si salís, queda anotado y hay recargo.",
        keys: [["Clic der.", "devolver"]] };
    }
    return { state: "held", name, initial: name.charAt(0),
      detail: "Pago ✓ · " + kind + (info?.kind === "sabotage" ? " para una casa rival" : " para tu casa"),
      keys: [["Clic", "usar"]] };
  }
  const prop = snapshot.props.find(p => p.holder === local.id || p.partner === local.id);
  if (!prop) return { state: "empty", name: "Nada", initial: "✋", detail: "No tenés ningún objeto seleccionado",
    keys: [["Clic", "agarrar"], [jumpKey, "saltar"]] };
  if (prop.item) {
    const item = neighborhoodItems[prop.item], name = capitalize(item.name);
    const detail = !item.heavy ? "Objeto del barrio"
      : prop.partner ? "Pesada: la cargan de a dos" : "Pesada: solo vas lento. De a dos, normal.";
    return { state: "held", name, initial: name.charAt(0), detail: charging ? "Fuerza del lanzamiento" : detail,
      keys: charging ? [["Clic der.", "soltar y lanzar"]] : item.heavy ? [["Clic", "soltar"]] : [["Clic", "soltar"], ["Clic der.", "revolear"]] };
  }
  const material = prop.material ?? (prop.kind === "brick" ? "ladrillos" : undefined);
  const name = capitalize(material ?? propNames[prop.kind]);
  const house = snapshot.match?.houses.find(h => h.team === local.team);
  const stage = house ? nextBaseStage(house.built) : undefined;
  const detail = !material ? "Objeto para revolear"
    : stage && stage.material === material ? "Material de obra · para " + stageUse[stage.id] : "Material de obra";
  return { state: "held", name, initial: name.charAt(0), color: materialColors[material?.toLowerCase() ?? ""],
    detail: charging ? "Fuerza del lanzamiento" : detail,
    keys: charging ? [["Clic der.", "soltar y lanzar"]] : [["Clic", material ? "colocar o soltar" : "soltar"], ["Clic der.", "revolear"]] };
}

export function createHand(settings: GameSettings) {
  const el = (id: string) => document.getElementById(id)!;
  const root = el("hand"), slot = el("hand-slot"), keys = el("hand-keys");
  let last = "";
  return (snapshot: Snapshot, local: ActorState, charging = false) => {
    const view = describeHand(snapshot, local, keyText(settings.value.keys.Space), charging);
    const signature = JSON.stringify(view);
    if (signature === last) return;
    last = signature;
    root.dataset.state = view.state;
    el("hand-name").textContent = view.name;
    el("hand-detail").textContent = view.detail;
    const swatch = document.createElement("i");
    if (view.color) { swatch.style.background = view.color; slot.replaceChildren(swatch); }
    else slot.textContent = view.initial;
    keys.replaceChildren(...view.keys.map(([key, action]) => {
      const row = document.createElement("span"), cap = document.createElement("kbd");
      cap.textContent = key; row.append(cap, " ", action); return row;
    }));
  };
}
