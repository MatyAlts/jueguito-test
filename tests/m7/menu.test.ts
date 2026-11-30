import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {expect,it} from "vitest";
import {launchBrowser} from "../helpers/runtime";

it("enables the production lobby entrance in under five seconds on a fresh page",async()=>{
  const directory=path.resolve("apps/client/dist");
  const server=createServer(async(req,res)=>{
    try{
      const url=new URL(req.url??"/","http://localhost");
      const filename=path.resolve(directory,"."+(url.pathname==="/"?"/index.html":url.pathname));
      if(!filename.startsWith(directory+path.sep))throw Error();
      const type:Record<string,string>={".js":"text/javascript",".css":"text/css",".html":"text/html",".wasm":"application/wasm"};
      const contents=await readFile(filename);
      res.writeHead(200,{"content-type":type[path.extname(filename)]??"application/octet-stream"}).end(contents);
    }catch{res.writeHead(404).end();}
  });
  await new Promise<void>(ok=>server.listen(0,"127.0.0.1",ok));
  const addr=server.address();if(!addr || typeof addr==="string")throw Error("Sin puerto");
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    await page.goto("http://127.0.0.1:"+addr.port,{waitUntil:"commit"});
    await page.locator("#enter:enabled").waitFor();
    const ms=await page.evaluate(()=>performance.now());
    expect(ms).toBeLessThan(5000);
    console.log("Menú de producción listo en "+Math.round(ms)+" ms");
  }finally{await browser.close();await new Promise<void>(ok=>server.close(()=>ok()));}
});
