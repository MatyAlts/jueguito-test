import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { Client } from "@colyseus/sdk";

const url = new URL(process.argv[2] ?? "http://localhost:5173");
const server = process.argv[3] ?? "ws://localhost:2567";
const observer = await new Client(server).create("barrio", { name: "QA", protocol: 1 });
let snapshot;
observer.onMessage("snapshot", value => { snapshot = value; });
url.searchParams.set("sala", observer.roomId);
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ["--enable-unsafe-swiftshader", "--disable-renderer-backgrounding"],
});
const errors = [];
async function until(test, message) {
  const deadline = performance.now() + 15000;
  do {
    const result = test();
    if (result) return result;
    await new Promise(resolve => setTimeout(resolve, 40));
  } while (performance.now() < deadline);
  assert.fail(message);
}
try {
  const players = [];
  for (const [width, height] of [[1366,768],[1920,1080]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto(url.href);
    await page.locator("#enter:enabled").click();
    players.push(page);
    await until(() => snapshot?.actors.length === players.length + 1, "El cliente no llegó a la sala");
  }
  const active = players[1];
  const id = snapshot.actors[2].id;
  const actor = () => snapshot.actors.find(a => a.id === id);
  await active.mouse.click(500,350);
  const propId = await until(() => snapshot.props.find(prop => prop.holder === id)?.id, "El clic no agarró el objeto");
  const held = {...snapshot.props.find(prop => prop.id === propId).position};
  await active.mouse.down({button:"right"});
  await active.waitForTimeout(350);
  await active.mouse.up({button:"right"});
  await until(() => {
    const prop = snapshot.props.find(candidate => candidate.id === propId);
    return !prop.holder && Math.hypot(prop.position.x-held.x,prop.position.y-held.y,prop.position.z-held.z)>1;
  }, "El objeto no salió revoleado");
  const before = {...actor().position};
  await active.keyboard.down("KeyD");
  await until(() => Math.hypot(actor().position.x - before.x, actor().position.z - before.z) > 0.5, "La caminata no llegó al servidor");
  await active.keyboard.up("KeyD");
  const floor = actor().position.y;
  await active.keyboard.press("Space", { delay: 120 });
  await until(() => actor().position.y > floor + 0.25, "El salto no llegó al servidor");
  await active.keyboard.down("KeyE");
  await active.mouse.move(700,360);
  await active.mouse.move(840,400,{steps:6});
  await until(() => Math.abs(actor().face.gazeX) > 0.1, "La mirada no llegó al servidor");
  await active.keyboard.up("KeyE");
  await mkdir("docs/capturas", { recursive:true });
  for (const page of players) {
    await page.bringToFront();
    await page.keyboard.down("KeyQ");
    await page.waitForTimeout(450);
    const { width,height } = page.viewportSize();
    await page.screenshot({path:"docs/capturas/M1-"+width+"x"+height+".png"});
  }
  assert.deepEqual(errors, []);
  console.log("Dos navegadores en la misma sala: caminata, salto y mirada observados por un tercer cliente.");
} finally {
  await browser.close();
  await observer.leave();
}

