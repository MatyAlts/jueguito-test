import { ACHIEVEMENTS, EMOTES, ITEMS, MATCH_COINS, SLOTS, WHEEL_SIZE, itemById, type Emote, type Feat, type SlotId, type WardrobeItem } from "../../../packages/shared/src/content/wardrobe";
import type { Award, Profile } from "../../../packages/shared/src/profile";
import "./wardrobe.css";

type Tab = SlotId | "emotes";
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...children: (Node | string)[]) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === "class") node.className = v; else node.setAttribute(k, v); }
  node.append(...children);
  return node;
};
const coinsChip = (amount: number, small = false) => el("span", { class: "coins" + (small ? " small" : ""), title: "Fichas del barrio" }, el("i"), String(amount));

/**
 * Guardarropa y logros del menú de inicio (maqueta ODD-06 aprobada). El vecino 3D del menú hace de vista
 * previa: con el guardarropa abierto se corre a la izquierda.
 */
export function createWardrobe(profile: Profile, hooks: { changed(): void; preview(emote: string): void; open(on: boolean): void }) {
  const welcome = document.getElementById("welcome")!;
  const dressing = el("div", { id: "dressing" });
  const closet = document.getElementById("closet");
  (closet ?? document.getElementById("nickname")!.previousElementSibling!).replaceWith(dressing);

  const wardrobe = el("section", { id: "wardrobe", class: "wardrobe-screen", hidden: "", "aria-label": "Guardarropa" });
  const logros = el("section", { id: "achievements", class: "wardrobe-screen", hidden: "", "aria-label": "Logros" });
  document.body.append(wardrobe, logros);
  let tab: Tab = "cabeza";
  const latest: string[] = [];

  const done = () => ACHIEVEMENTS.filter(a => profile.isDone(a.id)).length;
  function howTo(x: WardrobeItem | Emote): { tag: string; kind: string; text: string; progress?: [number, number] } {
    const u = x.unlock;
    if ("free" in u) return { tag: "De entrada", kind: "", text: "Viene con todos los vecinos." };
    if ("price" in u) return { tag: u.price + " fichas", kind: "compra", text: "Se compra con fichas." };
    if ("roulette" in u) return { tag: "Ruleta", kind: "ruleta", text: "Ganalo en la Ruleta del barrio (de noche). Queda tuyo para siempre." };
    const a = ACHIEVEMENTS.find(item => item.id === u.achievement)!;
    return { tag: "Logro", kind: "logro", text: a.name + " · " + a.text, progress: [profile.progress(a), a.goal] };
  }
  function bar(progress: [number, number]) {
    const fill = el("i"); fill.style.width = Math.min(100, 100 * progress[0] / progress[1]) + "%";
    return el("div", { class: "bar", title: progress[0] + "/" + progress[1] }, fill);
  }
  function renderHome() {
    const mine = coinsChip(profile.coins, true);
    const open = el("button", { class: "wide", type: "button" }, "Guardarropa ", mine);
    open.onclick = () => show("wardrobe");
    const ach = el("button", { class: "wide secondary", type: "button" }, "Logros ", el("b", {}, done() + "/" + ACHIEVEMENTS.length));
    ach.onclick = () => show("achievements");
    dressing.replaceChildren(open, ach, ...(latest.length ? [el("p", { class: "hint" }, "Nuevo: " + latest.slice(-3).join(" · "))] : []));
  }
  function card(x: WardrobeItem | Emote) {
    const isEmote = tab === "emotes", owned = profile.owns(x.id), h = howTo(x);
    const on = isEmote ? profile.wheel.includes(x.id) : profile.equipped[(x as WardrobeItem).slot] === x.id;
    const icon = el("div", { class: "icon" }, x.glyph);
    const node = el("article", { class: "card" + (on ? " on" : "") + (owned ? "" : " locked") }, icon, el("b", {}, x.name));
    node.style.setProperty("--c", (x as WardrobeItem).color ?? "#f2bc69");
    if (owned) node.append(el("span", { class: "tag" }, "Tuyo"));
    else {
      node.append(el("span", { class: "tag " + h.kind }, h.tag), el("span", { class: "how" }, h.text));
      if (h.progress) node.append(bar(h.progress), el("span", { class: "how" }, h.progress[0] + " de " + h.progress[1]));
    }
    let action: HTMLButtonElement | undefined;
    if (owned && isEmote) {
      action = el("button", { type: "button", class: on ? "secondary" : "" }, on ? "Sacar de la rueda" : "Poner en la rueda");
      if (!on && profile.wheel.length >= WHEEL_SIZE) { action.disabled = true; action.textContent = "Rueda llena (8)"; }
      action.onclick = () => { profile.toggleWheel(x.id); hooks.preview(x.id); render(); };
    } else if (owned) {
      action = el("button", { type: "button", class: on ? "secondary" : "" }, on ? "Sacármelo" : "Ponérmelo");
      action.onclick = () => { profile.wear(x.id); hooks.changed(); render(); };
    } else if ("price" in x.unlock) {
      const price = x.unlock.price;
      action = el("button", { type: "button" }, profile.coins >= price ? "Comprar · " + price : "Te faltan " + (price - profile.coins) + " fichas");
      action.disabled = profile.coins < price;
      action.onclick = () => { if (profile.buy(x.id)) { if (!isEmote) { profile.wear(x.id); hooks.changed(); } else hooks.preview(x.id); render(); } };
    }
    if (action) node.append(action);
    if (isEmote) icon.onclick = () => hooks.preview(x.id);
    return node;
  }
  function renderWardrobe() {
    const tabs = el("div", { class: "tabs", role: "tablist" });
    for (const s of [...SLOTS, { id: "emotes" as const, name: "Emotes" }]) {
      const list = s.id === "emotes" ? EMOTES : ITEMS.filter(i => i.slot === s.id);
      const b = el("button", { type: "button", role: "tab", "aria-selected": String(s.id === tab) }, s.name, el("small", {}, list.filter(i => profile.owns(i.id)).length + "/" + list.length));
      b.onclick = () => { tab = s.id; render(); };
      tabs.append(b);
    }
    const list = tab === "emotes" ? EMOTES : ITEMS.filter(i => i.slot === tab);
    const worn = el("ul", { class: "worn" }, ...Object.entries(profile.equipped).map(([slot, id]) =>
      el("li", {}, SLOTS.find(s => s.id === slot)!.name + ": " + itemById(id!)!.name)));
    if (!worn.children.length) worn.append(el("li", {}, "Sin accesorios"));
    const clear = el("button", { type: "button", class: "secondary" }, "Sacarme todo");
    clear.onclick = () => { profile.undress(); hooks.changed(); render(); };
    const back = el("button", { type: "button" }, "Volver al menú");
    back.onclick = () => show();
    const toAch = el("button", { type: "button", class: "secondary" }, "Logros ", el("b", {}, done() + "/" + ACHIEVEMENTS.length));
    toAch.onclick = () => show("achievements");
    wardrobe.replaceChildren(
      el("div", { class: "bar" }, el("h1", {}, "Guardarropa"), el("div", { class: "right" }, coinsChip(profile.coins), toAch, back)),
      el("div", { class: "grid2" },
        el("aside", { class: "preview" }, el("div", { class: "stage", "aria-hidden": "true" }),
          el("div", { class: "panel" }, el("p", { class: "hint" }, "Cada vecino tiene su ropa de base. Lo que elegís acá se suma encima y te lo ven todos en la partida."), worn, clear)),
        el("div", { class: "panel" }, tabs, el("div", { class: "items" }, ...list.map(card)),
          el("p", { class: "hint" }, tab === "emotes"
            ? "Elegí hasta 8 para la rueda de la tecla B (" + profile.wheel.length + "/8). Tocá el ícono para verlo en tu vecino."
            : "Una prenda por lugar. Las de la Ruleta del barrio quedan tuyas para siempre."))));
  }
  function renderAchievements() {
    const back = el("button", { type: "button" }, "Ir al guardarropa");
    back.onclick = () => show("wardrobe");
    const close = el("button", { type: "button", class: "secondary" }, "Volver al menú");
    close.onclick = () => show();
    const groups = [...new Set(ACHIEVEMENTS.map(a => a.group))].map(g => el("section", { class: "panel group" }, el("h2", {}, g),
      ...ACHIEVEMENTS.filter(a => a.group === g).map(a => {
        const p = profile.progress(a), ok = profile.isDone(a.id);
        const extra = [...ITEMS, ...EMOTES].filter(x => "achievement" in x.unlock && x.unlock.achievement === a.id).map(x => x.name);
        return el("div", { class: "ach" + (ok ? " done" : "") }, el("div", { class: "medal" }, ok ? "★" : Math.round(100 * p / a.goal) + "%"),
          el("div", {}, el("strong", {}, a.name), el("small", {}, a.text), ...(ok ? [] : [bar([p, a.goal])])),
          el("div", { class: "prize" }, "+" + a.reward + " fichas", ...(extra.length ? [el("span", {}, extra.join(" · "))] : [])));
      })));
    logros.replaceChildren(el("div", { class: "bar" }, el("h1", {}, "Logros del barrio"), el("div", { class: "right" }, coinsChip(profile.coins), back, close)),
      el("div", { class: "achievements" }, el("div", { class: "panel summary" }, el("span", { class: "big" }, done() + " de " + ACHIEVEMENTS.length + " logros"),
        el("span", {}, "Cada logro da fichas y muchos desbloquean una prenda o un emote. Se cuentan durante la partida y quedan guardados en este navegador.")),
      el("div", { class: "groups" }, ...groups)));
  }
  function render() { renderHome(); if (!wardrobe.hidden) renderWardrobe(); if (!logros.hidden) renderAchievements(); }
  function show(screen?: "wardrobe" | "achievements") {
    wardrobe.hidden = screen !== "wardrobe"; logros.hidden = screen !== "achievements";
    welcome.hidden = !!screen;
    hooks.open(screen === "wardrobe");
    render();
  }
  render();
  return {
    render,
    /** Prendas y emotes nuevos desde que abriste el menú (se muestran como «Nuevo: …»). */
    unlocked(names: string[]) { latest.push(...names); render(); },
    get open() { return !wardrobe.hidden || !logros.hidden; },
    /** Marco de la vista previa en pantalla (solo con el guardarropa abierto). */
    stage() { return wardrobe.hidden ? undefined : wardrobe.querySelector(".stage")?.getBoundingClientRect(); },
    close() { if (!wardrobe.hidden || !logros.hidden) show(); },
  };
}

