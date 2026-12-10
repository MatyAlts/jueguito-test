import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NeighborhoodShop } from "../../apps/server/src/shop";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import { MatchEngine } from "../../packages/shared/src/match";
import { movement } from "../../packages/shared/src/content/movement";
import { stake } from "../../packages/shared/src/content/shop";
import { NeighborhoodLayout } from "../../packages/shared/src/layout";
import { plotCenter } from "../../packages/shared/src/content/plots";
import { lampSpots } from "../../packages/shared/src/content/street";
import { DECOR, PRIZES, ROULETTE_PAIRS, TASER, counterFront, decorValue, rollPrize } from "../../packages/shared/src/content/roulette";
import { EASTER_EGGS } from "../../packages/shared/src/content/easter-eggs";
import type { ActorState, InputIntent } from "../../packages/shared/src/protocol";
import type { Feat } from "../../packages/shared/src/content/wardrobe";
import { SabotageSystem } from "../../packages/shared/src/sabotage";

const face = { gazeX: 0, gazeY: 0, emotion: 0, mouth: 0 };
const input: InputIntent = { sequence: 1, forward: 0, strafe: 0, yaw: 0, jump: false, sprint: false, action: "none", face };
const person = (id: string, team: number): ActorState => ({ id, name: id, team, bot: false, position: { x: 0, y: 0, z: 0 },
  velocity: { x: 0, y: 0, z: 0 }, yaw: 0, acknowledged: 0, downUntil: 0, face });

const layout = new NeighborhoodLayout();
/** Parado adelante del mostrador del puesto, mirando la rueda. */
const atCounter = (stand: number) => {
  const spot = layout.roulettes[stand], front = counterFront(spot);
  return { x: front.x + Math.sin(spot.rotation) * .82, z: front.z + Math.cos(spot.rotation) * .82, yaw: spot.rotation };
};

describe("movement feel", () => {
  let physics: NeighborhoodPhysics;
  beforeEach(async () => { physics = await NeighborhoodPhysics.create(); });
  afterEach(() => physics.dispose());
  const settle = (id: string) => { for (let i = 0; i < 15; i++) { physics.setIntent(id, input); physics.step(); } };
  const walk = (id: string, ticks: number, changes: Partial<InputIntent> = { forward: 1 }) => {
    for (let i = 0; i < ticks; i++) { physics.setIntent(id, { ...input, ...changes }); physics.step(); }
    const v = physics.actor(id)!.velocity; return Math.hypot(v.x, v.z);
  };

  it("speeds up and slows down over a few ticks instead of snapping", () => {
    physics.addActor("A", { x: 0, y: 0, z: 12 }); settle("A");
    const first = walk("A", 1);
    expect(first).toBeGreaterThan(.5);
    expect(first).toBeLessThan(movement.walk * .6);
    expect(walk("A", 8)).toBeCloseTo(movement.walk, 0);
    const braking = walk("A", 1, {});
    expect(braking).toBeGreaterThan(.5);
    expect(walk("A", 6, {})).toBeLessThan(.05);
  });
  it("keeps bots on instant steering so their errands stay on time", () => {
    physics.addActor("bot", { x: 0, y: 0, z: 12 }, false); settle("bot");
    expect(walk("bot", 1)).toBeCloseTo(movement.walk, 0);
  });
  it("tapping jump hops lower than holding it", () => {
    physics.addActor("A", { x: 0, y: 0, z: 12 }); settle("A");
    const peak = (hold: number) => {
      let top = 0;
      for (let i = 0; i < 40; i++) { physics.setIntent("A", { ...input, jump: i < hold }); physics.step(); top = Math.max(top, physics.actor("A")!.position.y); }
      return top;
    };
    const tap = peak(1), held = peak(14);
    expect(held).toBeGreaterThan(1.2);
    expect(tap).toBeLessThan(held * .6);
  });
  it("a fresh mate makes the next jumps higher for a while", () => {
    physics.addActor("A", { x: 0, y: 0, z: 12 }); settle("A");
    physics.boost("A", 300);
    let top = 0;
    for (let i = 0; i < 40; i++) { physics.setIntent("A", { ...input, jump: i < 20 }); physics.step(); top = Math.max(top, physics.actor("A")!.position.y); }
    expect(top).toBeGreaterThan(1.9);
  });
});

