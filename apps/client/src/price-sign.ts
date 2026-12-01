import * as T from "three";

const width = 256, height = 112;

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const rows: string[] = [""];
  for (const word of text.split(" ")) {
    const row = rows[rows.length - 1], next = row ? row + " " + word : word;
    if (row && ctx.measureText(next).width > max && rows.length < 2) rows.push(word);
    else rows[rows.length - 1] = next;
  }
  return rows;
}

/** Cartel de góndola con nombre y precio; se redibuja solo cuando cambia. */
export function priceSign(w: number, h: number) {
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 4;
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture }));
  let last = "";
  function draw(name: string, price: string, focused = false) {
    const key = name + "|" + price + "|" + focused;
    if (key === last) return;
    last = key;
    ctx.fillStyle = focused ? "#ffd15a" : "#fff3cb"; ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#204640"; ctx.lineWidth = 8; ctx.strokeRect(4, 4, width - 8, height - 8);
    ctx.fillStyle = "#193b34"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "bold 25px system-ui";
    const rows = wrap(ctx, name, width - 24);
    rows.forEach((row, i) => ctx.fillText(row, width / 2, (rows.length > 1 ? 22 : 32) + i * 27, width - 22));
    ctx.font = "900 40px Georgia";
    ctx.fillText(price, width / 2, rows.length > 1 ? 82 : 77, width - 22);
    texture.needsUpdate = true;
  }
  return { mesh, draw };
}
