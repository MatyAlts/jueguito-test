import type {BarrioMap} from "../../../packages/shared/src/workshop";
import type { InputIntent, Vec3 } from "../../../packages/shared/src/protocol";
import { NeighborhoodPhysics } from "../../../packages/shared/src/physics";

export class LocalPrediction {
  private elapsed = 0;
  private constructor(private readonly simulation: NeighborhoodPhysics) {
    simulation.addActor("local", { x: 0, y: 0, z: 10 });
  }
  static async create(map?:BarrioMap) {
    return new LocalPrediction(await NeighborhoodPhysics.create(map));
  }
  syncConstruction(houses: readonly {team:number;built:number}[]) {
    this.simulation.syncConstruction(houses);
  }
  reset(position: Vec3, velocityY = 0) {
    this.elapsed = 0;
    this.simulation.correctActor("local", position, { x: 0, y: velocityY, z: 0 }, 0);
  }
  step(intent: InputIntent, seconds: number): Vec3 {
    this.simulation.setIntent("local", { ...intent, action: "none" });
    this.elapsed += Math.min(0.1, Math.max(0, seconds));
    while (this.elapsed >= 1 / 30) {
      this.simulation.step();
      this.elapsed -= 1 / 30;
    }
    return this.simulation.actor("local")!.position;
  }
  dispose() { this.simulation.dispose(); }
}

