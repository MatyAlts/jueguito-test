import { execFile } from "node:child_process";
import { availableParallelism } from "node:os";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

interface Result {
  seed: number; complete:boolean; winner:number; elapsed:number; built:number[]; scores:number[];
}
const exec = promisify(execFile);
export async function measureBalance(games:number) {
  const concurrency=Math.min(Math.max(1,Math.floor(availableParallelism()/2)),4,games);
  const path=fileURLToPath(new URL("./balance-worker.ts",import.meta.url));
  const results=await Promise.all(Array.from({length:concurrency},async (_,i)=>{
    const start=Math.floor(i*games/concurrency), end=Math.floor((i+1)*games/concurrency);
    const {stdout}=await exec(process.execPath,["--import","tsx",path,String(start),String(end)],{
      timeout:25*60*1000, maxBuffer:1024*1024, windowsHide:true,
    });
    return stdout.trim().split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line) as Result);
  }));
  return results.flat();
}
