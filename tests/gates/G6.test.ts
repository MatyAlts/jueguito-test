import { expect,it } from "vitest";
import { measureBalance } from "../helpers/balance";

it("completes 200 seeded standard matches with eight physical bots and fair appraisals",async()=>{
  const results=await measureBalance(200);
  const seeds=new Set(results.map(r=>r.seed));
  const wins=[0,0,0,0], completed=results.filter(r=>r.complete).length;
  for(const r of results) {
    expect(r.winner).toBeGreaterThanOrEqual(0);
    expect(r.winner).toBeLessThan(4);
    wins[r.winner]++;
  }
  console.log(`G6 | ${seeds.size} semillas | casa mínima ${completed}/200 | victorias por parcela ${wins.join(", ")}`);
  expect(results).toHaveLength(200);
  expect(seeds.size).toBe(200);
  expect(completed).toBeGreaterThanOrEqual(140);
  for(const count of wins) {
    expect(count).toBeGreaterThanOrEqual(30);
    expect(count).toBeLessThanOrEqual(70);
  }
},26*60*1000);
