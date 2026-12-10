import { expect, it } from "vitest";
import { cleanMatchOptions, defaultMatchOptions, describeMatchOptions, matchClock } from "../../packages/shared/src/content/match-options";
import { MatchEngine } from "../../packages/shared/src/match";

// ODD-10: el anfitrión elige duración, bots, cielo y anochecer.
it("accepts only the offered choices and keeps the rest", () => {
  expect(cleanMatchOptions({ minutes: 7, bots: 0, difficulty: "spicy", sky: "night", dusk: "early" }))
    .toEqual({ minutes: 7, bots: 0, difficulty: "spicy", sky: "night", dusk: "early" });
  expect(cleanMatchOptions({ minutes: 99, bots: 5, difficulty: "god", sky: "rain", dusk: 1 })).toEqual(defaultMatchOptions);
  expect(cleanMatchOptions({ minutes: 15 }, { ...defaultMatchOptions, bots: 1 })).toMatchObject({ minutes: 15, bots: 1 });
});

it("runs 7, 10 and 15 minute matches with night in the last third, or at half time when it gets dark early", () => {
  for (const minutes of [7, 10, 15] as const) {
    const normal = matchClock(minutes * 60), early = matchClock(minutes * 60, "early");
    expect(normal.night / normal.duration).toBeCloseTo(660 / 960);
    expect(early.night / early.duration).toBe(.5);
    expect(early.afternoon / early.duration).toBe(.25);
    // La campana abre antes de la noche y la victoria es posible después, como siempre.
    for (const c of [normal, early]) expect(c.afternoon < c.bell && c.bell < c.night && c.victory < c.duration).toBe(true);
  }
});

it("turns night at half time in an early-dusk match", () => {
  const match = new MatchEngine(3, { ...defaultMatchOptions, minutes: 7, dusk: "early" }, 1);
  expect(match.state.duration).toBe(420);
  match.advance(104); expect(match.state.phase).toBe("morning");
  match.advance(2); expect(match.state.phase).toBe("afternoon");
  match.advance(104); expect(match.state.phase).toBe("night");
  expect(match.state.options?.minutes).toBe(7);
});

it("describes the host's choice for the other neighbours", () => {
  expect(describeMatchOptions({ minutes: 15, bots: 1, difficulty: "calm", sky: "cycle", dusk: "early" }))
    .toEqual({ minutes: "15 min", bots: "1 por pareja · tranquilos", sky: "día y noche · anochece temprano" });
  expect(describeMatchOptions({ ...defaultMatchOptions, bots: 0, sky: "night" }).bots).toBe("sin bots");
});
