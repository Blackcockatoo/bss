import { describe, expect, it } from "vitest";
import { sampleCue, type PerformanceCue, type PerformanceSample } from "@/lib/expressions/take";
import { createMathSignature } from "@/lib/moss60/living/core";
import { expressionBody } from "@/pet/alive/presentation";
import { NEUTRAL_PERFORMANCE } from "@/pet/performance";
import type { MotorPlan } from "./brain";
import { composeMotion } from "./motor";

const cue: PerformanceCue = {
  at: 0, duration: 1600, expressionId: "hello", direction: 1, intensity: 1, exaggeration: .8, source: "touch",
};
const traits = { affection: 78, curiosity: 75, energy: 62, social: 70, loyalty: 48,
  discipline: 32, independence: 43, playfulness: 84, quirks: [], temperament: "playful" };
const plan: MotorPlan = {
  seed: 42, turn: 1, intent: "share", x: .78, y: -.36, confidence: .82, valence: .62,
  arousal: .74, fatigue: .18, familiarity: .66, phase: .7, tempo: 1, side: 1,
};
const sample = (t: number, value = cue) => sampleCue(value, t * value.duration, traits, plan.seed)!;

function fingerprint({ frame }: PerformanceSample) {
  // Half-unit translation and half-degree tilt bins. Ignore floating point
  // differences, particles, colour, eye style, frame IDs and timing metadata.
  return [frame.x, frame.y, frame.angle].map(n => Math.round(n * 2)).join(",");
}

describe("procedural motor composition", () => {
  it("varies a fixed greeting over repeated turns without changing the underlying take", () => {
    const raw = [.18, .33, .43, .58, .72, .83].map(t => ({ t, base: sample(t) }));
    const original = structuredClone(raw);
    const baseline = new Set<string>(), layered = new Set<string>();
    for (let turn = 0; turn < 512; turn++) {
      baseline.add(raw.map(({ base }) => fingerprint(base)).join("|"));
      layered.add(raw.map(({ base, t }) => fingerprint(composeMotion(base, t, { ...plan, turn }))).join("|"));
    }
    expect(raw).toEqual(original);
    expect(baseline.size).toBe(1);
    expect(layered.size).toBeGreaterThanOrEqual(250);
  });

  it("allows gaze to turn before weight shifts and moves the wings through the original adapter", () => {
    const base = sample(.05);
    const glance = composeMotion(base, .05, { ...plan, x: 1, tempo: .7 });
    expect(glance.frame.x).toBe(base.frame.x);
    expect(glance.frame.gazeX).toBeGreaterThan(base.frame.gazeX);
    const reach = sample(.43);
    const active = composeMotion(reach, .43, { ...plan, intent: "investigate" });
    expect(active.frame.x).toBeGreaterThan(reach.frame.x);
    expect(expressionBody(active.frame, NEUTRAL_PERFORMANCE).wingSpread)
      .not.toBe(expressionBody(reach.frame, NEUTRAL_PERFORMANCE).wingSpread);
    expect(active.frame.particles).toBe(reach.frame.particles);
    expect(active.frame.props).toBe(reach.frame.props);
    expect(active.cue).toBe(reach.cue);
  });

  it("leaves endpoints, authored spins and directed choreography untouched", () => {
    const base = sample(.45);
    for (const t of [-1, 0, 1, 1.01, NaN]) expect(composeMotion(base, t, plan)).toBe(base);
    for (const source of ["learned", "directed", "music"] as const) {
      const fixed = sample(.45, { ...cue, source });
      expect(composeMotion(fixed, .45, plan)).toBe(fixed);
    }
    const spin = { ...base, frame: { ...base.frame, angle: 188 } };
    expect(composeMotion(spin, .45, plan).frame.angle).toBe(188);
  });

  it("lets fatigue soften an investigation while retaining its gaze target", () => {
    const samples = Array.from({ length: 40 }, (_, i) => ({ t: i / 40, base: sample(i / 40) }));
    function meanTravel(fatigue: number) {
      let travel = 0;
      for (let i = 0; i < 96; i++) {
        const { seed } = createMathSignature({ blue: String(i).padStart(2, "0").repeat(30) });
        for (const { t, base } of samples) {
          const { frame } = composeMotion(base, t, { ...plan, intent: "investigate", seed, fatigue });
          travel += Math.hypot(frame.x - base.frame.x, frame.y - base.frame.y);
          if (t === .4 && frame.gazeX < .35) throw new Error("Gaze lost its target");
        }
      }
      return travel / (96 * samples.length);
    }
    const alert = meanTravel(0), tired = meanTravel(1);
    expect(tired).toBeGreaterThan(0);
    expect(tired).toBeLessThan(alert * .55);
  });

  it("bounds the shared channels across 96 MOSS60 signatures, both directions and all intentions", () => {
    const poses = Array.from({ length: 24 }, (_, i) => {
      const t = (i + .5) / 24;
      return { t, base: sample(t, { ...cue, direction: i % 2 ? -1 : 1, intensity: 1.45 }) };
    });
    const variants = new Set<string>();
    for (let i = 0; i < 96; i++) {
      const { seed } = createMathSignature({ blue: String(i).padStart(2, "0").repeat(30) });
      variants.add(fingerprint(composeMotion(poses[9].base, poses[9].t, { ...plan, seed })));
      for (const intent of ["watch", "investigate", "play", "echo", "settle", "share"] as const) {
        for (const { t, base } of poses) {
          const { frame: f } = composeMotion(base, t, {
            ...plan, seed, intent, tempo: i % 2 ? .7 : 1.4, side: i % 3 ? -1 : 1,
            fatigue: i % 5 ? 0 : 1, arousal: 1, x: i % 2 ? -1 : 1, y: i % 3 ? 1 : -1,
          });
          if (!(Math.abs(f.x) <= 40 && f.y >= -45 && f.y <= 34 && Math.abs(f.angle) <= 35 &&
            Math.abs(f.gazeX) <= 1 && Math.abs(f.gazeY) <= 1 && Math.abs(f.squash) <= .25 &&
            f.scale >= .8 && f.scale <= 1.1 && f.lid >= .04 && f.lid <= 1.2 &&
            f.aura >= 0 && f.aura <= 1 && Math.abs(f.lag.angle) <= 12 &&
            Math.abs(f.lag.x) <= 10 && Math.abs(f.lag.y) <= 10)) {
            throw new Error("Unsafe motor performance for " + seed + "/" + intent + "/" + t);
          }
        }
      }
    }
    expect(variants.size).toBeGreaterThan(20);
  });
});
