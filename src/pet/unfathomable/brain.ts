import type { PersonalityTraits } from "@/genome/types";
import { sampleMath, TAU, type MathSignature } from "@/lib/moss60/living/core";
import type { SocialSignal } from "../alive/social";
import { blankMemory, type Memory } from "./memory";

export const intents = ["watch", "investigate", "play", "echo", "settle", "share"] as const;
export type Intent = typeof intents[number];
export type Signal = SocialSignal | "light" | "stone" | "seed" | "rain" | "peer" | "still" | "hover" | "shape" | "beat";
export type MotorPlan = {
  seed: number; turn: number; intent: Intent; x: number; y: number;
  arousal: number; confidence: number; valence: number; fatigue: number;
  familiarity: number; phase: number; tempo: number; side: 1 | -1;
};
export type Input = {
  dt: number; energy: number; mood: number; signal?: Signal; x?: number; y?: number;
  strength?: number; mode?: "calm" | "playful" | "dance"; memory?: Memory | null;
  object?: "light" | "seed" | "rain"; ambient?: boolean; stimulation?: number;
};
export const mechanisms = ["forecast", "inhibition", "revisit", "effort", "cadence",
  "attention", "phase", "exchange", "habituation", "interests", "refrain", "contrast"] as const;
export type Mechanism = typeof mechanisms[number];
const limit = (n: number, lo = 0, hi = 1) => Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
const smooth = (before: number, goal: number, dt: number, seconds: number) =>
  limit(before + (goal - before) * (1 - Math.exp(-dt / seconds)));
const scale = (n: number) => limit(n / 100);
const zero = () => ({ watch: 0, investigate: 0, play: 0, echo: 0, settle: 0, share: 0 });
const library: Record<Intent, readonly string[]> = {
  watch: ["curious", "focus", "stargazing", "think", "question"],
  investigate: ["social-inspect", "explore", "discovery", "orbit", "experiment"],
  play: ["social-wag", "cheeky", "stretching", "wink", "dance", "zoomies"],
  echo: ["social-echo", "resonance", "spiral", "mirror-eight"],
  settle: ["social-settle", "lotus", "peace", "shimmer", "moonbeam"],
  share: ["social-bow", "high-five", "shimmer", "hello", "welcome"],
};
export function interestOf(s: Signal): keyof Memory | undefined {
  switch (s) {
    case "tap": case "hello": return "hello";
    case "play": case "double-tap": return "play";
    case "stroke": case "hold": case "quiet": return "quiet";
    case "discover": case "shape": return "discover";
    case "light": case "seed": case "rhythm": case "stone": return s;
  }
}

function initial() {
  return {
    affect: { valence: .55, arousal: .29, novelty: .55, confidence: .4, curiosity: .56,
      playfulness: .45, fatigue: .16, receptivity: .5, familiarity: .1, interest: .48 },
    x: 0, y: 0, turn: 0, phase: 0, effort: 0, pulse: 0, objectPull: 0, partner: 0,
    last: "still" as Signal, before: "still" as Signal, lastCue: "", penultimateCue: "",
    ownTurns: [] as Intent[], repetition: 0, inhibition: zero(), forecast: {} as Partial<Record<Signal, Signal>>,
  };
}
type State = ReturnType<typeof initial>;

