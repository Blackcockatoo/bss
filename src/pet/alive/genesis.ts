import type { PersonalityTraits } from "@/genome/types";
import { chooseWeighted, sampleMath, type MathSignature } from "@/lib/moss60/living/core";
import type { AliveMode, Gesture } from "./director";

// Positive affinities only. Time away is deliberately absent from the model.
export const activities = ["rhythm", "gentle", "explore", "play"] as const;
export type Activity = typeof activities[number];
export type Affinities = Record<Activity, number> & { garden: number };
export const blank: Affinities = { rhythm: 0, gentle: 0, explore: 0, play: 0, garden: 0 };
export function learn(previous: Affinities, activity: Activity, garden: boolean): Affinities {
  const next = { ...previous };
  for (const key of activities) {
    next[key] = Math.max(0, Math.min(12, previous[key] + (key === activity ? 3 : -1)));
  }
  next.garden = Math.max(-6, Math.min(6, previous.garden + (garden ? 1 : -1)));
  return next;
}
export function favourite(memory: Affinities) {
  const best = activities.reduce((a, b) => memory[a] >= memory[b] ? a : b);
  return memory[best] >= 6 && activities.every(key => key === best || memory[key] < memory[best]) ? best : null;
}
export function activityOf(kind: Gesture["kind"]): Activity | null {
  switch (kind) {
    case "stroke": case "hold": return "gentle";
    case "double-tap": return "play";
    case "swipe": return "explore";
    case "rhythm": return "rhythm";
    default: return null;
  }
}

export const rituals = {
  gentle: { greeting: "shimmer", reply: "hug" },
  rhythm: { greeting: "resonance", reply: "spiral" },
  explore: { greeting: "discovery", reply: "orbit" },
  play: { greeting: "high-five", reply: "wink" },
};

export function habitat(seed: number, hour: number, month: number, garden: boolean) {
  const night = garden || hour < 6 || hour >= 19;
  // Southern seasons, simulated weather. No location or network inputs.
  const season = Math.floor(((month + 1) % 12) / 3);
  const rain = sampleMath(seed, month * 24 + hour) < [.12, .25, .44, .29][season];
  const light = night ? "moonlight" : hour < 9 || hour >= 17 ? "gold" : "daylight";
  return { light, rain, season, garden } as const;
}

type Mood = "still" | "resting" | "watching" | "playing" | "settling";
export type Moment = { mood: Mood; expression: string; direction: -1 | 1; intensity: number; duration: number };
export const initial: Moment = { mood: "still", expression: "", direction: 1, intensity: .6, duration: 0 };
type Inputs = {
  personality: Pick<PersonalityTraits, "energy" | "playfulness" | "curiosity" | "affection">;
  signature: MathSignature; memory: Affinities; place: ReturnType<typeof habitat>;
  mode: AliveMode; energy: number; mood: number; resting: boolean; evolution: string;
  recent: Activity | null; index: number;
};

const repertoire = {
  gentle: ["peace", "lotus", "shimmer", "mandala"],
  rhythm: ["resonance", "dance", "spiral", "blue-streak"],
  play: ["wink", "cheeky", "happy", "stretching"],
  explore: ["curious", "explore", "discovery", "question"],
  rest: ["sleepy", "yawn", "moonbeam", "goodnight"],
  night: ["stargazing", "constellation", "moonbeam", "shimmer"],
  rain: ["splash", "curious", "surprised", "shimmer"],
} as const;

/** One accepted cue = one turn. The caller owns the clock and priority gate. */
export function nextMoment(previous: Moment, input: Inputs): Moment {
  const { personality: p, signature: s, memory, place, recent, index, mode } = input;
  const maturity = Math.max(0, ["GENETICS", "NEURO", "QUANTUM", "SPECIATION"].indexOf(input.evolution));
  const familiar = (place.garden ? memory.garden : -memory.garden) >= 3;
  const quiet = mode === "calm" || input.mood < 35;
  const tired = input.resting || input.energy < 40;
  const choice = activities[chooseWeighted([
    1 + p.energy / 65, 1 + p.affection / 60 + Number(familiar),
    1 + p.curiosity / 36, 1 + p.playfulness / 40,
  ].map((base, i) => base + memory[activities[i]] / 3 + s.behaviourWeights[i] / 10), sampleMath(s.seed, index))];
  const interest = recent ?? choice;
  const settle = previous.mood === "playing" && !recent && mode !== "dance";
  const wake = previous.mood === "resting" && !tired;
  const focus = quiet || settle ? "gentle" : mode === "dance" ? "rhythm" : interest;
  const mood = tired ? "resting" : wake ? "watching" : focus === "gentle" ? "settling" :
    focus === "explore" ? "watching" : "playing";
  const night = place.light === "moonlight";
  const pool = tired ? repertoire.rest : wake ? repertoire.explore :
    focus === "explore" && place.rain ? repertoire.rain :
    night && (focus === "explore" || focus === "gentle") ? repertoire.night : repertoire[focus];
  const offset = (index + s.seed + (tired ? memory.gentle + Number(familiar) : 0)) % pool.length;
  let expression: string = wake ? "waking" : pool[offset];
  if (expression === previous.expression) expression = pool[(offset + 1) % pool.length];
  const soft = tired || quiet || settle;
  return {
    mood, expression, direction: s.intersections[index % 60] < 5 ? -1 : 1,
    intensity: soft ? .5 + p.affection / 600 : .68 + p.energy / 400 + maturity * .025,
    duration: (soft ? 2350 : 1850) + maturity * 90 - Math.round(p.energy * 3),
  };
}
