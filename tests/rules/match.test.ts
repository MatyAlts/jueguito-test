import { describe, expect, it } from "vitest";
import { MatchEngine, BASE_COMPLETE } from "../../packages/shared/src/match";
import { building as b, additions, furnishings, rooms, nextBaseStage } from "../../packages/shared/src/content/building";

function builtMatch(short = false) {
  const engine = new MatchEngine(314159, short, 1);
  for (let i = 0; i < BASE_COMPLETE; i++) expect(engine.contribute(0)).toBe(true);
  return engine;
}

describe("appraisal, clock and inauguration", () => {
  it.each([false, true])("cannot win with eighteen seconds of walking or before the minimum (short=%s)", short => {
    const match = builtMatch(short);
    const scale = match.state.duration / b.standardSeconds;
    match.advance(18);
    expect(match.ring(0)).toBe(false);
    match.advance(540 * scale - 18 - 0.01);
    expect(match.ring(0)).toBe(false);
    match.advance(0.01);
    expect(match.ring(1)).toBe(false);
    expect(match.ring(0)).toBe(true);
    match.advance(60 * scale - 0.01);
    expect(match.state.winner).toBeNull();
    expect(match.state.phase).not.toBe("appraisal");
    match.advance(0.01);
    expect(match.state.winner).toBeNull();
    match.advance(30 * scale);
    expect(match.state.phase).toBe("appraisal");
    expect(match.state.winner).toBe(0);
    expect(match.state.elapsed).toBeCloseTo(630 * scale);
  });

  it.each(["power", "water", "door", "guests"] as const)("checks %s on the last tick before awarding victory", item => {
    const match = builtMatch();
    const house = match.state.houses[0];
    match.advance(540);
    expect(match.ring(0)).toBe(true);
    match.advance(89.99);
    expect(house.guests).toBe(1);
    if (item === "guests") house.guests = 0;
    else house[item] = false;
    match.advance(0.02);
    expect(match.state.party).toBeNull();
    expect(match.state.winner).toBeNull();
    expect(house.appraisal.inauguration).toBe(0);
    match.advance(960);
    expect(match.state.elapsed).toBe(960);
    expect(match.state.phase).toBe("appraisal");
    expect(house.appraisal.inauguration).toBe(0);
  });

  it("can recover from a failed party and cannot ring twice at once", () => {
    const match = builtMatch();
    match.advance(540);
    expect(match.ring(0)).toBe(true);
    expect(match.ring(0)).toBe(false);
    match.state.houses[0].power = false;
    match.advance(90);
    match.state.houses[0].power = true;
    expect(match.ring(0)).toBe(true);
    match.advance(9000);
    expect(match.state.winner).toBe(0);
    expect(match.state.elapsed).toBe(720);
    expect(match.state.houses[0].appraisal.inauguration).toBe(b.partyBonus);
    const frozen = structuredClone(match.state);
    expect(match.contribute(0)).toBe(false);
    expect(match.ring(0)).toBe(false);
    match.advance(90);
    expect(match.state).toEqual(frozen);
  });

  it("runs all phases at the exact boundaries and ignores invalid delta", () => {
    const m = new MatchEngine(4, false, 3);
    for (const bad of [0, -2, Infinity, NaN]) m.advance(bad);
    expect(m.state.elapsed).toBe(0);
    m.advance(299); expect(m.state.phase).toBe("morning");
    m.advance(1); expect(m.state.phase).toBe("afternoon");
    m.advance(360); expect(m.state.phase).toBe("night");
    m.advance(300); expect(m.state.phase).toBe("appraisal");
  });

  it("breaks ties reproducibly without favoring a fixed plot", () => {
    function winner(seed: number) {
      const m = new MatchEngine(seed, false, 1);
      m.advance(960);
      return m.state.winner;
    }
    const winners = Array.from({ length: 200 }, (_, i) => winner(i));
    for (let team = 0; team < 4; team++) {
      const count = winners.filter(w => w === team).length;
      expect(count).toBeGreaterThanOrEqual(30);
      expect(count).toBeLessThanOrEqual(70);
    }
    expect(winners[17]).toBe(winner(17));
  });
});

describe("building and shared economy", () => {
  it("installs utilities and door in order and pays each successful delivery", () => {
    const m = new MatchEngine(8, false, 1);
    const h = m.state.houses[1];
    const materials = new Set<string>();
    for (let n = 0; n < BASE_COMPLETE; n++) {
      const stage = nextBaseStage(n)!;
      materials.add(stage.material);
      expect(m.contribute(1)).toBe(true);
      if (stage.id === "power") expect(h.power).toBe(true);
      if (stage.id === "water") expect(h.water).toBe(true);
      expect(h.door).toBe(n === BASE_COMPLETE - 1);
    }
    expect(materials.size).toBe(6);
    expect(h.money).toBe(b.initialMoney + BASE_COMPLETE * b.deliveryPay);
    expect(nextBaseStage(h.built)).toBeUndefined();
  });

  it("accepts a room order, style, matched decorations and expansions and sums the itemized invoice", () => {
    const m = builtMatch();
    const h = m.state.houses[0];
    expect(m.contribute(0, { room: "quincho", style: 2 })).toBe(true);
    expect(m.contribute(0, { room: "baño" })).toBe(true);
    expect(h.rooms).toEqual(["quincho", "baño"]);
    expect(m.contribute(0, { furnishing: "mesa" })).toBe(true);
    expect(m.contribute(0, { furnishing: "sillón" })).toBe(true);
    expect(m.contribute(0, { addition: "terraza" })).toBe(true);
    expect(h.appraisal.style).toBe(b.combinationValue);
    h.damage = 2; h.fines = 11; h.secrets = 2;
    m.advance(960);
    expect(h.score).toBe(BASE_COMPLETE * b.installationValue + 2 * b.roomValue + b.combinationValue
      + furnishings[0].value + furnishings[1].value + additions[3].value - 2 * b.damagePenalty - 11 + 2 * b.secretValue);
    expect(h.score).toBe(Object.values(h.appraisal).reduce((sum, value) => sum + value, 0));
    expect(m.state.winner).toBe(0);
  });

  it("refuses duplicates and unaffordable work without charging or advancing", () => {
    const m = builtMatch();
    const h = m.state.houses[0];
    m.contribute(0, { room: rooms[0] });
    h.money = 0;
    const original = structuredClone(h);
    expect(m.contribute(0, { furnishing: "mesa" })).toBe(false);
    expect(m.contribute(0, { room: rooms[0] })).toBe(false);
    expect(m.contribute(0, { style: 7 })).toBe(false);
    expect(h).toEqual(original);
  });
});
