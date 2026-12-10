import { afterEach, beforeEach, expect, it } from "vitest";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import { MatchEngine } from "../../packages/shared/src/match";
import { NeighborhoodShop } from "../../apps/server/src/shop";
import { NeighborhoodDistrict } from "../../apps/server/src/district";
import { ConstructionBots, stepPlacements } from "../../apps/server/src/construction";
import type { ActorState } from "../../packages/shared/src/protocol";

// ODD-08: los personajes del barrio aceleran, frenan y doblan de a poco; los bots no quedan trabados.
let physics: NeighborhoodPhysics, match: MatchEngine;
const face = { gazeX: 0, gazeY: 0, mouth: 0, emotion: 0 };
beforeEach(async () => { physics = await NeighborhoodPhysics.create(); physics.stockMaterials(); match = new MatchEngine(5, false, 1); });
afterEach(() => physics.dispose());

it("lets the district residents speed up gently, keep walking and turn without snapping", () => {
  const shop = new NeighborhoodShop(match, physics, 5), district = new NeighborhoodDistrict(match, physics, 5, shop);
  const rulo = district.residents.find("rulo")!;
  const start = { ...rulo.position };
  district.residents.step(1 / 30, [], undefined);
  // Arranca de a poco: el primer paso no es a velocidad plena.
  expect(Math.hypot(rulo.position.x - start.x, rulo.position.z - start.z)).toBeLessThan(.01);
  let walked = 0, biggestTurn = 0, previous = { ...rulo.position }, yaw = rulo.yaw;
  for (let i = 0; i < 30 * 20; i++) {
    district.residents.step(1 / 30, [], undefined);
    walked += Math.hypot(rulo.position.x - previous.x, rulo.position.z - previous.z);
    biggestTurn = Math.max(biggestTurn, Math.abs(Math.atan2(Math.sin(rulo.yaw - yaw), Math.cos(rulo.yaw - yaw))));
    previous = { ...rulo.position }; yaw = rulo.yaw;
  }
  // Rulo reparte a 3,1 m/s: en 20 s, doblando esquinas, hace más de 45 m.
  expect(walked).toBeGreaterThan(45);
  // Cada cuadro gira poco (4,5 rad/s); solo al pie de un punto puede acomodarse de una vez.
  expect(biggestTurn).toBeLessThan(Math.PI / 2);
});

it("keeps a bot working through a whole run without standing still for long", () => {
  const bots = new ConstructionBots(7);
  const bot: ActorState = { id: "bot-0", name: "Bot", team: 0, bot: true, acknowledged: 0, downUntil: 0, position: physics.layout.dock(0),
    velocity: { x: 0, y: 0, z: 0 }, yaw: 0, face };
  physics.addActor(bot.id, bot.position);
  const positions: { x: number; z: number }[] = [], placingAt = new Set<number>();
  for (let i = 0; i < 30 * 30; i++) {
    for (const house of match.state.houses) physics.supply(house.team, "cemento");
    bots.update([bot], physics, match); stepPlacements([bot], physics, match);
    physics.step(); match.advance(1 / 30);
    if (i % 30 === 0) { if (bot.placing) placingAt.add(positions.length); positions.push({ ...physics.actor(bot.id)!.position }); }
  }
  // Nunca pasa más de 4 s seguidos clavado en el mismo lugar mientras tiene algo que hacer.
  let still = 0, longest = 0;
  for (let i = 1; i < positions.length; i++) {
    const moved = Math.hypot(positions[i].x - positions[i - 1].x, positions[i].z - positions[i - 1].z);
    still = moved < .1 && !placingAt.has(i) ? still + 1 : 0;
    longest = Math.max(longest, still);
  }
  expect(longest).toBeLessThanOrEqual(4);
  expect(match.state.houses[0].built).toBeGreaterThan(0);
});