/** Avisos de logro en la partida y el resumen de fichas al llegar la tasación. */
export function createAchievementToasts() {
  const toast = el("div", { id: "achievement-toast", class: "achievement-toast", role: "status", hidden: "" });
  const payout = el("aside", { id: "coin-payout", class: "coin-payout", hidden: "" });
  document.body.append(toast, payout);
  const queue: Award[] = [];
  let showing = false, lines: [string, number][] = [];
  function next() {
    const award = queue.shift();
    if (!award) { showing = false; toast.hidden = true; return; }
    showing = true;
    const extra = award.unlocked.length ? " · Nuevo en el guardarropa: " + award.unlocked.join(", ") : "";
    toast.replaceChildren(el("div", { class: "medal" }, "★"), el("div", {}, el("small", {}, "¡Logro desbloqueado!"),
      el("strong", {}, award.achievement.name), el("p", {}, "+" + award.achievement.reward + " fichas" + extra)));
    toast.hidden = false;
    setTimeout(next, 4200);
  }
  return {
    /** Lo que devolvió el perfil al sumar un hecho del servidor. */
    show(feat: Feat, awards: Award[], balance: number) {
      if ("place" in feat) {
        lines.unshift([feat.place + ".º puesto en la tasación", MATCH_COINS.place[feat.place - 1] ?? 0], ["Por jugar", MATCH_COINS.base]);
      }
      for (const award of awards) lines.push(["Logro · " + award.achievement.name, award.achievement.reward]);
      queue.push(...awards);
      if (!showing) next();
      if ("place" in feat) {
        const total = lines.reduce((sum, [, coins]) => sum + coins, 0);
        payout.replaceChildren(el("h2", {}, "Fichas de la partida"), el("table", {}, ...lines.map(([label, coins]) => el("tr", {}, el("td", {}, label), el("td", {}, "+" + coins))),
          el("tr", { class: "total" }, el("td", {}, "Total"), el("td", {}, "+" + total))), el("p", { class: "hint" }, "Tenés " + balance + " fichas para el guardarropa."));
        payout.hidden = false;
        lines = [];
      }
    },
    /** Empieza otra ronda o se cerró la sala. */
    reset() { payout.hidden = true; },
  };
}