describe("roulette, taser and easter eggs", () => {
  let physics: NeighborhoodPhysics, match: MatchEngine;
  const notes: Array<[string, string]> = [];
  const shooter = person("shooter", 0), victim = person("victim", 1), partner = person("partner", 0);
  beforeEach(async () => {
    physics = await NeighborhoodPhysics.create(); notes.length = 0;
    match = new MatchEngine(42, false, 1);
    for (const actor of [shooter, victim, partner]) { actor.cosmetic = undefined; physics.addActor(actor.id, { x: 0, y: 0, z: 30 }); }
  });
  afterEach(() => physics.dispose());
  const place = (actor: ActorState, x: number, z: number, yaw = 0) => {
    physics.correctActor(actor.id, { x, y: 0, z }, { x: 0, y: 0, z: 0 }, 0); actor.yaw = yaw;
  };
  const feats: Array<[string, Feat]> = [];
  const shopWith = (seed: number) => { feats.length = 0; return new NeighborhoodShop(match, physics, seed, true, (id, text) => notes.push([id, text]), (id, feat) => feats.push([id, feat])); };

  it("weights sum to 100 and every prize can come out", () => {
    expect(PRIZES.reduce((sum, p) => sum + p.weight, 0)).toBe(100);
    const kinds = new Set(Array.from({ length: 1000 }, (_, i) => rollPrize(i / 1000)));
    expect([...kinds].sort()).toEqual(PRIZES.map(p => p.kind).sort());
    expect(rollPrize(.9999)).toBe("taser");
  });

  it("pays every kind of prize from the wheel at night", () => {
    match.advance(660); expect(match.state.phase).toBe("night");
    const seen = new Set<string>();
    for (let seed = 1; seed < 400 && seen.size < 6; seed++) {
      // Semillas desparramadas: el generador de Tito da casi lo mismo con semillas vecinas.
      const shop = shopWith(Math.imul(seed, 2654435761) >>> 0), house = match.state.houses[0];
      house.money = 100; delete shop.state.cargo[shooter.id];
      const before = { money: house.money, decor: house.decor.length, cosmetic: shooter.cosmetic };
      const stand = seed % 2, spot = atCounter(stand);
      place(shooter, spot.x, spot.z, spot.yaw);
      expect(shop.interact(shooter, "grab")).toBe(true);
      const result = shop.state.betResult!;
      expect(result.actor).toBe(shooter.id);
      expect(result.stand).toBe(stand);
      if (shop.state.tasers![shooter.id]) { seen.add("taser"); expect(shop.state.tasers![shooter.id]).toEqual({ uses: TASER.uses, readyAt: 0 }); }
      else if (house.decor.length > before.decor) { seen.add("decor"); expect(house.appraisal.decor).toBe(house.decor.length * decorValue); }
      else if (shooter.cosmetic !== before.cosmetic) seen.add("cosmetic");
      else if (shop.state.cargo[shooter.id]) { seen.add("item"); expect(shop.state.cargo[shooter.id].paid).toBe(true); }
      else if (house.money > before.money - stake) seen.add("money");
      else { seen.add("nothing"); expect(result.won).toBe(false); }
    }
    expect([...seen].sort()).toEqual(["cosmetic", "decor", "item", "money", "nothing", "taser"]);
    expect(match.state.houses[0].decor.every(id => DECOR.some(d => d.id === id))).toBe(true);
  });

  it("knocks out a rival in front for 16 s, then recharges for 90 s and runs out after two uses", () => {
    const shop = shopWith(7);
    shop.state.tasers![shooter.id] = { uses: TASER.uses, readyAt: 0 };
    const everyone = [shooter, victim, partner];
    place(shooter, 0, 30, 0); place(victim, 0, 25); place(partner, 0, 27);
    // El compañero tapa la línea, pero no se le puede disparar: apunta al rival de atrás.
    const shot = shop.taser(shooter, everyone);
    expect(shot.zap?.target).toBe(victim.id);
    expect(physics.actor(victim.id)!.downUntil - physics.tick).toBe(TASER.knockoutSeconds * 30);
    expect(physics.actor(partner.id)!.downUntil).toBe(0);
    expect(shop.state.tasers![shooter.id]).toEqual({ uses: 1, readyAt: physics.tick + TASER.rechargeSeconds * 30 });
    expect(notes.some(([id, text]) => id === victim.id && text.includes("16"))).toBe(true);

    const waiting = shop.taser(shooter, everyone);
    expect(waiting.zap).toBeUndefined();
    expect(waiting.notice).toContain("recargando");

    physics.setTick(physics.tick + TASER.rechargeSeconds * 30);
    for (let i = 0; i < 3; i++) physics.step();
    place(victim, 0, 25);
    const second = shop.taser(shooter, everyone);
    expect(second.zap?.target).toBe(victim.id);
    expect(shop.state.tasers![shooter.id]).toBeUndefined();
    expect(shop.taser(shooter, everyone).notice).toContain("No tenés taser");
  });

  it("misses rivals behind, out of range or behind a wall without spending a use", () => {
    const shop = shopWith(7);
    shop.state.tasers![shooter.id] = { uses: TASER.uses, readyAt: 0 };
    place(shooter, 0, 30, 0); place(victim, 0, 34);
    expect(shop.taser(shooter, [shooter, victim]).zap).toBeUndefined();
    place(victim, 0, 30 - TASER.range - 1);
    expect(shop.taser(shooter, [shooter, victim]).zap).toBeUndefined();
    // La pared del fondo del súper de Don Tito está en z = -5.
    place(shooter, 0, -2, Math.PI); place(victim, 0, -8);
    expect(shop.taser(shooter, [shooter, victim]).zap).toBeUndefined();
    expect(shop.state.tasers![shooter.id].uses).toBe(TASER.uses);
  });

  it("each easter egg rewards a neighbor once per round and the cat grants a free spin", () => {
    const shop = shopWith(3);
    const cofre = EASTER_EGGS.find(e => e.id === "tesoro")!, gato = EASTER_EGGS.find(e => e.id === "gato")!;
    const house = match.state.houses[0], money = house.money;
    place(shooter, cofre.position.x + .5, cofre.position.z);
    expect(shop.interact(shooter, "grab")).toBe(true);
    expect(house.money).toBe(money + 12);
    shop.interact(shooter, "grab");
    expect(house.money).toBe(money + 12);
    expect(shop.state.eggs![shooter.id]).toEqual(["tesoro"]);

    place(shooter, gato.position.x, gato.position.z + .6);
    shop.interact(shooter, "grab");
    expect(shop.state.freeSpins).toContain(shooter.id);
    match.advance(660);
    const before = house.money, spot = atCounter(1);
    place(shooter, spot.x, spot.z, spot.yaw);
    shop.interact(shooter, "grab");
    expect(shop.state.freeSpins).not.toContain(shooter.id);
    expect(house.money).toBeGreaterThanOrEqual(before);
  });
});

