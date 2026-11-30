import { describe, expect, it } from "vitest";
import { isInputIntent, type InputIntent } from "../../packages/shared/src/protocol";

const walk: InputIntent = {
  sequence: 0, forward: 1, strafe: -1, yaw: Math.PI, sprint: false, jump: true,
  action: "grab", face: { gazeX: -1, gazeY: 1, mouth: 0.5, emotion: 7 },
};

describe("input intent authority boundary", () => {
  it("accepts each supported action", () => {
    for (const action of ["none", "grab", "charge", "throw"]) {
      expect(isInputIntent({ ...walk, action })).toBe(true);
    }
  });
  it.each([
    ["position", { x: 4, y: 0, z: 2 }], ["money", 10000],
    ["sequence", -1], ["sequence", 0.5], ["forward", 1.1], ["strafe", -2],
    ["yaw", NaN], ["yaw", Infinity], ["jump", 1], ["sprint", "false"],
    ["action", "award"], ["face", null],
  ])("rejects out-of-contract %s (%j)", (field, value) => {
    expect(isInputIntent({ ...walk, [String(field)]: value })).toBe(false);
  });
  it.each([
    ["gazeX", -1.1], ["gazeY", 1.1], ["mouth", -1], ["mouth", 1.1],
    ["emotion", 2.5], ["emotion", 8], ["emotion", -1], ["mouth", NaN],
  ])("rejects out-of-range face %s (%j)", (field, value) => {
    expect(isInputIntent({ ...walk, face: { ...walk.face, [field]: value } })).toBe(false);
  });
  it("rejects incomplete or unrelated messages", () => {
    for (const value of [null, [], "forward", { forward: 1 }, {}, true]) {
      expect(isInputIntent(value)).toBe(false);
    }
  });
});

