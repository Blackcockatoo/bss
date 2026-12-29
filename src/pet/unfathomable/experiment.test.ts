import { describe, expect, it } from "vitest";
import { createMathSignature, sampleMath } from "@/lib/moss60/living/core";
import { getExpression } from "@/lib/expressions/studio";
import { blank, habitat } from "../alive/genesis";
import { decide, start } from "../alive/instinct";
import { createBrain, mechanisms, type Input, type Mechanism, type Signal } from "./brain";
import { blankMemory } from "./memory";

const cases = Array.from({ length: 64 }, (_, i) => {
  const strand = (base: number) => Array.from({ length: 60 }, (_, n) =>
    Math.floor(sampleMath(i + 1, base + n) * 10)).join("");
  const signature = createMathSignature({ red: strand(0), blue: strand(60), black: strand(120) });
  const trait = (n: number) => Math.round(100 * sampleMath(signature.seed, n));
  const p = { curiosity: trait(1), energy: trait(2), playfulness: trait(3), affection: trait(4),
    loyalty: trait(5), independence: trait(6), discipline: trait(7), social: trait(8), quirks: [], temperament: "fixture" };
  return { signature, p, seed: signature.seed };
});
const still: Input = { dt: 3, energy: 80, mood: 75, ambient: true, signal: "still" };
const script: Signal[] = [
  "still", "still", "hello", "play", "hello", "play", "tap", "tap", "tap", "still",
  "light", "still", "seed", "still", "rhythm", "still", "double-tap", "shape", "double-tap", "stone",
  "peer", "still", "still", "still", "still", "swipe", "still", "tap", "still", "tap",
  "beat", "still", "quiet", "still", "discover", "still", "rain", "rain", "rain", "rain",
];
const active = (i: number, n: number): Input => {
  const signal = script[n % script.length];
  return {
    ...still, signal, ambient: signal === "still", energy: n % script.length === 10 ? 32 : 80,
    memory: i % 2 ? { ...blankMemory, play: 12, rhythm: 8, light: 9 }
      : { ...blankMemory, discover: 12, seed: 8, quiet: 9 },
  };
};
function variation(trace: string[]) {
  const bigrams = new Set<string>();
  let repeats = 0;
  for (let i = 1; i < trace.length; i++) {
    if (trace[i] === trace[i - 1] || trace[i] === trace[i - 2]) repeats++;
    bigrams.add(trace[i - 1] + "/" + trace[i]);
  }
  return { unique: new Set(trace).size, pairs: bigrams.size, repeats };
}
function autonomous() {
  const totals = [{ unique: 0, pairs: 0, repeats: 0 }, { unique: 0, pairs: 0, repeats: 0 }];
  for (const { p, seed, signature } of cases) {
    const place = habitat(seed, 20, 11, false);
    const brain = createBrain(seed, p, signature);
    let current = start;
    const traces: string[][] = [[], []];
    for (let index = 0; index < 100; index++) {
      current = decide(current, { personality: p, signature, memory: blank, place, mode: "playful",
        energy: still.energy, mood: still.mood, resting: false, evolution: "GENETICS", recent: null, index });
      const next = brain.step({ ...still, object: place.rain ? "rain" : "light" });
      traces[0].push(current.expression);
      traces[1].push(next.expression);
    }
    traces.forEach((trace, i) => {
      const v = variation(trace);
      totals[i].unique += v.unique;
      totals[i].pairs += v.pairs;
      totals[i].repeats += v.repeats;
    });
  }
  return totals;
}

// Comparisons of matched stimuli, including a forced quiet turn on a light
// signal followed by a return to normal energy. All counters are pooled.
function run(omit?: Mechanism) {
  const counts = {
    forecast: 0, inhibition: 0, revisit: 0, effort: 0, cadence: 0, attention: 0,
    phase: 0, exchange: 0, habituation: 0, interests: 0, refrain: 0, contrast: 0,
  };
  cases.forEach(({ p, seed, signature }, i) => {
    const b = createBrain(seed, p, signature, omit);
    const trace: string[] = [];
    let prior: ReturnType<typeof b.step> | undefined;
    for (let n = 0; n < script.length * 2; n++) {
      const k = n % script.length;
      const d = b.step(active(i, n));
      if (prior) {
        counts.inhibition += Number(prior.intent === d.intent);
        counts.attention += Math.hypot(prior.pose.x - d.pose.x, prior.pose.y - d.pose.y);
        if (d.signal === prior.signal) counts.habituation += d.affect.novelty;
      }
      if (k === 6 || k === 12 || k === 25) counts.forecast += d.affect.novelty;
      if (k === 11) counts.revisit += Number(d.intent === "investigate");
      counts.effort += Number(d.intent === "settle");
      if (k === 14 || k === 17 || k === 30) counts.cadence += Number(d.intent === "echo");
      if (k === 21 || k === 22 || k === 28) counts.exchange += Number(d.intent === "share" || d.intent === "echo");
      if (k === 4 || k === 5 || k === 18 || k === 29) counts.refrain += Number(d.intent === "echo");
      counts.interests += Number(i % 2 ? d.intent === "play" || d.intent === "echo" : d.intent === "investigate" || d.intent === "settle");
      trace.push(d.expression);
      prior = d;
    }
    counts.phase += variation(trace).pairs;
    counts.contrast += variation(trace).repeats;
  });
  return counts;
}

