import { expect, it } from "vitest";
import { BASE_COMPLETE } from "../../packages/shared/src/content/building";
import { simulateNeighborhood } from "../helpers/simulate";

it("finishes every house and reaches the appraisal in a short match on the neighborhood", async () => {
  const state = await simulateNeighborhood(7, true);
  expect(state.phase).toBe("appraisal");
  expect(state.winner).not.toBeNull();
  for (const house of state.houses) expect(house.built).toBeGreaterThanOrEqual(BASE_COMPLETE);
}, 60_000);
