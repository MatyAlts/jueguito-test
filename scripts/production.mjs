import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { spawn } from "node:child_process";

const root = resolve("apps/client/dist");
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".wasm": "application/wasm", ".json": "application/json" };
const files = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const file = resolve(root, "." + (path === "/" ? "/index.html" : path));
    if (!file.startsWith(root + sep)) throw new Error();
    const content = await readFile(file);
    res.writeHead(200, { "content-type": mime[extname(file)] ?? "application/octet-stream" });
    res.end(content);
  } catch {
    res.writeHead(404).end();
  }
});
const room = spawn(process.execPath, ["--import", "tsx", "apps/server/src/index.ts"], { stdio: "inherit" });
room.once("exit", code => { files.close(); process.exitCode = code ?? 1; });
files.on("error", () => room.kill());
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => room.kill());
files.listen(Number(process.env.STATIC_PORT ?? 5173), "0.0.0.0");

