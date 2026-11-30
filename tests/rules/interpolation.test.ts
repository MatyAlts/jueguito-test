import { describe, expect, it } from "vitest";
import { SnapshotBuffer } from "../../apps/client/src/snapshots";
import type { Snapshot } from "../../packages/shared/src/protocol";

function sample(tick: number, x: number, yaw: number): Snapshot {
  return {tick, phase:"lobby", props:[], actors:[{
    id:"Walter", name:"Walter", team:0, acknowledged:tick, downUntil:0,
    position:{x,y:0,z:0}, velocity:{x:1,y:0,z:0}, yaw,
    face:{gazeX:x/4,gazeY:0,mouth:0,emotion:0},
  }]};
}
describe("remote interpolation", () => {
  it("renders one hundred milliseconds back and follows the short arc across pi", () => {
    const buffer = new SnapshotBuffer();
    buffer.push(sample(3,0,Math.PI-0.1),1000);
    buffer.push(sample(6,4,-Math.PI+0.1),1100);
    const halfway = buffer.sample(1150)!.actors[0];
    expect(halfway.position.x).toBe(2);
    expect(halfway.yaw).toBeCloseTo(Math.PI);
    expect(halfway.face.gazeX).toBe(.5);
  });
  it("keeps the newest confirmed state when an old snapshot arrives late", () => {
    const buffer = new SnapshotBuffer();
    buffer.push(sample(5,1,0),1000);
    buffer.push(sample(4,0,0),1100);
    expect(buffer.sample(1500)!.tick).toBe(5);
  });
});
