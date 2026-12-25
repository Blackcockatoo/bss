import { chooseWeighted, sampleMath, type MathSignature } from "@/lib/moss60/living/core";
import { favourite, initial, nextMoment, rituals, type Activity, type Moment } from "./genesis";

type Input = Parameters<typeof nextMoment>[1];
export type Intent = "watch" | "approach" | "investigate" | "retreat" | "rest" | "play" | "ritual" | "stretch";
export const objects = ["seed", "firefly", "raindrop"] as const;
export function objectAt(place: Input["place"]) {
  return place.rain ? "raindrop" : place.light === "moonlight" ? "firefly" : "seed";
}
export function signatureOf(s: MathSignature) {
  return {
    object: objects[s.seed % 3],
    caution: 35 + Math.round(30 * sampleMath(s.seed, 710)),
    stride: 6 + Math.round(11 * sampleMath(s.seed, 711)),
    accent: Math.floor(sampleMath(s.seed, 712) * 3),
    pose: ["lotus", "sleepy", "moonbeam", "goodnight"][s.seed % 4],
  };
}

export const baselineDrives = {
  curiosity: 40, comfort: 60, playfulness: 35, exploration: 35,
  rest: 20, affection: 35, familiarity: 0, stimulation: 10,
};
type Drives = typeof baselineDrives;
export type Instinct = Moment & {
  drives: Drives; intent: Intent; travel: number; quietTurns: number; object: typeof objects[number] | null;
};
export const start: Instinct = { ...initial, drives: baselineDrives, intent:"watch", travel:0, quietTurns:0, object:null };
const bound = (n:number) => Math.max(0, Math.min(100, Math.round(n)));

// Recognition lives for one active stage only. Input consists of accepted categories.
export function mimic(sequence: readonly Activity[], s: MathSignature) {
  if (sequence.length !== 3) return;
  const [a,b,c] = sequence;
  if (a !== c) return;
  return a === b ? rituals[a].reply : ["mirror-eight","orbit","resonance"][signatureOf(s).accent];
}

function integrate(last: Instinct, input: Input, preferred: boolean): Drives {
  const { memory:m, personality:p, recent:r, energy, mood, place } = input;
  const d = last.drives;
  const known = place.garden ? m.garden : -m.garden;
  const fatigue = 100 - energy;
  const active = last.intent === "play" || last.intent === "ritual";
  const familiar = known * 4 + m.explore * 3 + (preferred ? 16 : 0);
  const charge = (r === "play" || r === "rhythm") ? 36 : r === "explore" ? 19 : r === "gentle" ? -14 : 0;
  const stim = bound(d.stimulation * .67 + charge + (active ? 19 : 0) + (place.rain ? 6 : 2) + p.energy / 18);
  const blend = (old:number, target:number) => bound(old * .55 + target * .45);
  return {
    stimulation: stim,
    comfort: blend(d.comfort, 36 + mood * .4 + known * 3 + m.gentle * 2 - stim / 3 + (r === "gentle" ? 22 : 0)),
    curiosity: blend(d.curiosity, p.curiosity * .65 + energy / 4 + (last.object !== objectAt(place) ? 28 : 0)
      - (last.intent === "investigate" ? 40 : 0) - stim / 5),
    playfulness: blend(d.playfulness, p.playfulness * .45 + mood * .2 + energy * .2 + m.play * 3 - stim / 2),
    exploration: blend(d.exploration, p.curiosity * .38 + energy * .25 + m.explore * 3 + (preferred ? 14 : 0)
      + (r === "explore" ? 25 : 0) - stim / 4),
    rest: blend(d.rest, fatigue * .75 + stim / 3 + (place.light === "moonlight" ? 14 : 0) - p.energy / 8),
    affection: blend(d.affection, p.affection * .58 + m.gentle * 3 + (r === "gentle" ? 25 : 0) + (100 - mood) / 6),
    familiarity: blend(d.familiarity, 16 + familiar + (last.object === objectAt(place) ? 12 : 0)),
  };
}

