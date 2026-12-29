import { describe, expect, it, vi } from "vitest";
import {
  GROUP_COUNT,
  createGroupWorld,
  createWorld,
  groupPersonality,
  groupSeed,
  placeItem,
  resetWorld,
  tickWorld,
} from "./simulation";

function intents(group: number, turns: number) {
  const world = createGroupWorld(group);
  const seen: string[] = [];
  let last = -1;
  while (seen.length < turns * 3 && world.frame < 20000) {
    tickWorld(world);
    // Each creature decides on its own staggered tick, once per second.
    if (world.frame !== last && world.frame % 10 === 0) {
      last = world.frame;
      seen.push(world.school.map((c) => `${c.index}:${c.choice.intent}:${c.choice.reason}`).join("|"));
    }
  }
  return seen;
}

function snapshot(world: ReturnType<typeof createGroupWorld>) {
  return JSON.stringify({
    frame: world.frame,
    blooms: world.blooms,
    objects: world.objects,
    school: world.school.map((c) => [c.x, c.y, c.choice.intent, c.choice.reason]),
  });
}

describe("Dream laboratory determinism", () => {
  it("gives each group number the same seed and traits every time", () => {
    for (let g = 1; g <= GROUP_COUNT; g++) {
      expect(groupSeed(g)).toBe(groupSeed(g));
      expect(groupPersonality(g)).toEqual(groupPersonality(g));
    }
    // Values read from the original compiled build.
    expect(groupSeed(19)).toBe(1274299332);
    expect(groupPersonality(19)).toMatchObject({
      curiosity: 50, energy: 85, playfulness: 71, affection: 4,
      loyalty: 61, independence: 2, discipline: 96, social: 75,
    });
    expect(groupPersonality(1)).toMatchObject({ curiosity: 58, energy: 32, social: 97 });
  });

  it("gives different groups different starting traits", () => {
    const all = new Set(Array.from({ length: GROUP_COUNT }, (_, i) => JSON.stringify(groupPersonality(i + 1))));
    expect(all.size).toBe(GROUP_COUNT);
  });

  it("replays the same first intents for the same group", () => {
    for (const g of [1, 19, 42, 64]) {
      expect(intents(g, 12)).toEqual(intents(g, 12));
      expect(intents(g, 12).length).toBeGreaterThanOrEqual(12);
    }
  });

  it("Reset replays the same start", () => {
    const world = createGroupWorld(19);
    const start = snapshot(world);
    const run = () => {
      for (let i = 0; i < 600; i++) tickWorld(world);
      return snapshot(world);
    };
    const first = run();
    resetWorld(world, 19);
    expect(snapshot(world)).toBe(start);
    expect(run()).toBe(first);
    placeItem(world, "stone", 0.2, 0.2);
    resetWorld(world, 19);
    expect(run()).toBe(first);
  });
});

describe("Dream laboratory choices", () => {
  it("only uses known intents and reasons", () => {
    const intentsSeen = new Set<string>();
    const reasonsSeen = new Set<string>();
    for (let g = 1; g <= GROUP_COUNT; g++) {
      const world = createGroupWorld(g);
      for (let t = 0; t < 1800; t++) {
        if (t === 100) placeItem(world, "seed", 0.2, 0);
        if (t === 700) placeItem(world, "rain", 0, 0);
        tickWorld(world);
        for (const c of world.school) {
          intentsSeen.add(c.choice.intent);
          reasonsSeen.add(c.choice.reason);
        }
      }
    }
    for (const intent of intentsSeen) {
      expect(["watch", "investigate", "play", "echo", "settle", "share"]).toContain(intent);
    }
    for (const reason of reasonsSeen) {
      expect([
        "strongest drive",
        "quiet or recovery",
        "leaving a repeated pattern",
        "returning pattern",
        "unfinished discovery",
        "recent rhythm",
      ]).toContain(reason);
    }
    expect(reasonsSeen.size).toBeGreaterThan(1);
    expect(intentsSeen.size).toBeGreaterThan(2);
  });

  it("settles with the reason 'quiet or recovery' when energy is low", () => {
    const world = createGroupWorld(19);
    for (const creature of world.school) {
      creature.brain.reset();
      let choice = creature.brain.step({ dt: 1, energy: 80, mood: 70, signal: "still" });
      for (let i = 0; i < 5; i++) choice = creature.brain.step({ dt: 1, energy: 10, mood: 70, signal: "still" });
      expect(choice.intent).toBe("settle");
      expect(choice.reason).toBe("quiet or recovery");
    }
  });

  it("can leave a repeated pattern", () => {
    // Found by scanning the original build's logic: seed 1992 repeats a pattern and breaks it.
    const world = createWorld(1992, {
      curiosity: (1992 * 37) % 100, energy: (1992 * 53) % 100, playfulness: (1992 * 29) % 100,
      affection: 50, loyalty: 50, independence: (1992 * 11) % 100, discipline: 50, social: (1992 * 17) % 100,
    });
    const reasons: string[] = [];
    for (let i = 0; i < 300; i++) reasons.push(world.school[0].brain.step({ dt: 1, energy: 80, mood: 70, signal: "still" }).reason);
    expect(reasons).toContain("leaving a repeated pattern");
  });

  it("does not keep choosing the same intent forever", () => {
    for (const g of [1, 19, 64]) {
      const world = createGroupWorld(g);
      const seen = new Set<string>();
      for (let t = 0; t < 1800; t++) {
        tickWorld(world);
        for (const c of world.school) seen.add(c.choice.intent);
      }
      expect(seen.size).toBeGreaterThan(1);
    }
  });
});

describe("Dream laboratory seed", () => {
  it("opens a seed into light only after all three creatures reach it", () => {
    let bloomed = 0;
    for (let g = 1; g <= GROUP_COUNT && bloomed < 3; g++) {
      const world = createGroupWorld(g);
      const seed = world.objects.find((o) => o.kind === "seed")!;
      expect(seed).toBeTruthy();
      let before = world.blooms;
      for (let t = 0; t < 1200; t++) {
        tickWorld(world);
        if (world.blooms > before) {
          expect(seed.visitors).toBe(7);
          expect(seed.kind).toBe("light");
          bloomed++;
          before = world.blooms;
          break;
        }
        if (world.objects.includes(seed) && seed.kind === "seed") {
          expect(seed.visitors === 7).toBe(false);
        }
      }
    }
    expect(bloomed).toBeGreaterThan(0);
  });

  it("does not bloom while fewer than three creatures have visited", () => {
    const world = createGroupWorld(19);
    const seed = world.objects[0];
    // Keep the creatures away by parking the seed far from them and checking partial visits never bloom.
    for (let t = 0; t < 330; t++) {
      tickWorld(world);
      if (world.objects.includes(seed) && seed.kind === "seed" && seed.visitors !== 7) {
        expect(world.blooms).toBe(0);
      }
    }
  });
});

describe("Dream laboratory storage", () => {
  it("never writes to storage", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const world = createGroupWorld(7);
    placeItem(world, "seed", 0, 0);
    for (let t = 0; t < 900; t++) tickWorld(world);
    resetWorld(world, 7);
    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });
});
