import { DEFENSES, SABOTAGES, type DefenseId, type SabotageId } from "./sabotages";
import { BETS, TOOLS, maxBetsPerRound, stake } from "./shop";

export type ItemKind = "sabotage" | "defense" | "tool" | "bet";
export interface ItemInfo {
  name: string; kind: ItemKind; kindLabel: string; price: number;
  use: string; noteTitle?: string; note?: string;
}

// Cada texto describe lo que hace el servidor, no la frase de color del catálogo.
const sabotageUse: Record<SabotageId, string> = {
  power: "le corta la luz a la casa",
  water: "la deja sin agua y no pueden colocar cemento hasta reabrirla",
  banana: "hace caer a sus dueños cuando pasan por el frente",
  letter: "el buzón se vuelve trampa y tumba a quien lo abra de frente",
  trash: "le resta puntos a la tasación hasta que la junten",
  paint: "le mancha la pared y le resta puntos hasta repintar",
  cement: "quien lo pisa se cae y tarda en levantarse",
  goose: "un ganso persigue y tumba a los dueños",
  helium: "esa pareja habla con voz finita",
  tool: "les saca la última herramienta instalada",
  pizza: "las cajas tapan el frente y anulan la puerta",
  sign: "le resta puntos a la tasación hasta que lo arranquen",
  sprinkler: "empuja a los dueños y moja el cemento",
  gnome: "escuchás lo que se habla cerca del gnomo",
  report: "les cae una multa, que se anula si la arreglan a tiempo",
  theft: "te llevás parte de su plata y les desviás un material",
  bang: "estalla tras la mecha y revolea lo que haya cerca",
  barricade: "bloquea el paso frente a la casa",
};
const defenseUse: Record<DefenseId, string> = {
  padlock: "evita que te bajen la térmica o te escondan una herramienta",
  alarm: "frena el robo a mano",
  dog: "frena los gansos y el gnomo espía",
  fence: "frena la barricada y las 40 pizzas",
  camera: "frena el cartel SE VENDE y la basura volcada",
  trap: "frena la cáscara de banana y el cemento fresco",
  sensor: "frena la bomba de estruendo y la de pintura",
};
const toolUse: Record<typeof TOOLS[number]["id"], { use: string; note: string }> = {
  pail: { use: "cada paquete de cemento que coloques vale por dos", note: "Un rival puede esconderlo." },
  trowel: { use: "cada paquete de ladrillos que coloques vale por dos", note: "Un rival puede esconderla." },
  drill: { use: "cada paquete de tejas que coloques vale por dos", note: "Necesita luz en la casa. Un rival puede esconderlo." },
};

export function itemInfo(sku: string): ItemInfo | undefined {
  const s = SABOTAGES.find(item => item.id === sku);
  if (s) return {
    name: s.name, kind: "sabotage", kindLabel: "Sabotaje", price: s.cost,
    use: "Usalo en una casa rival: " + sabotageUse[s.id] + ". Dura " + s.duration + " s.",
    noteTitle: "Se arregla", note: s.counter + ".",
  };
  const d = DEFENSES.find(item => item.id === sku);
  if (d) return {
    name: d.name, kind: "defense", kindLabel: "Defensa", price: d.cost,
    use: "Instalalo en tu casa: " + defenseUse[d.id] + ".", noteTitle: "Ojo", note: d.weakness,
  };
  const t = TOOLS.find(item => item.id === sku);
  if (t) return {
    name: t.name, kind: "tool", kindLabel: "Herramienta", price: t.cost,
    use: "Dejalo en tu casa: " + toolUse[t.id].use + ".", noteTitle: "Ojo", note: toolUse[t.id].note,
  };
  const b = BETS.find(item => item.id === sku);
  if (!b) return;
  const limit = " Abre solo de noche, hasta " + maxBetsPerRound + " apuestas por pareja.";
  return {
    name: b.name, kind: "bet", kindLabel: "Apuesta", price: stake,
    use: b.id === "neighbor"
      ? "Apostá a que tu pareja termina la casa primero: si pasa, cobrás $" + b.prize + "." + limit
      : String(100 * b.chance).replace(".", ",") + " % de chance de cobrar $" + b.prize + "." + limit,
  };
}
