import { randomInt } from "node:crypto";
import { Room, ServerError, type Client } from "@colyseus/core";
import { PROTOCOL_VERSION, type ActorState, type Snapshot } from "../../../packages/shared/src/protocol.js";

interface Admission {
  protocol?: unknown;
  name?: unknown;
}

function displayName(value: unknown): string {
  if (typeof value !== "string") return "Vecino";
  return value.normalize("NFC").replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 24) || "Vecino";
}

export class NeighborhoodRoom extends Room {
  maxClients = 8;
  maxMessagesPerSecond = 60;
  private readonly actors = new Map<string, ActorState>();
  private tick = 0;

  onCreate(): void {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    this.roomId = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
    this.setSimulationInterval(() => { this.tick++; }, 1000 / 30);
    this.clock.setInterval(() => {
      this.broadcast("snapshot", this.snapshot());
    }, 50);
  }

  onAuth(_client: Client, options: Admission): boolean {
    if (options?.protocol !== PROTOCOL_VERSION) {
      throw new ServerError(4001, "Tenemos versiones distintas. Actualizá la página.");
    }
    return true;
  }

  onJoin(client: Client, options: Admission): void {
    const counts = [0, 0, 0, 0];
    for (const actor of this.actors.values()) counts[actor.team]++;
    const team = counts.indexOf(Math.min(...counts));
    const angle = team * Math.PI / 2;
    this.actors.set(client.sessionId, {
      id: client.sessionId,
      name: displayName(options.name),
      team,
      position: { x: Math.sin(angle) * 4 + counts[team], y: 0, z: Math.cos(angle) * 4 },
      velocity: { x: 0, y: 0, z: 0 },
      yaw: angle + Math.PI,
      face: { gazeX: 0, gazeY: 0, mouth: 0, emotion: 0 },
      acknowledged: 0,
    });
  }

  onLeave(client: Client): void {
    this.actors.delete(client.sessionId);
  }

  private snapshot(): Snapshot {
    return { tick: this.tick, phase: "lobby", actors: [...this.actors.values()] };
  }
}
