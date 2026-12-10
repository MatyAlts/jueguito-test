import type { PropState, Snapshot } from "./protocol.js";

/**
 * Fotos de la sala más livianas (ODD-07). Antes cada foto (20 por segundo) llevaba todos los objetos del
 * barrio y todo el estado del barrio: ~13 KB, la mitad sin cambios. Ahora, entre dos fotos completas
 * (una por segundo), solo van los objetos que cambiaron y el estado del barrio solo si cambió.
 */
export interface SnapshotPatch {
  /** Objetos que ya no están (los de props son solo los que cambiaron). */
  removed?: string[];
  /** El estado del barrio no cambió: usar el de la foto anterior. */
  district?: true;
}

/** Del lado del servidor: arma fotos parciales entre una completa y la siguiente. */
export class SnapshotEncoder {
  private count = 0;
  private props = new Map<string, string>();
  private district = "";
  constructor(private readonly fullEvery = 20) {}
  encode(snapshot: Snapshot): Snapshot {
    const full = this.count++ % this.fullEvery === 0;
    const current = new Map(snapshot.props.map(p => [p.id, JSON.stringify(p)]));
    const district = JSON.stringify(snapshot.district ?? null);
    const previous = this.props, sameDistrict = district === this.district;
    this.props = current; this.district = district;
    if (full) return snapshot;
    const removed = [...previous.keys()].filter(id => !current.has(id));
    const patch: SnapshotPatch = {};
    if (removed.length) patch.removed = removed;
    if (sameDistrict) patch.district = true;
    return {
      ...snapshot,
      props: snapshot.props.filter(p => previous.get(p.id) !== current.get(p.id)),
      district: sameDistrict ? undefined : snapshot.district,
      patch,
    };
  }
}

/** Del lado del cliente: completa las fotos parciales con la anterior. Hasta la primera completa, no hay base. */
export class SnapshotAssembler {
  private base?: Snapshot;
  accept(snapshot: Snapshot): Snapshot | undefined {
    if (!snapshot.patch) { this.base = snapshot; return snapshot; }
    if (!this.base) return undefined;
    const props = new Map<string, PropState>(this.base.props.map(p => [p.id, p]));
    for (const id of snapshot.patch.removed ?? []) props.delete(id);
    for (const p of snapshot.props) props.set(p.id, p);
    const { patch, ...rest } = snapshot;
    const whole: Snapshot = { ...rest, props: [...props.values()], district: patch.district ? this.base.district : snapshot.district };
    this.base = whole;
    return whole;
  }
  reset() { this.base = undefined; }
}
