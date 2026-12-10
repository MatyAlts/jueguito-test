import type { ActorState, Face, PropState, Snapshot, Vec3 } from "../../../packages/shared/src/protocol";

type Timed = { time: number; state: Snapshot };

function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function vector(a: Vec3, b: Vec3, t: number): Vec3 {
  return { x: mix(a.x,b.x,t), y: mix(a.y,b.y,t), z: mix(a.z,b.z,t) };
}

function face(a: Face, b: Face, t: number): Face {
  return { cross:mix(a.cross??0,b.cross??0,t), brow:mix(a.brow??0,b.brow??0,t), gazeX: mix(a.gazeX,b.gazeX,t), gazeY: mix(a.gazeY,b.gazeY,t),
    mouth: mix(a.mouth,b.mouth,t), emotion: t < .5 ? a.emotion : b.emotion };
}

function orientation(a: PropState["rotation"], b: PropState["rotation"], t: number) {
  const sign = a.x*b.x+a.y*b.y+a.z*b.z+a.w*b.w < 0 ? -1 : 1;
  const x=mix(a.x,b.x*sign,t), y=mix(a.y,b.y*sign,t);
  const z=mix(a.z,b.z*sign,t), w=mix(a.w,b.w*sign,t);
  const length=Math.hypot(x,y,z,w) || 1;
  return {x:x/length,y:y/length,z:z/length,w:w/length};
}

/**
 * Fotos del servidor para dibujar a los demás 100 ms atrás. Desde ODD-08 cada foto se ubica por su tic
 * (30 por segundo) y no por cuándo llegó: la red despareja ya no hace temblar a los vecinos.
 */
export class SnapshotBuffer {
  private readonly entries: Timed[] = [];
  /** Diferencia entre el reloj local y el del servidor; baja enseguida y sube despacio. */
  private offset: number | undefined;
  constructor(private readonly capacity=20) {}

  push(state: Snapshot, time: number) {
    const last = this.entries.at(-1)?.state.tick ?? -1;
    // Sala nueva o servidor reiniciado: el reloj vuelve a empezar.
    if (state.tick < last - 300) { this.entries.length = 0; this.offset = undefined; }
    else if (state.tick <= last) return;
    const serverTime = state.tick * 1000 / 30, measured = time - serverTime;
    this.offset = this.offset === undefined || measured < this.offset ? measured : this.offset + (measured - this.offset) * .02;
    this.entries.push({state,time:serverTime});
    if (this.entries.length > this.capacity) this.entries.shift();
  }

  sample(now: number): Snapshot | undefined {
    const target = now - 100 - (this.offset ?? 0);
    const next = this.entries.findIndex(entry => entry.time >= target);
    if (next < 0) return this.entries.at(-1)?.state;
    if (!next) return this.entries[0].state;
    const a = this.entries[next-1], b = this.entries[next];
    const t = (target-a.time)/(b.time-a.time);
    return { ...b.state,
      actors: b.state.actors.map((actor): ActorState => {
        const prev = a.state.actors.find(item => item.id === actor.id);
        if (!prev) return actor;
        const delta = actor.yaw-prev.yaw;
        return { ...actor, position: vector(prev.position,actor.position,t), face: face(prev.face,actor.face,t),
          yaw: prev.yaw + Math.atan2(Math.sin(delta),Math.cos(delta))*t };
      }),
      props: b.state.props.map((prop): PropState => {
        const prev = a.state.props.find(item => item.id === prop.id);
        return prev ? { ...prop, rotation:orientation(prev.rotation,prop.rotation,t), position: vector(prev.position,prop.position,t) } : prop;
      }),
    };
  }
}