// The director commits the result only if the ambient cue wins arbitration.
export function decide(last: Instinct, input: Input, motif = true): Instinct {
  const { signature:s, index:i, memory, recent, mode, place } = input;
  const traits = signatureOf(s);
  const object = objectAt(place);
  const d = integrate(last, input, object === traits.object);
  const tired = input.resting || input.energy < 40;
  const subdued = mode === "calm" || input.mood < 35;
  const best = favourite(memory);
  const side: 1 | -1 = (motif ? s.intersections[i % 60] < 5 : sampleMath(s.seed+1,i)<.5) ? -1 : 1;
  const cycle = motif ? s.intersections[i % 60] : Math.floor(sampleMath(s.seed+2,i)*10);
  const roll = sampleMath(s.seed, i+403);
  const willingness = d.curiosity + d.familiarity / 4 + (recent === "explore" ? 24 : 0);
  const episode = last.intent === "play" || last.intent === "ritual";
  let intent: Intent;
  if (tired) intent = "rest";
  else if (last.mood === "resting") intent = "watch";
  else if (d.stimulation >= 69 || d.comfort < 24 || d.rest > 64) intent = "retreat";
  else if (episode || last.quietTurns > 0 || subdued) intent = roll < .68 ? "watch" : "stretch";
  else if (last.intent === "approach" && last.object === object) intent = "investigate";
  else if (last.intent === "investigate") intent = "retreat";
  else if (last.object !== object && willingness < traits.caution) intent = "watch";
  else if (mode === "dance" || recent === "play" || recent === "rhythm") intent = "play";
  else {
    const weights = [
      14 + d.rest / 2 + d.familiarity / 4,
      willingness < traits.caution ? 0 : 8 + d.exploration + (recent === "explore" ? 80 : 0),
      5 + d.playfulness * .7,
      best ? 8 + memory[best] * 2 + d.familiarity / 4 : 0,
      8 + d.affection / 2 + (recent === "gentle" ? 55 : 0),
    ];
    const options = ["watch","approach","play","ritual","stretch"] as const;
    intent = options[chooseWeighted(weights,roll)];
    if (intent === last.intent) intent = intent === "watch" ? "stretch" : "watch";
  }
  const focus = intent === "play" ? (mode === "dance" || recent === "rhythm" || best === "rhythm" ? "rhythm" : "play")
    : intent === "ritual" ? best : intent === "approach" || intent === "investigate" ? "explore" : "gentle";
  const result = nextMoment(last,{...input, mode:subdued ? "calm" : "playful",recent:focus});
  const direction = intent === "investigate" ? last.direction : side;
  const variants = {
    watch: ["curious","focus","stargazing"], approach: ["curious","explore","question"],
    investigate: [place.rain ? "splash" : object === "firefly" ? "stargazing" : "discovery","orbit","discovery"],
    retreat: ["peace","lotus","shimmer"], stretch: ["stretching","lotus","peace"],
  };
  let cue = result.expression;
  if (tired) cue = i%2 ? result.expression : traits.pose;
  else if (last.mood !== "resting") {
    if (intent === "ritual" && best) cue = rituals[best].reply;
    else if (intent !== "play" && intent !== "rest") cue = variants[intent][(traits.accent + i + cycle)%3];
  }
  if (cue === last.expression) cue = result.expression;
  const travel = intent === "approach" || intent === "investigate" ? direction * traits.stride
    : intent === "retreat" ? -last.direction * traits.stride : 0;
  return { ...result, object, drives:d, intent, direction, travel, expression:cue,
    mood: tired ? "resting" : intent === "watch" ? "watching" : result.mood,
    duration: result.duration + 24 * cycle,
    quietTurns: (intent === "play" || intent === "ritual" || d.stimulation >= 69) ? 1 : Math.max(0,last.quietTurns-1) };
}