describe("Unfathomable deterministic comparison", () => {
  it("compares 300 seconds of unprompted decisions against the ALIVE selector", () => {
    const [alive, candidate] = autonomous();
    console.info("Five-minute totals", { alive, candidate });
    expect(candidate.pairs).toBeGreaterThan(alive.pairs);
    expect(candidate.repeats).toBeLessThan(alive.repeats);
  });
  it("exercises each mechanism against its matched omission", () => {
    const full = run();
    // The original prediction weight pinned every probe at the ceiling.
    expect(full.forecast / (cases.length * 2 * 3)).toBeLessThan(.99);
    const lower = new Set<Mechanism>(["inhibition", "attention", "habituation", "contrast"]);
    for (const key of mechanisms) {
      const omitted = run(key)[key];
      console.info(key, { full: full[key], omitted });
      if (lower.has(key)) expect(full[key]).toBeLessThan(omitted);
      else expect(full[key]).toBeGreaterThan(omitted);
    }
  });
  it("looks for four-intention motifs which repeat three times, then break without a new input", () => {
    const episodes: number[] = [], lengths: number[] = [];
    for (const omit of [undefined, "effort", "cycle"] as const) {
      let found = 0, longest = 0;
      for (const { p, seed, signature } of cases) {
        const b = createBrain(seed, p, signature, omit);
        const turns = Array.from({ length: 100 }, () => b.step(still));
        const trace = turns.map(turn => turn.intent);
        let runLength = 0;
        for (let n = 4; n < trace.length; n++) {
          if (trace[n] !== trace[n - 4]) {
            if (runLength >= 8 && new Set(trace.slice(n - 4, n)).size === 4) {
              if (!found) console.info("First motif", {
                seed, end: n, pattern: trace.slice(n - 12, n + 1).join(" "),
                expressions: turns.slice(n - 12, n + 1).map(turn => turn.expression).join(" "),
              });
              found++;
            }
            runLength = 0;
          } else {
            runLength++;
            longest = Math.max(longest, runLength + 4);
          }
        }
      }
      console.info("Motifs", omit ?? "full", { found, longest });
      episodes.push(found);
      lengths.push(longest);
      expect(longest).toBeLessThan(100);
    }
    expect(episodes[0]).toBeGreaterThan(episodes[1]);
    expect(lengths[0]).toBeLessThan(lengths[2]);
  });
  it("replays identical histories and separates different histories on a common probe", () => {
    let differences = 0;
    cases.forEach(({ p, seed, signature }, i) => {
      const [a, b, c] = Array.from({ length: 3 }, () => createBrain(seed, p, signature));
      for (let n = 0; n < 20; n++) {
        const input = active(i, n);
        const one = a.step(input), two = b.step(input);
        if (JSON.stringify(one) !== JSON.stringify(two)) throw new Error("Replay diverged at " + seed + "/" + n);
        c.step(still);
      }
      if (a.step(still).expression !== c.step(still).expression) differences++;
    });
    console.info("Different response after changed history", differences);
    expect(differences).toBeGreaterThan(0);
  });
  it("keeps long runs bounded and honours forced quiet under conflicting stimuli", () => {
    const ids = new Set<string>();
    for (const { p, seed, signature } of cases) {
      const b = createBrain(seed, p, signature);
      for (let n = 0; n < 1200; n++) {
        const force = n % 47 === 0;
        const d = b.step(force ? { ...still, signal: "play", stimulation: 100 } : still);
        if (Object.values(d.affect).some(v => !(v >= 0 && v <= 1)) ||
            !Object.values(d.scores).every(Number.isFinite) || !d.expression ||
            !(Math.abs(d.pose.x) <= 1 && Math.abs(d.pose.y) <= 1) ||
            !(d.pose.tempo >= .7 && d.pose.tempo <= 1.4) || (force && d.intent !== "settle")) {
          throw new Error("Invalid decision at " + seed + "/" + n);
        }
        ids.add(d.expression);
      }
    }
    for (const id of ids) expect(getExpression(id)).toBeDefined();
  });
});