describe("achievement feats from the shop", () => {
  let physics: NeighborhoodPhysics, match: MatchEngine;
  const feats: Array<[string, Feat]> = [];
  const shooter = person("shooter", 0), victim = person("victim", 1);
  beforeEach(async () => {
    physics = await NeighborhoodPhysics.create(); feats.length = 0;
    match = new MatchEngine(42, false, 1);
    for (const actor of [shooter, victim]) { actor.cosmetic = undefined; physics.addActor(actor.id, { x: 0, y: 0, z: 30 }); }
  });
  afterEach(() => physics.dispose());
  const place = (actor: ActorState, x: number, z: number, yaw = 0) => {
    physics.correctActor(actor.id, { x, y: 0, z }, { x: 0, y: 0, z: 0 }, 0); actor.yaw = yaw;
  };
  const featsOf = (id: string) => feats.filter(([who]) => who === id).map(([, feat]) => feat);

  it("reports taser knockouts, the double hit and the victim's fall", () => {
    const shop = new NeighborhoodShop(match, physics, 7, true, () => undefined, (id, feat) => feats.push([id, feat]));
    shop.state.tasers![shooter.id] = { uses: TASER.uses, readyAt: 0 };
    place(shooter, 0, 30, 0); place(victim, 0, 25);
    shop.taser(shooter, [shooter, victim]);
    physics.setTick(physics.tick + TASER.rechargeSeconds * 30 + (TASER.knockoutSeconds * 30));
    for (let i = 0; i < 3; i++) physics.step();
    place(victim, 0, 25);
    expect(shop.taser(shooter, [shooter, victim]).zap).toBeDefined();
    expect(featsOf(shooter.id)).toEqual([{ stat: "knockouts" }, { stat: "knockouts" }, { stat: "doubleTaser" }]);
    expect(featsOf(victim.id)).toEqual([{ stat: "knockedOut" }, { stat: "knockedOut" }]);
  });

  it("reports easter eggs and roulette spins with the accessory won", () => {
    const shop = new NeighborhoodShop(match, physics, 3, true, () => undefined, (id, feat) => feats.push([id, feat]));
    const mate = EASTER_EGGS.find(e => e.id === "mate")!;
    place(shooter, mate.position.x, mate.position.z + .6);
    shop.interact(shooter, "grab");
    expect(featsOf(shooter.id)).toContainEqual({ set: "eggs", id: "mate" });
    match.advance(660);
    const spot = atCounter(0);
    let cosmetic = false;
    for (let seed = 1; seed < 400 && !cosmetic; seed++) {
      feats.length = 0; shooter.cosmetic = undefined;
      const wheel = new NeighborhoodShop(match, physics, Math.imul(seed, 2654435761) >>> 0, true, () => undefined, (id, feat) => feats.push([id, feat]));
      match.state.houses[0].money = 100;
      place(shooter, spot.x, spot.z, spot.yaw);
      wheel.interact(shooter, "grab");
      expect(featsOf(shooter.id).filter(f => "stat" in f && f.stat === "spins")).toHaveLength(1);
      if (shooter.cosmetic) { cosmetic = true; expect(featsOf(shooter.id)).toContainEqual({ set: "cosmetics", id: shooter.cosmetic }); }
    }
    expect(cosmetic).toBe(true);
  });

  it("tells who repaired a sabotage in time", () => {
    const repaired: string[][] = [];
    const sabotage = new SabotageSystem(match, { repaired: (_id, _target, helpers) => repaired.push([...helpers]) });
    expect(sabotage.install("trash", 1, 0, true)).toBe(true);
    expect(sabotage.repair("trash", 0, "fixer")).toBe(true);
    for (let i = 0; i < 400 && !repaired.length; i++) sabotage.step(.25);
    expect(repaired).toEqual([["fixer"]]);
  });
});

