import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const [milestone, address = "http://localhost:5173"] = process.argv.slice(2);
if (!/^M[0-7]$/.test(milestone ?? "")) throw Error("Uso: node scripts/capture.mjs M0 http://localhost:5173");
const directory = new URL("../docs/capturas/", import.meta.url);
await mkdir(directory, { recursive: true });
const { fileURLToPath } = await import("node:url");
const browser = await chromium.launch({
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [[1366, 768], [1920, 1080]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    try {
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(address, { waitUntil: "networkidle" });
      await page.locator("canvas:visible").first().waitFor({ state: "visible" });
      await page.locator("#enter:enabled").waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      if (errors.length) throw Error(errors.join("\n"));
      const output = fileURLToPath(new URL(`${milestone}-${width}x${height}.png`, directory));
      await page.screenshot({ path: output });
      console.log(output);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

