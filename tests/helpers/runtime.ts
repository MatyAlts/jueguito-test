import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "@playwright/test";

export async function freePort(): Promise<number> {
  const socket = createServer();
  return new Promise((resolve, reject) => {
    socket.once("error",reject);
    socket.listen(0,"127.0.0.1",() => {
      const address = socket.address();
      if (!address || typeof address === "string") throw Error("Missing TCP port");
      socket.close(() => resolve(address.port));
    });
  });
}

export async function startGame(speed = 1) {
  const backend = await freePort(), frontend = await freePort();
  const origin = "http://127.0.0.1:"+frontend, api = "http://127.0.0.1:"+backend;
  const children: ChildProcess[] = [];
  const logs: string[] = [];
  const cache = mkdtempSync(path.join(tmpdir(),"vecinos-vite-"));
  const clientRoot = path.resolve("apps/client");
  const requireClient = createRequire(path.join(clientRoot,"package.json"));
  const vite = path.join(path.dirname(requireClient.resolve("vite/package.json")),"bin","vite.js");
  const start = (args:string[], cwd:string) => {
    const processHandle = spawn(process.execPath,args,{
      cwd, windowsHide:true,
      env:{...process.env,VECINOS_GALLERY_DIR:path.join(cache,"gallery"),VECINOS_TEST_CACHE:path.join(cache,"vite"),NODE_ENV:"test",VECINOS_TEST_SPEED:String(speed),VITE_SERVER_PORT:String(backend),PORT:String(backend)},
      stdio:["ignore","pipe","pipe"],
    });
    children.push(processHandle);
    for (const pipe of [processHandle.stdout,processHandle.stderr]) pipe.on("data",data => {
      logs.push(String(data)); if(logs.length>40) logs.shift();
    });
    processHandle.on("error",error => logs.push(error.message));
  };
  const stop = () => {
    for (const child of children) child.kill();
    const clean = () => rmSync(cache,{recursive:true,force:true,maxRetries:5,retryDelay:100});
    const frontendProcess=children.at(-1);
    if(frontendProcess && frontendProcess.exitCode===null && frontendProcess.signalCode===null) frontendProcess.once("exit",clean);
    else clean();
  };
  try {
    start(["--import","tsx","apps/server/src/index.ts"],process.cwd());
    start([vite,"--host","127.0.0.1","--port",String(frontend),"--strictPort","--bypass-lock"],clientRoot);
    await Promise.all([origin,api+"/health"].map(async url => {
      for(let i=0;i<160;i++) {
        try { if ((await fetch(url)).ok) return; } catch { /* server is starting */ }
        if (children.some(child=>child.exitCode!==null)) break;
        await delay(100);
      }
      throw Error("Service did not start: "+url+" "+logs.join(""));
    }));
    return {origin, api, ws:api.replace("http:","ws:"), logs, stop};
  } catch(error) { stop(); throw error; }
}

export function launchBrowser(extraArgs:string[] = []) {
  const executablePath = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,chromium.executablePath(),
    process.env["ProgramFiles(x86)"] && path.join(process.env["ProgramFiles(x86)"]!,"Microsoft","Edge","Application","msedge.exe"),
    process.env.ProgramFiles && path.join(process.env.ProgramFiles,"Google","Chrome","Application","chrome.exe"),
  ].find((file):file is string=>Boolean(file && existsSync(file)));
  return chromium.launch({executablePath,args:["--enable-unsafe-swiftshader","--disable-renderer-backgrounding", ...extraArgs]});
}





