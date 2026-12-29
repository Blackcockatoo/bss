import { describe, expect, it } from "vitest";
import { createDream, place, tickDream } from "./dreamWorld";

function traits(seed: number) {
  return { energy: seed * 4, social: (seed * 27) % 101, curiosity: (seed * 33) % 101,
    affection: 70, playfulness: 80, independence: 33, loyalty: 53, discipline: 73, temperament: "", quirks: [] };
}

function census(coupling: boolean) {
  let synchrony = 0, minimum = 2, maximum = 0, blooms = 0, echoes = 0;
  const outcomes: number[] = [];
  for (let seed = 0; seed < 24; seed++) {
    const w = createDream(seed, traits(seed));
    for (let frame = 0; frame < 9000; frame++) {
      tickDream(w, coupling);
      let x = 0, y = 0;
      for (const a of w.school) {
        x += Math.cos(a.phase);
        y += Math.sin(a.phase);
        for (const b of w.school) if (a.index < b.index) minimum = Math.min(minimum, Math.hypot(a.x - b.x, a.y - b.y));
        maximum = Math.max(maximum, Math.abs(a.x), Math.abs(a.y));
      }
      // Kuramoto order parameter. No speed averaging and no assumed target phase.
      synchrony += Math.hypot(x, y) / w.school.length;
    }
    outcomes.push(w.blooms);
    blooms += w.blooms; echoes += w.echoes;
  }
  return { synchrony: synchrony / (24 * 9000), minimum, maximum, blooms, echoes, outcomes };
}

describe("dream pool", () => {
  it("compares five minutes per school with and without local rhythm exchange", () => {
    const isolated = census(false), together = census(true);
    console.info({ isolated, together });
    expect(isolated.echoes).toBe(0);
    expect(together.echoes).toBeGreaterThan(0);
    expect(together.synchrony).toBeGreaterThan(isolated.synchrony + .1);
    expect(together.synchrony).toBeLessThan(.93);
    expect(together.minimum).toBeGreaterThan(.24);
    expect(together.maximum).toBeLessThanOrEqual(.8);
    expect(new Set(together.outcomes).size).toBeGreaterThan(2);
  }, 30_000);

  it("replays user gestures deterministically and keeps at most six objects", () => {
    function trial() {
      const w = createDream(51, traits(7));
      for (let i = 0; i < 300; i++) {
        place(w, (["light", "stone", "seed"] as const)[i % 3], Math.cos(i), Math.sin(i));
        tickDream(w);
      }
      place(w, "rain", 0, 0);
      expect(w.objects.length).toBeLessThanOrEqual(6);
      expect(w.rain).toBe(true);
      return w.school.map(a => [a.x, a.y, a.phase, a.choice.intent]);
    }
    expect(trial()).toEqual(trial());
  });

  it("keeps a seed closed until three distinct visitors reach it", () => {
    const w = createDream(1, traits(1)), seed = w.objects[0];
    for (const a of w.school) {
      a.x = seed.x; a.y = seed.y; tickDream(w);
      expect(w.blooms).toBe(a.index === 2 ? 1 : 0);
    }
    expect(seed.kind).toBe("light");
    expect(seed.visitors).toBe(7);
  });
});
