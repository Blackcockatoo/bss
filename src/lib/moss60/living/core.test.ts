import { describe, expect, it, vi } from "vitest";
import { bodyContour, branches, chooseWeighted, circleIntersections, createMathSignature, digitalRoot, gravityPath, isPrime, modulo, sampleMath, stepCells, TAU, wave } from "./core";
import { resolveLivingPose } from "./creature";
import { exportMathRecord, practiceLevel, readMathMemory, rememberMath, suggestPractice, type Evidence } from "./memory";
import { coordinateTarget, crystalDen, fractionOrder, WORLDS } from "./worlds";

describe("Living Mathematics", () => {
  it("derives reproducible but distinct companion signatures from all sixty positions", () => {
    const base = createMathSignature();
    for (const lane of ["black", "blue", "red"] as const) {
      const strand = { [lane]: "0".repeat(59) + "1" };
      const signature = createMathSignature(strand);
      expect(signature).toEqual(createMathSignature(strand));
      expect(signature.seed).not.toBe(base.seed);
      expect(signature.intersections[59]).toBe((base.intersections[59] + 1) % 10);
    }
    const angle = TAU / base.symmetry;
    expect(wave(base.anatomy, 2 * base.symmetry)).toBeCloseTo(wave(base.anatomy, (2 + angle) * base.symmetry));
    expect(bodyContour(base)).toHaveLength(96);
  });

  it("calculates cycles, intersections, recursive counts and cellular rules", () => {
    expect(modulo(-1, 60)).toBe(59);
    expect(digitalRoot(123456789)).toBe(9);
    expect([0, 1, 2, 9, 97].map(isPrime)).toEqual([false, false, true, false, true]);
    const intersections = circleIntersections({ x: 0, y: 0 }, { x: 1, y: 0 }, 1);
    expect(intersections).toHaveLength(2);
    for (const { x, y } of intersections) {
      expect(Math.hypot(x, y)).toBeCloseTo(1);
      expect(Math.hypot(x - 1, y)).toBeCloseTo(1);
    }
    expect(branches(5, Math.PI / 5, .6)).toHaveLength(31);
    expect(stepCells([0, 0, 1, 0, 0], 30)).toEqual([0, 1, 1, 1, 0]);
    const path = gravityPath({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }, 1);
    expect(path[1].x).toBeGreaterThan(0);
    expect(path[1].y).toBe(0);
  });

  it("produces repeatable valid exercises at all supported levels", () => {
    expect(WORLDS).toHaveLength(17);
    expect(new Set(WORLDS.map(world => world.id)).size).toBe(17);
    const { seed } = createMathSignature();
    expect(chooseWeighted([1, 2, 1], .5)).toBe(1);
    for (let round = 0; round < 50; round++) {
      expect(sampleMath(seed, round)).toBeGreaterThanOrEqual(0);
      expect(sampleMath(seed, round)).toBeLessThan(1);
      for (let level = 0; level <= 2; level++) {
        const order = fractionOrder(seed, round, level);
        expect(order.requested).toBeGreaterThan(0);
        expect(order.requested).toBeLessThan(order.parts);
        expect(crystalDen(seed, round, level).filter(isPrime)).toHaveLength(1);
        const { x, y } = coordinateTarget(seed, round, level);
        expect(Math.abs(x) + Math.abs(y)).toBeGreaterThan(0);
        expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThanOrEqual(2 + level);
      }
    }
  });

  it("resolves states from current play without elapsed absence penalties", () => {
    const state = { energy: 60, mood: 70, cocoon: false, recentlyAwake: false, evolving: false, recentPlay: false, burst: 0 };
    expect(resolveLivingPose(state)).toBe("content");
    expect(resolveLivingPose({ ...state, burst: 5 })).toBe("overstimulated");
    expect(resolveLivingPose({ ...state, cocoon: true, evolving: true })).toBe("cocoon");
    expect(resolveLivingPose({ ...state, recentlyAwake: true })).toBe("awakening");
  });

  it("keeps local records per pet and exports only observable evidence", () => {
    const items = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (key: string) => items.get(key), setItem: (key: string, data: string) => items.set(key, data) });
    try {
      const observation = { skill: "fractions", activity: "Fraction Forge", outcome: "solved", observation: "Served 2/3 of a fruit" } as const;
      expect(rememberMath(null, observation)).toBe(false);
      expect(rememberMath("test-a", observation)).toBe(true);
      expect(readMathMemory("test-b")).toEqual([]);
      const exported = exportMathRecord(readMathMemory("test-a"));
      expect(exported).not.toContain("test-a");
      expect(JSON.parse(exported).evidence[0]).toMatchObject({ ...observation, strand: "Number", relatedContent: "AC9M3N02" });

      const evidence: Evidence[] = [
        { ...observation, at: 100 },
        { ...observation, at: 200 },
        { ...observation, observation: "Served 1/4 of a fruit", at: 300 },
      ];
      expect(practiceLevel(evidence.slice(0, 2), "fractions")).toBe(0);
      expect(practiceLevel(evidence, "fractions")).toBe(1);
      expect(suggestPractice(evidence, 301)).toBeNull();
      expect(suggestPractice(evidence, 300 + 3 * 86_400_000)).toBe("fractions");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
