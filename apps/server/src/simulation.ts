import type { NeighborhoodDistrict } from "./district.js";
import type { NeighborhoodShop } from "./shop.js";
import type { ActorState } from "../../../packages/shared/src/protocol.js";
import type { NeighborhoodPhysics } from "../../../packages/shared/src/physics.js";
import type { MatchEngine } from "../../../packages/shared/src/match.js";
import { ConstructionBots, requestedMaterial, stepPlacements, type PlacementEvents } from "./construction.js";

export function advanceNeighborhood(actors: ActorState[], physics: NeighborhoodPhysics,
  match: MatchEngine, bots: ConstructionBots, clockSeconds = 1/30, shop?: NeighborhoodShop, district?:NeighborhoodDistrict, placements?:PlacementEvents) {
  physics.syncConstruction(match.state.houses);
  physics.recoverMaterials();
  for (const house of match.state.houses) physics.supply(house.team,requestedMaterial(house.built));
  if (shop) {
    for (const actor of actors) shop.observe(actor);
    shop.step(clockSeconds);
  }
  bots.update(actors,physics,match,shop);
  stepPlacements(actors,physics,match,placements);
  district?.step(clockSeconds,actors);
  match.advance(clockSeconds);
  physics.step();
}