// The only clock is active time supplied by the caller. A rejected proposal has no
// effects. The predictor stores one successor per category, never an input sequence.
export function createBrain(rawSeed: number, p: PersonalityTraits, signature?: MathSignature, omit?: Mechanism | "cycle") {
  const seed = rawSeed >>> 0;
  const enabled = (m: Mechanism | "cycle") => m !== omit;
  const disposition = {
    curiosity: scale(p.curiosity), pace: scale(p.energy), play: scale(p.playfulness),
    social: scale(p.social), affection: scale(p.affection), steadiness: scale(p.discipline),
    autonomy: scale(p.independence), loyalty: scale(p.loyalty),
    resonance: .74 + sampleMath(seed, 191) * .49, handedness: sampleMath(seed, 192) < .5 ? -1 : 1,
  };
  const d = disposition;
  let state = initial();
  function propose(input: Input) {
    const old = state;
    const prior = old.affect;
    const dt = limit(input.dt, .016, 10);
    const turn = (old.turn + 1) % 1_000_000;
    const s = input.signal ?? "still";
    const energy = scale(input.energy), mood = scale(input.mood);
    const gentle = ["space", "quiet", "release", "hold", "stroke"].includes(s);
    const directed = !input.ambient && s !== "still" && s !== "beat";
    const object = ["seed", "stone", "light", "rain", "discover"].includes(s);
    const beat = s === "rhythm" || s === "beat" || s === "shape";
    const partner = ["hello", "tap", "peer", "double-tap", "play"].includes(s);
    const jolt = s === "swipe" ? limit(input.strength ?? .6) : 0;
    const intensity = limit(input.strength ?? (directed ? .55 : .18));
    const m = enabled("interests") ? input.memory ?? blankMemory : blankMemory;
    const familiar = m[interestOf(s) ?? input.object ?? "discover"] / 12;
    const repetition = old.last === s && enabled("habituation") ? limit(old.repetition * .81 + .24) : 0;
    const predicted = old.forecast[old.last];
    const surprise = enabled("forecast") && predicted && predicted !== s ? .57 : 0;
    const refrain = enabled("refrain") && old.before === s && old.last !== s && old.turn >= 2 && directed;
    const cadence = enabled("cadence") ? limit(old.pulse * Math.exp(-dt / 4.8) + (beat ? .8 : 0)) : 0;
    const objectPull = enabled("revisit") ? old.objectPull * Math.exp(-dt / 8) : 0;
    const exchange = enabled("exchange") ? old.partner * Math.exp(-dt / 6) : 0;
    const effort = enabled("effort") ? old.effort * Math.exp(-dt / (5 + 4 * (1 - d.pace))) : 0;
    const tooth = enabled("phase") ? (signature?.intersections[(turn * 7) % 60] ?? Math.floor(sampleMath(seed, turn) * 10)) / 9 : .5;
    const phase = (old.phase + TAU * dt * (.046 + d.pace * .028) * d.resonance + tooth * .37) % TAU;
    const change = s !== old.last;
    const novelty = smooth(prior.novelty, .28 + .48 * surprise + (change ? .42 : 0) - .25 * repetition, dt + .18, 1.4);
    const familiarity = smooth(prior.familiarity, .45 * repetition + .55 * familiar + .15 * d.loyalty, dt + .12, 3.1);
    const fatigue = smooth(prior.fatigue, .86 * (1 - energy) + effort * .65, dt + .06, 3.8);
    const arousal = smooth(prior.arousal, .12 + d.pace * .29 + .33 * intensity + jolt * .52 +
      .22 * cadence - .32 * Number(gentle) - .18 * fatigue, dt + .23, 1.75);
    const confidence = smooth(prior.confidence, .24 + d.autonomy * .25 + familiarity * .38 + mood * .28 - .5 * jolt, dt + .18, 3.4);
    const valence = smooth(prior.valence, mood * .7 + familiarity * .22 + .22 * Number(gentle) - .26 * jolt + .1, dt + .1, 3);
    const curiosity = smooth(prior.curiosity, .54 * d.curiosity + .47 * novelty + .23 * energy - .24 * fatigue, dt + .12, 2.3);
    const playfulness = smooth(prior.playfulness, .48 * d.play + .27 * valence + .38 * arousal - .41 * fatigue, dt + .12, 2.2);
    const receptivity = smooth(prior.receptivity, .46 * d.social + .23 * d.affection + .29 * confidence + .17 * familiarity - .34 * effort, dt + .1, 2.8);
    const interest = smooth(prior.interest, .42 * curiosity + .25 * Number(object) + .3 * novelty + .28 * familiar, dt + .15, 1.6);
    const affect = { valence, arousal, novelty, confidence, curiosity, playfulness, fatigue, receptivity, familiarity, interest };
    // A diagonal step through MOSS60 offsets the priorities without rolling dice.
    const scores = {
      watch: .34 + .28 * (1 - confidence) + .13 * d.steadiness + jolt * .45 + .11 * Math.cos(phase),
      investigate: .41 * curiosity + .44 * interest + .32 * objectPull + .24 * Number(object) +
        .16 * surprise + .12 * tooth + m.discover / 65,
      play: .7 * playfulness + .16 * energy + .13 * Math.sin(phase) + m.play / 56 +
        .35 * Number(s === "play" || s === "double-tap" || input.mode === "dance"),
      echo: .14 + .26 * receptivity + .68 * cadence + .56 * Number(refrain) + .22 * exchange + m.rhythm / 65,
      settle: .12 + .54 * fatigue + .47 * effort + .14 * (1 - valence) + .45 * Number(gentle) + m.quiet / 68,
      share: .11 + .59 * receptivity + .23 * familiarity + .18 * exchange + .34 * Number(partner) + m.hello / 62,
    };
    const inhibition = zero();
    for (const key of intents) {
      inhibition[key] = enabled("inhibition") ? old.inhibition[key] * Math.exp(-dt / 7.5) : 0;
      scores[key] -= inhibition[key] * .68;
    }
    const sheltered = gentle || scale(input.stimulation ?? 0) >= .68 || energy < .4 || mood < .35 || input.mode === "calm";
    // A recurring sequence of the creature's own actions can spring a rut.
    // Let a close competitor win after three cycles. Strong drives, directed
    // exchanges and recovery still take precedence over variation.
    let cycle: Intent | undefined;
    if (!sheltered && enabled("cycle") && s === "still") {
      const history = old.ownTurns;
      for (let period = 2; period <= 6; period++) {
        const start = history.length - Math.max(12, period * 3);
        if (start < 0) break;
        let n = start + period;
        while (n < history.length && history[n] === history[n - period]) n++;
        if (n === history.length) {
          cycle = history[n - period];
          scores[cycle] -= .25;
          break;
        }
      }
    }
    const intent = sheltered ? "settle" : intents.reduce((a, b) => scores[a] >= scores[b] ? a : b);
    inhibition[intent] = limit(inhibition[intent] + .78);
    const side: 1 | -1 = Math.sin(phase + tooth * .85) * d.handedness < 0 ? -1 : 1;
    const inertia = enabled("attention") ? (directed ? .16 : .44) : 0;
    const aimX = limit(input.x ?? side * (.26 + .53 * tooth), -1, 1);
    const aimY = limit(input.y ?? .56 * Math.cos(phase * 2), -1, 1);
    const x = aimX * (1 - inertia) + old.x * inertia;
    const y = aimY * (1 - inertia) + old.y * inertia;
    const tempo = limit(.86 + arousal * .35 + .13 * tooth + .14 * cadence - .28 * fatigue, .7, 1.4);
    const pose: MotorPlan = { seed, turn, intent, x, y, arousal, confidence, valence, fatigue, familiarity, phase, tempo, side };
    const cues = library[intent];
    const choices = enabled("contrast") ? cues.filter(id => id !== old.lastCue && id !== old.penultimateCue) : cues;
    const expression = choices[Math.floor(limit(.47 * tooth + .26 * (1 + Math.sin(phase)), 0, .999) * choices.length)];
    const result = { intent, pose, affect, scores, expression, signal: s, familiar, surprise, refrain, cadence,
      reason: sheltered ? "quiet or recovery" :
        cycle && cycle !== intent && scores[cycle] + .25 > scores[intent] ? "leaving a repeated pattern" : intent === "echo" && refrain ? "returning pattern" :
        intent === "investigate" && objectPull > .25 ? "unfinished discovery" :
        intent === "echo" && cadence > .25 ? "recent rhythm" : "strongest drive" };
    const next: State = {
      ownTurns: [...old.ownTurns.slice(-17), intent],
      affect, x, y, turn, phase, inhibition, repetition, pulse: intent === "echo" ? cadence * .36 : cadence,
      effort: limit(effort + (intent === "play" || intent === "echo" ? .64 : intent === "settle" ? -.4 : .04)),
      objectPull: intent === "investigate" ? 0 : object ? 1 : objectPull,
      partner: intent === "share" || intent === "echo" ? 0 : partner ? 1 : exchange,
      last: s, before: old.last, forecast: { ...old.forecast, [old.last]: s },
      lastCue: expression, penultimateCue: old.lastCue,
    };
    return { ...result, commit(played = expression) {
      if (old !== state) return false;
      state = { ...next, lastCue: played };
      return true;
    } };
  }
  return { disposition, propose, reset() { state = initial(); }, step(input: Input) {
    const choice = propose(input);
    choice.commit();
    return choice;
  } };
}
export type Brain = ReturnType<typeof createBrain>;
export type Decision = ReturnType<Brain["step"]>;
