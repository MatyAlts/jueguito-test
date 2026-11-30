import { randomInt } from "node:crypto";
import { Room, ServerError, type Client } from "@colyseus/core";
import { NeighborhoodPhysics } from "../../../packages/shared/src/physics.js";
import { PROTOCOL_VERSION, isInputIntent, type ActorState, type Snapshot } from "../../../packages/shared/src/protocol.js";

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
  private physics!: NeighborhoodPhysics;

  async onCreate(): Promise<void> {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    this.roomId = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
    this.physics = await NeighborhoodPhysics.create();

    this.onMessage("input", (client, value: unknown) => {
      const actor = this.actors.get(client.sessionId);
      if (!actor || !isInputIntent(value)) return;
      if (value.sequence <= actor.acknowledged) return;
      actor.acknowledged = value.sequence;
      actor.yaw = Math.atan2(Math.sin(value.yaw), Math.cos(value.yaw));
      actor.face = { ...value.face };
      this.physics.setIntent(actor.id, value);
    });

    // Wall-clock accumulation avoids slowing the simulation when a callback is delayed.
    let accrued = 0;
    this.setSimulationInterval(delta => {
      accrued += Math.min(delta, 250);
      while (accrued >= 1000/30) {
        this.physics.step();
        accrued -= 1000/30;
      }
    }, 1000/30);
    this.clock.setInterval(() => this.broadcast("snapshot", this.snapshot()), 50);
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
    const position = { x: [0, 3, -3, 6][team], y: 0, z: 8 + counts[team]*3 };
    this.physics.addActor(client.sessionId, position);
    this.actors.set(client.sessionId, {
      id: client.sessionId, name: displayName(options.name), team, position,
      velocity: { x: 0, y: 0, z: 0 }, yaw: 0,
      face: { gazeX: 0, gazeY: 0, mouth: 0, emotion: 0 }, acknowledged: -1, downUntil: 0,
    });
  }

  onLeave(client: Client): void {
    this.physics.removeActor(client.sessionId);
    this.actors.delete(client.sessionId);
  }

  onDispose(): void {
    this.physics?.dispose();
  }

  private snapshot(): Snapshot {
    const actors = Array.from(this.actors.values(), actor => ({ ...actor, ...this.physics.actor(actor.id) }));
    return { tick: this.physics.tick, phase: "lobby", actors, props: this.physics.props() };
  }
}
