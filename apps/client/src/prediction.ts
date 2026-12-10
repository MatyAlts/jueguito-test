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
  syncConstruction(houses: Parameters<NeighborhoodPhysics["syncConstruction"]>[0]) {
    this.simulation.syncConstruction(houses);
  }
  /** Con arranque gradual la velocidad horizontal importa: reiniciarla en cero frenaría la predicción. */
  reset(position: Vec3, velocity: Vec3 = { x: 0, y: 0, z: 0 }, stamina?: { stamina?: number; winded?: boolean }) {
    this.elapsed = 0;
    this.simulation.correctActor("local", position, velocity, 0, stamina);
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
  /** Velocidad predicha del propio vecino: la animación del salto y del paso no espera al servidor. */
  velocity(): Vec3 { return this.simulation.actor("local")?.velocity ?? { x: 0, y: 0, z: 0 }; }
  /** Aguante predicho para la barrita de correr. */
  stamina() { const actor = this.simulation.actor("local"); return { stamina: actor?.stamina ?? 5, winded: actor?.winded ?? false }; }
  dispose() { this.simulation.dispose(); }
}

