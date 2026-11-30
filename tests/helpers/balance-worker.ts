import { simulateNeighborhood } from "./simulate.ts";
import { BASE_COMPLETE } from "../../packages/shared/src/content/building.ts";

const [from,to] = process.argv.slice(2).map(Number);
for (let seed=from;seed<to;seed++) {
  const state = await simulateNeighborhood(seed);
  const complete = state.houses.some(h=>h.built >= BASE_COMPLETE);
  if (state.winner === null || state.phase !== "appraisal" || !Number.isFinite(state.elapsed)) {
    throw new Error("Room failed to reach appraisal for seed "+seed);
  }
  process.stdout.write(JSON.stringify({seed,complete,winner:state.winner,elapsed:state.elapsed,
    built:state.houses.map(h=>h.built),scores:state.houses.map(h=>h.score)})+"\n");
}
