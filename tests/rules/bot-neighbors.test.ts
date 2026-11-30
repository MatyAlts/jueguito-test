import { expect, it } from "vitest";
import { simulateNeighborhood } from "../helpers/simulate";

it("bots buy goods, install a sabotage and help repair a house during an actual match",async()=>{
  let paid=false, defended=false, attacked=false, repaired=false;
  await simulateNeighborhood(33,true,shop=>{
    paid ||= Object.values(shop.state.cargo).some(item=>item.paid);
    defended ||= shop.state.defenses.some(items=>items.length>0);
    attacked ||= shop.state.troubles.some(t=>t.source!==t.target);
    repaired ||= shop.state.troubles.some(t=>t.repair>0);
  });
  expect({paid,defended,attacked,repaired}).toEqual({paid:true,defended:true,attacked:true,repaired:true});
},60_000);