describe("roulette stands", () => {
  it("puts one wheel halfway between houses 1-2 and another between 3-4, facing the store", () => {
    expect(layout.roulettes).toHaveLength(2);
    ROULETTE_PAIRS.forEach(([a, b], stand) => {
      const spot = layout.roulettes[stand], p = plotCenter(a), q = plotCenter(b);
      // Igual de lejos de las dos casas que comparten la ruleta.
      expect(Math.hypot(spot.x - p.x, spot.z - p.z)).toBeCloseTo(Math.hypot(spot.x - q.x, spot.z - q.z), 6);
      // El frente mira al súper (centro del barrio).
      expect(Math.sign(Math.cos(spot.rotation))).toBe(Math.sign(-spot.z));
      const at = atCounter(stand);
      expect(layout.station({ x: at.x, y: 0, z: at.z }, at.yaw)).toMatchObject({ id: "bet-sausage", stand });
      // De espaldas no se juega.
      expect(layout.station({ x: at.x, y: 0, z: at.z }, at.yaw + Math.PI)).toBeUndefined();
    });
    expect(layout.roulettes.map(s => [s.x, s.z])).toEqual([[0, -23], [0, 23]]);
  });
  it("keeps each stand solid clear of the street lamps beside it", () => {
    const stands = layout.solids.filter(s => s.height === 3.2 && Math.abs(s.x) < 1);
    expect(stands).toHaveLength(2);
    for (const solid of stands) for (const lamp of lampSpots)
      expect(Math.abs(lamp.x) - .15 - solid.width / 2).toBeGreaterThan(1.5);
  });
});
