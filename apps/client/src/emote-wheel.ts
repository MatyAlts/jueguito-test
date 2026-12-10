import { emoteById } from "../../../packages/shared/src/content/wardrobe";

/**
 * Rueda de emotes de la tecla B (maqueta ODD-06 aprobada): 8 porciones alrededor de un centro que
 * muestra el elegido. La dibuja el HUD; Controls le dice qué porción apunta el mouse.
 */
export function createEmoteWheel(key: () => string) {
  const root = document.createElement("div");
  root.id = "emote-wheel"; root.hidden = true; root.setAttribute("aria-label", "Rueda de emotes");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "-220 -220 440 440");
  const center = document.createElement("div"); center.className = "center";
  const hint = document.createElement("div"); hint.className = "hint";
  root.append(svg, center, hint);
  document.body.append(root);
  let list: readonly string[] = [];
  function paint(chosen: number) {
    const n = list.length, r1 = 82, r2 = 210;
    const p = (r: number, a: number) => (r * Math.cos(a)).toFixed(1) + " " + (r * Math.sin(a)).toFixed(1);
    svg.innerHTML = list.map((id, i) => {
      const e = emoteById(id)!, a0 = (i - .5) / n * 2 * Math.PI - Math.PI / 2, a1 = (i + .5) / n * 2 * Math.PI - Math.PI / 2, mid = (a0 + a1) / 2, on = i === chosen;
      return `<path d="M${p(r1, a0)} L${p(r2, a0)} A${r2} ${r2} 0 0 1 ${p(r2, a1)} L${p(r1, a1)} A${r1} ${r1} 0 0 0 ${p(r1, a0)}Z" class="${on ? "on" : ""}"/>`
        + `<text x="${(146 * Math.cos(mid)).toFixed(1)}" y="${(146 * Math.sin(mid) - 4).toFixed(1)}" class="glyph">${e.glyph}</text>`
        + `<text x="${(146 * Math.cos(mid)).toFixed(1)}" y="${(146 * Math.sin(mid) + 24).toFixed(1)}" class="${on ? "label on" : "label"}">${e.name}</text>`;
    }).join("");
    const name = chosen >= 0 ? emoteById(list[chosen])!.name : "Elegí uno";
    center.replaceChildren(Object.assign(document.createElement("b"), { textContent: name }), "Soltá " + key() + (chosen >= 0 ? " para hacerlo" : " para cancelar"));
    hint.textContent = "Mantené " + key() + ", mové el mouse y soltá";
  }
  return {
    /** Abre la rueda con los emotes elegidos en el guardarropa. */
    open(emotes: readonly string[]) { list = emotes; root.hidden = false; paint(-1); },
    choose(index: number) { if (!root.hidden) paint(index); },
    hide() { root.hidden = true; },
    get size() { return list.length; },
    emote(index: number) { return list[index]; },
  };
}
