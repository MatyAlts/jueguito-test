import { describe, expect, it } from "vitest";
import { createAutoQuality } from "../../apps/client/src/feel/auto-quality";

const renderer = () => { let ratio = 1.5; return { getPixelRatio: () => ratio, setPixelRatio: (r: number) => { ratio = r; } }; };
const settings = (quality: string) => ({ value: { quality } }) as never;

describe("automatic quality (ODD-07)", () => {
  it("lowers resolution when frames are slow and raises it back slowly when there is headroom", () => {
    (globalThis as { devicePixelRatio?: number }).devicePixelRatio = 1.5;
    const r = renderer(), auto = createAutoQuality(r as never, settings("auto"), 10);
    for (let i = 0; i < 30; i++) auto.frame(28, 1000 / 60);
    expect(r.getPixelRatio()).toBeLessThan(1);
    for (let i = 0; i < 600; i++) auto.frame(1000 / 60, 1000 / 60);
    expect(r.getPixelRatio()).toBe(1.5);
    for (let i = 0; i < 400; i++) auto.frame(40, 1000 / 60);
    expect(r.getPixelRatio()).toBe(.6);
  });
  it("leaves manual qualities alone", () => {
    const r = renderer(), auto = createAutoQuality(r as never, settings("high"), 10);
    for (let i = 0; i < 50; i++) auto.frame(40, 1000 / 60);
    expect(r.getPixelRatio()).toBe(1.5);
  });
});
