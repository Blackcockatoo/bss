import { expect, it, vi } from "vitest";
import { createMathSignature } from "./core";
import { creekWalk, emptyHabitat, habitatStep, readHabitat, updateHabitat } from "./habitat";
import { modelProject, testBridge, type ProjectValues } from "./projects";

const weak: ProjectValues = [4, 2, 5];
const strong: ProjectValues = [4, 4, 5];

it("uses the same bridge model at the creek and in Forge", () => {
  expect(modelProject("bridge", weak).status).toContain("bridge bends");
  expect(testBridge(weak)).toEqual({ activeBraces: 2, demand: 10, holds: false });
  expect(modelProject("bridge", strong).status).toContain("bridge holds");
  expect(testBridge([4, 5, 8])).toEqual({ activeBraces: 4, demand: 8, holds: true });
});

it("requires a successful crossing before collection and keeps a planted seed through edits", () => {
  const installed = habitatStep(emptyHabitat, { type: "place", bridge: weak });
  expect(habitatStep(installed, { type: "cross", bridge: weak })).toBe(installed);
  expect(habitatStep(installed, { type: "collect" })).toBe(installed);
  const fixed = habitatStep(installed, { type: "place", bridge: strong });
  const crossed = habitatStep(fixed, { type: "cross", bridge: strong });
  const found = habitatStep(crossed, { type: "collect" });
  const planted = habitatStep(found, { type: "plant" });
  expect(planted).toEqual({ familiar: true, seed: "planted", bridge: strong });
  const replaced = habitatStep(planted, { type: "place", bridge: weak });
  expect(replaced).toEqual({ familiar: false, seed: "planted", bridge: weak });
  expect(habitatStep(replaced, { type: "clear-discoveries" })).toEqual({ bridge: weak, familiar: false, seed: "unseen" });
});

it("isolates saved habitat state by pet and refuses results from a stale design", () => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key),
    setItem: (key: string, value: string) => data.set(key, value),
  });
  try {
    updateHabitat("first", { type: "place", bridge: strong });
    updateHabitat("first", { type: "cross", bridge: strong });
    expect(readHabitat("first").familiar).toBe(true);
    expect(readHabitat("second")).toEqual(emptyHabitat);
    updateHabitat("first", { type: "place", bridge: weak });
    updateHabitat("first", { type: "cross", bridge: strong });
    expect(readHabitat("first")).toEqual({ bridge: weak, familiar: false, seed: "unseen" });
    data.set("metapet:habitat:v1:bad", JSON.stringify({ bridge: [0, "?", 3], familiar: true, seed: "planted" }));
    expect(readHabitat("bad")).toEqual(emptyHabitat);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("calculates a repeatable visible crossing from the companion's signature", () => {
  const signature = createMathSignature();
  const path = creekWalk(signature);
  expect(path).toEqual(creekWalk(signature));
  expect(path.steps[0].left).toBe("14%");
  expect(path.steps.at(-1)?.left).toBe("86%");
  expect(path.steps.some(step => step.transform !== path.steps[0].transform)).toBe(true);
});
