export const building = {
  standardSeconds: 960, shortSeconds: 600, afternoonAt: 300, nightAt: 660,
  earliestBell: 540, earliestVictory: 600, partySeconds: 90, guestTravelSeconds: 45,
  initialMoney: 28, deliveryPay: 8, installationValue: 13, roomValue: 40,
  combinationValue: 36, partyBonus: 500, secretValue: 25, damagePenalty: 12,
  maxDecorations: 12,
} as const;

export const workPlan = [
  { id: "foundation", name: "Cimientos", material: "cemento", total: 3 },
  { id: "walls", name: "Paredes", material: "ladrillos", total: 3 },
  { id: "roof", name: "Techo", material: "tejas", total: 3 },
  { id: "water", name: "Agua corriente", material: "caños", total: 1 },
  { id: "power", name: "Instalación eléctrica", material: "cables", total: 1 },
  { id: "door", name: "Puerta de calle", material: "madera", total: 1 },
] as const;
export const BASE_COMPLETE = workPlan.reduce((sum, stage) => sum + stage.total, 0);
export const rooms = ["cocina", "baño", "dormitorio", "jardín", "quincho"] as const;
export const styles = ["Chapa de colores", "Casa chorizo", "Chalet de balneario"] as const;
export const furnishings = [
  { id: "mesa", name: "Mesa ratona", cost: 12, value: 28 },
  { id: "sillón", name: "Sillón de cuerina", cost: 16, value: 34 },
  { id: "reposera", name: "Reposera playera", cost: 13, value: 31 },
  { id: "pelopincho", name: "Pileta de lona", cost: 15, value: 33 },
] as const;
export const additions = [
  { id: "segundo piso", cost: 44, value: 92 }, { id: "pileta", cost: 32, value: 71 },
  { id: "quincho grande", cost: 36, value: 78 }, { id: "terraza", cost: 28, value: 64 },
] as const;
export const combinations = [["mesa", "sillón"], ["reposera", "pelopincho"]] as const;

export function nextBaseStage(completed: number) {
  let end = 0;
  return workPlan.find(stage => { end += stage.total; return completed < end; });
}

const positiveValues = [
  ...Object.values(building), ...workPlan.map(stage => stage.total),
  ...furnishings.flatMap(item => [item.cost, item.value]), ...additions.flatMap(item => [item.cost, item.value]),
];
if (positiveValues.some(value => !Number.isSafeInteger(value) || value <= 0)
  || !(building.afternoonAt < building.earliestBell && building.earliestBell < building.nightAt
  && building.nightAt < building.standardSeconds)
  || building.earliestBell + building.partySeconds < building.earliestVictory) {
  throw new Error("Invalid building economy or match schedule");
}
