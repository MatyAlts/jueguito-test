import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS, DEFAULT_WHEEL, EMOTES, ITEMS, SLOTS, WHEEL_SIZE, cleanEquipment } from "../../packages/shared/src/content/wardrobe";
import { COSMETICS } from "../../packages/shared/src/content/roulette";
import { EASTER_EGGS } from "../../packages/shared/src/content/easter-eggs";
import { LEGACY_MATCHES_KEY, PROFILE_KEY, Profile } from "../../packages/shared/src/profile";
import { hasParts } from "../../apps/client/src/wardrobe-parts";

const memory = (seed: Record<string, string> = {}) => {
  const data = new Map(Object.entries(seed));
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), data };
};

describe("wardrobe catalog (maqueta ODD-06 aprobada)", () => {
  it("has a broad, consistent catalog", () => {
    expect(ITEMS.length).toBeGreaterThanOrEqual(45);
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(25);
    expect(EMOTES.length).toBe(10);
    const ids = [...ITEMS, ...EMOTES].map(x => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const slot of SLOTS) expect(ITEMS.filter(i => i.slot === slot.id).length, slot.id).toBeGreaterThanOrEqual(5);
    for (const x of [...ITEMS, ...EMOTES]) {
      if ("achievement" in x.unlock) expect(ACHIEVEMENTS.some(a => a.id === (x.unlock as { achievement: string }).achievement), x.id).toBe(true);
      if ("roulette" in x.unlock) expect(COSMETICS.some(c => c.id === (x.unlock as { roulette: string }).roulette), x.id).toBe(true);
    }
    // Cada accesorio de la ruleta tiene su prenda permanente.
    for (const c of COSMETICS) expect(ITEMS.some(i => "roulette" in i.unlock && i.unlock.roulette === c.id), c.id).toBe(true);
    for (const a of ACHIEVEMENTS) expect(Boolean(a.stat) !== Boolean(a.set), a.id).toBe(true);
    expect(ACHIEVEMENTS.find(a => a.id === "cebador")!.needs).toBe("mate");
    expect(EASTER_EGGS.some(e => e.id === "mate")).toBe(true);
    expect(DEFAULT_WHEEL.length).toBeLessThanOrEqual(WHEEL_SIZE);
  });

  it("draws every item of the catalog on the 3D neighbor", () => {
    expect(ITEMS.filter(item => !hasParts(item.id)).map(item => item.id)).toEqual([]);
  });

  it("only lets real items in their own slot through to the server", () => {
    expect(cleanEquipment({ cabeza: "pompon", cara: "pompon", mano: "nada", pies: "rojas", extra: "x" })).toEqual({ cabeza: "pompon", pies: "rojas" });
    expect(cleanEquipment("cualquiera")).toEqual({});
  });
});

describe("player profile", () => {
  it("starts with the free items and emotes, and keeps matches from the old menu", () => {
    const store = memory({ [LEGACY_MATCHES_KEY]: "3" });
    const profile = new Profile(store);
    expect(profile.owns("llave")).toBe(true);
    expect(profile.owns("saludar")).toBe(true);
    expect(profile.owns("pompon")).toBe(false);
    // Tres partidas del menú viejo: Debut y Vecino fiel, con sus prendas y fichas.
    expect(profile.isDone("debut") && profile.isDone("fiel")).toBe(true);
    expect(profile.owns("vincha") && profile.owns("lectura") && profile.owns("pijama") && profile.owns("cumbia")).toBe(true);
    expect(profile.coins).toBe(25);
    expect(JSON.parse(store.data.get(PROFILE_KEY)!).done).toContain("fiel");
  });

  it("pays coins per match by place and unlocks the winner's rewards", () => {
    const profile = new Profile(memory());
    const first = profile.apply({ place: 1, of: 4 });
    expect(first.awards.map(a => a.achievement.id).sort()).toEqual(["arquitecto", "debut"]);
    // 10 por jugar + 25 por primero + 10 (debut) + 30 (arquitecto).
    expect(first.coins).toBe(75);
    expect(profile.owns("trofeo") && profile.owns("medalla") && profile.owns("ganador")).toBe(true);
    const last = profile.apply({ place: 4, of: 4 });
    expect(last.coins).toBe(15);
  });

  it("counts deeds across matches, collections without repeats, and the mate egg", () => {
    const profile = new Profile(memory());
    for (let i = 0; i < 49; i++) profile.apply({ stat: "deliveries" });
    expect(profile.isDone("albanil")).toBe(false);
    expect(profile.apply({ stat: "deliveries" }).awards[0].unlocked).toEqual(["Chaleco reflectivo"]);
    profile.apply({ set: "eggs", id: "ovni" });
    profile.apply({ set: "eggs", id: "ovni" });
    expect(profile.progress(ACHIEVEMENTS.find(a => a.id === "explorador")!)).toBe(1);
    expect(profile.isDone("cebador")).toBe(false);
    expect(profile.apply({ set: "eggs", id: "mate" }).awards.map(a => a.achievement.id)).toEqual(["cebador"]);
    expect(profile.owns("mate") && profile.owns("brindis")).toBe(true);
  });

  it("keeps roulette accessories for good and buys with coins", () => {
    const profile = new Profile(memory());
    expect(profile.owns("galera")).toBe(false);
    profile.apply({ set: "cosmetics", id: "galera" });
    expect(profile.owns("galera")).toBe(true);
    expect(profile.buy("boina")).toBe(false);
    profile.apply({ place: 1, of: 4 });
    expect(profile.buy("boina")).toBe(true);
    expect(profile.buy("boina")).toBe(false);
    expect(profile.wear("boina")).toBe(true);
    expect(profile.equipped).toEqual({ cabeza: "boina" });
    expect(profile.wear("galera")).toBe(true);
    expect(profile.equipped).toEqual({ cabeza: "galera" });
    expect(profile.wear("patines")).toBe(false);
  });

  it("limits the emote wheel to 8 owned emotes and survives broken storage", () => {
    const profile = new Profile(memory());
    expect(profile.toggleWheel("siesta")).toBe(false);
    expect(profile.toggleWheel("saludar")).toBe(true);
    expect(profile.wheel).not.toContain("saludar");
    const broken = new Profile(memory({ [PROFILE_KEY]: "{no es json" }));
    expect(broken.coins).toBe(0);
    const tampered = new Profile(memory({ [PROFILE_KEY]: JSON.stringify({ coins: -5, equipped: { cabeza: "trofeo" }, wheel: ["x"], done: ["inventado"] }) }));
    expect(tampered.coins).toBe(0);
    expect(tampered.equipped).toEqual({});
    expect(tampered.wheel).toEqual(DEFAULT_WHEEL);
  });
});
