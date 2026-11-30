import type { NeighborhoodShop } from "./shop.js";
import type { ActorState } from "../../../packages/shared/src/protocol.js";
import type { NeighborhoodPhysics } from "../../../packages/shared/src/physics.js";
import type { MatchEngine } from "../../../packages/shared/src/match.js";
import { ConstructionBots, requestedMaterial } from "./construction.js";

export function advanceNeighborhood(actors: ActorState[], physics: NeighborhoodPhysics,
  match: MatchEngine, bots: ConstructionBots, clockSeconds = 1/30, shop?: NeighborhoodShop) {
  physics.syncConstruction(match.state.houses);
  for (const house of match.state.houses) physics.supply(house.team,requestedMaterial(house.built));
  if (shop) {
    for (const actor of actors) shop.observe(actor);
    shop.step(clockSeconds);
  }
  bots.update(actors,physics,match,shop);
  match.advance(clockSeconds);
  physics.step();
}

