import {expect,it} from "vitest";
import {startGame,launchBrowser} from "../helpers/runtime";

interface Net {selfId:string;players:Record<string,{x:number;y:number;z:number}>}
it("lets a browser player climb the pallet route from the street",async()=>{
  const runtime=await startGame(),browser=await launchBrowser();
  try{
    const page=await browser.newPage({viewport:{width:960,height:640}});
    await page.goto(runtime.origin+"?debug=red");
    await page.locator("#enter:enabled").click();
    const position=()=>page.evaluate(()=>{
      const n=(window as unknown as {vecinosNetwork?:Net}).vecinosNetwork;
      return n?.players[n.selfId]??{x:0,y:0,z:0};
    });
    await expect.poll(async()=>(await position()).z,{timeout:10000}).toBeGreaterThan(7);
    async function walk(key:string,axis:"x"|"z",target:number,positive:boolean) {
      await page.keyboard.down(key);
      try {
        await page.waitForFunction(({axis,target,positive})=>{
          const n=(window as unknown as {vecinosNetwork:Net}).vecinosNetwork;
          const v=n.players[n.selfId][axis];
          return positive?v>=target:v<=target;
        },{axis,target,positive},{timeout:6000});
      }catch(error){console.error("Posición al detenerse",await position());throw error;}finally{await page.keyboard.up(key);}
    }
    // El servidor sigue aplicando lo que ya viajó y además el vecino frena de a poco:
    // se suelta la tecla antes y se espera a que se quede quieto.
    const settle=()=>page.waitForTimeout(600);
    await walk("KeyD","x",18.3,true);await settle();
    await walk("KeyW","z",4.6,false);await settle();
    console.log("Al pie de los pallets",await position());
    for(const [x,y] of [[20.8,.6],[22.8,1.26],[24.8,1.9],[26.8,2.49]]){

      await page.keyboard.down("Space");
      await page.waitForTimeout(145);
      try{await walk("KeyD","x",x,true);}finally{await page.keyboard.up("Space");}
      await expect.poll(async()=>Math.abs((await position()).y-y),{timeout:2500}).toBeLessThan(.075);
      await page.waitForTimeout(250);
    }
    console.log("Posición confirmada sobre el techo",await position());
  }finally{await browser.close();runtime.stop();}
},40000);
