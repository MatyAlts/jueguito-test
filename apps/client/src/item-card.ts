import { itemInfo } from "../../../packages/shared/src/content/item-info";

function text<K extends keyof HTMLElementTagNameMap>(tag: K, content: string, className = "") {
  const node = document.createElement(tag);
  node.textContent = content; node.className = className;
  return node;
}

/** Ficha del producto apuntado: precio, para qué sirve y qué tener en cuenta. */
export function createItemCard() {
  const root = document.getElementById("item-card")!;
  let last = "";
  return (sku: string | undefined, price: number | undefined, action: string) => {
    const info = sku ? itemInfo(sku) : undefined;
    root.hidden = !info;
    if (!info) return;
    const cost = price ?? info.price;
    const key = sku + "|" + cost + "|" + action;
    if (key === last) return;
    last = key;
    const top = text("div", "", "top"), heading = document.createElement("div"), tag = text("span", "$" + cost, "price");
    heading.append(text("h2", info.name), text("span", info.kindLabel, "tag " + info.kind));
    if (cost < info.price) tag.prepend(text("s", "$" + info.price));
    top.append(heading, tag);
    const section = (title: string, body: string) => {
      const p = document.createElement("p"); p.append(text("b", title), body); return p;
    };
    const rows: HTMLElement[] = [top, section(info.kind === "bet" ? "Cómo funciona" : "Para qué sirve", info.use)];
    if (info.noteTitle && info.note) rows.push(section(info.noteTitle,
      info.note + (cost < info.price ? " Con descuento porque tu pareja va última." : "")));
    if (action) {
      const act = text("p", "", "act"); act.append(text("kbd", "Clic"), " " + action); rows.push(act);
    }
    root.replaceChildren(...rows);
  };
}
