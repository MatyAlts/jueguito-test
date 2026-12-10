import { ACHIEVEMENTS, DEFAULT_WHEEL, EMOTES, ITEMS, MATCH_COINS, SLOTS, WHEEL_SIZE, cleanEquipment, emoteById, itemById,
  type Achievement, type Equipment, type Feat, type SetStat, type SlotId, type Stat } from "./content/wardrobe.js";

/**
 * Perfil del vecino en este navegador (no hay cuentas): fichas, compras, lo que tiene puesto, la rueda de
 * emotes y el avance de cada logro. El servidor avisa los hechos (Feat); acá se acumulan entre partidas.
 */
export interface ProfileData {
  version: 1;
  coins: number;
  purchased: string[];
  equipped: Equipment;
  wheel: string[];
  stats: Partial<Record<Stat, number>>;
  sets: Partial<Record<SetStat, string[]>>;
  done: string[];
}
export interface KeyValueStore { getItem(key: string): string | null; setItem(key: string, value: string): void }
export interface Award { achievement: Achievement; unlocked: string[] }
export interface FeatResult { awards: Award[]; coins: number }

export const PROFILE_KEY = "vecinos-perfil";
/** Clave vieja del menú: partidas jugadas para los cuatro conjuntos de antes. */
export const LEGACY_MATCHES_KEY = "vecinos-partidas";

const empty = (): ProfileData => ({ version: 1, coins: 0, purchased: [], equipped: {}, wheel: [...DEFAULT_WHEEL], stats: {}, sets: {}, done: [] });

export class Profile {
  private data: ProfileData;
  constructor(private readonly store?: KeyValueStore) {
    this.data = empty();
    let legacy = 0;
    try {
      const raw = store?.getItem(PROFILE_KEY);
      if (raw) this.data = Profile.sanitize(JSON.parse(raw));
      else legacy = Math.max(0, Math.floor(Number(store?.getItem(LEGACY_MATCHES_KEY)) || 0));
    } catch { this.data = empty(); }
    // Quien ya jugaba con el menú viejo conserva sus partidas: le cuentan para los logros de trayectoria.
    if (legacy > 0) { this.data.stats.matches = legacy; this.settle(); }
    this.save();
  }

  static sanitize(raw: unknown): ProfileData {
    const base = empty();
    if (!raw || typeof raw !== "object") return base;
    const r = raw as Partial<ProfileData>;
    const strings = (list: unknown, ok: (id: string) => boolean) => Array.isArray(list) ? [...new Set(list.filter((x): x is string => typeof x === "string" && ok(x)))] : [];
    base.coins = Number.isFinite(r.coins) ? Math.max(0, Math.floor(r.coins!)) : 0;
    base.purchased = strings(r.purchased, id => !!itemById(id) || !!emoteById(id));
    base.equipped = cleanEquipment(r.equipped);
    const wheel = strings(r.wheel, id => !!emoteById(id)).slice(0, WHEEL_SIZE);
    base.wheel = wheel.length ? wheel : [...DEFAULT_WHEEL];
    for (const [k, v] of Object.entries(r.stats ?? {})) if (Number.isFinite(v) && v > 0) base.stats[k as Stat] = Math.floor(v);
    for (const k of ["eggs", "cosmetics"] as const) base.sets[k] = strings(r.sets?.[k], () => true);
    base.done = strings(r.done, id => ACHIEVEMENTS.some(a => a.id === id));
    return base;
  }

  get coins() { return this.data.coins; }
  get equipped(): Equipment { return { ...this.data.equipped }; }
  get wheel(): readonly string[] { return [...this.data.wheel]; }
  isDone(id: string) { return this.data.done.includes(id); }
  progress(a: Achievement) {
    const value = a.set ? (a.needs ? Number(this.collection(a.set).includes(a.needs)) : this.collection(a.set).length) : this.data.stats[a.stat!] ?? 0;
    return Math.min(a.goal, value);
  }
  collection(set: SetStat) { return this.data.sets[set] ?? []; }

  /** ¿Es tuyo? De entrada, comprado, por logro cumplido o ganado en la ruleta. */
  owns(id: string): boolean {
    const unlock = (itemById(id) ?? emoteById(id))?.unlock;
    if (!unlock) return false;
    if ("free" in unlock) return true;
    if ("price" in unlock) return this.data.purchased.includes(id);
    if ("achievement" in unlock) return this.isDone(unlock.achievement);
    return this.collection("cosmetics").includes(unlock.roulette);
  }

  buy(id: string): boolean {
    const unlock = (itemById(id) ?? emoteById(id))?.unlock;
    if (!unlock || !("price" in unlock) || this.owns(id) || this.data.coins < unlock.price) return false;
    this.data.coins -= unlock.price; this.data.purchased.push(id); this.save(); return true;
  }

  /** Ponerse o sacarse una prenda (una por lugar). */
  wear(id: string): boolean {
    const item = itemById(id);
    if (!item || !this.owns(id)) return false;
    if (this.data.equipped[item.slot] === id) delete this.data.equipped[item.slot];
    else this.data.equipped[item.slot] = id;
    this.save(); return true;
  }
  undress(slot?: SlotId) {
    if (slot) delete this.data.equipped[slot]; else this.data.equipped = {};
    this.save();
  }

  /** Pone o saca un emote de la rueda de la tecla B (hasta 8). */
  toggleWheel(id: string): boolean {
    if (!emoteById(id) || !this.owns(id)) return false;
    const i = this.data.wheel.indexOf(id);
    if (i >= 0) this.data.wheel.splice(i, 1);
    else if (this.data.wheel.length < WHEEL_SIZE) this.data.wheel.push(id);
    else return false;
    this.save(); return true;
  }

  /** Suma lo que avisó el servidor y devuelve los logros nuevos y las fichas ganadas. */
  apply(feat: Feat): FeatResult {
    let coins = 0;
    const bump = (stat: Stat) => { this.data.stats[stat] = (this.data.stats[stat] ?? 0) + 1; };
    if ("place" in feat) {
      const place = Math.max(1, Math.min(feat.of, Math.floor(feat.place)));
      bump("matches");
      if (place === 1) bump("wins");
      if (place === feat.of && feat.of > 1) bump("lastPlaces");
      coins += MATCH_COINS.base + (MATCH_COINS.place[place - 1] ?? 0);
    } else if ("set" in feat) {
      const list = this.data.sets[feat.set] ??= [];
      if (!list.includes(feat.id)) list.push(feat.id);
    } else bump(feat.stat);
    this.data.coins += coins;
    const result = this.settle();
    return { awards: result.awards, coins: coins + result.coins };
  }

  private settle(): FeatResult {
    const awards: Award[] = [];
    let coins = 0;
    for (const a of ACHIEVEMENTS) {
      if (this.isDone(a.id) || this.progress(a) < a.goal) continue;
      this.data.done.push(a.id);
      this.data.coins += a.reward; coins += a.reward;
      awards.push({ achievement: a, unlocked: [...ITEMS, ...EMOTES].filter(x => "achievement" in x.unlock && x.unlock.achievement === a.id).map(x => x.name) });
    }
    this.save();
    return { awards, coins };
  }

  private save() {
    try { this.store?.setItem(PROFILE_KEY, JSON.stringify(this.data)); } catch { /* Navegación privada: el perfil dura la sesión. */ }
  }
}

export const slotName = (slot: SlotId) => SLOTS.find(s => s.id === slot)!.name;
