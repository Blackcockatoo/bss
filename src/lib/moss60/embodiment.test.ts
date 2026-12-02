import { expect, it } from "vitest";
import { deriveMoss60Embodiment } from "./embodiment";

const strand = (digit: number) => Array(60).fill(digit);
const baseline = { red60: strand(0), blue60: strand(0), black60: strand(0) };

it("uses each strand for a different part of the companion’s performance", () => {
  const quiet = deriveMoss60Embodiment(baseline);
  const red = deriveMoss60Embodiment({ ...baseline, red60: strand(9) });
  const blue = deriveMoss60Embodiment({ ...baseline, blue60: strand(9) });
  const black = deriveMoss60Embodiment({ ...baseline, black60: strand(9) });
  expect(red).toEqual({ ...quiet, expressionStrength: 1.15, motif: [2, 1, 1] });
  expect(blue).toEqual({ ...quiet, beatMs: 360, expressionPace: 480 / 360, motif: [1, 2, 1] });
  expect(black).toEqual({ ...quiet, idleRest: 1.2, restMs: 420, motif: [1, 1, 2] });
});

it("uses later digits too, even when the opening motif stays the same", () => {
  const base = deriveMoss60Embodiment(baseline);
  const profile = deriveMoss60Embodiment({ ...baseline, blue60: [...strand(0).slice(1), 9] });
  expect(profile.motif).toEqual(base.motif);
  expect(profile.beatMs).toBeLessThan(base.beatMs);
});
