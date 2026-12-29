// Dream laboratory simulation.
//
// Rebuilt from Tom's compiled offline "Dream laboratory" build (the only copy of
// it; no source exists in this repo). Behaviour is kept identical to that build:
// the same group number always produces the same three creatures and the same
// choices. Only the names and structure were changed to make the rules readable.
// The seeded sampler is the existing Moss60 `sampleMath`, which uses identical
// constants to the original build's sampler.
import { sampleMath } from "@/lib/moss60/living/core";

const TAU = 2 * Math.PI;

export const GROUP_COUNT = 64;
/** The pool advances in fixed steps, 30 per second, independent of frame rate. */
export const TICKS_PER_SECOND = 30;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** Clamp to [min, max]; a non-finite value falls back to min. */
function clamp(value: number, min = 0, max = 1): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

/** Move `current` a fraction of the way towards `target`, like a smooth fade. */
function approach(current: number, target: number, dt: number, timeConstant: number): number {
  return clamp(current + (target - current) * (1 - Math.exp(-dt / timeConstant)));
}

/** Turn a 0-100 trait or meter into 0-1. */
const fromPercent = (value: number) => clamp(value / 100);

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

// ---------------------------------------------------------------------------
// Choices: what a creature can decide to do on its turn
// ---------------------------------------------------------------------------

export type Intent = "watch" | "investigate" | "play" | "echo" | "settle" | "share";

const INTENTS: readonly Intent[] = ["watch", "investigate", "play", "echo", "settle", "share"];

export type Reason =
  | "strongest drive"
  | "quiet or recovery"
  | "leaving a repeated pattern"
  | "returning pattern"
  | "unfinished discovery"
  | "recent rhythm";

type IntentScores = Record<Intent, number>;

const zeroScores = (): IntentScores => ({
  watch: 0,
  investigate: 0,
  play: 0,
  echo: 0,
  settle: 0,
  share: 0,
});

/** Pose names the original build picked for each intent (kept for parity). */
const POSES: Record<Intent, string[]> = {
  watch: ["curious", "focus", "stargazing", "think", "question"],
  investigate: ["social-inspect", "explore", "discovery", "orbit", "experiment"],
  play: ["social-wag", "cheeky", "stretching", "wink", "dance", "zoomies"],
  echo: ["social-echo", "resonance", "spiral", "mirror-eight"],
  settle: ["social-settle", "lotus", "peace", "shimmer", "moonbeam"],
  share: ["social-bow", "high-five", "shimmer", "hello", "welcome"],
};

type InterestKey = "hello" | "play" | "discover" | "quiet" | "rhythm" | "light" | "stone" | "seed";

/** Remembered interest counts. The pool never passes any, so these stay zero there. */
const NO_INTERESTS: Readonly<Record<InterestKey, number>> = Object.freeze({
  hello: 0,
  play: 0,
  discover: 0,
  quiet: 0,
  rhythm: 0,
  light: 0,
  stone: 0,
  seed: 0,
});

function interestFor(signal: string): InterestKey | undefined {
  switch (signal) {
    case "tap":
    case "hello":
      return "hello";
    case "play":
    case "double-tap":
      return "play";
    case "stroke":
    case "hold":
    case "quiet":
      return "quiet";
    case "discover":
    case "shape":
      return "discover";
    case "light":
    case "seed":
    case "rhythm":
    case "stone":
      return signal;
  }
  return undefined;
}

// Weights for the running "mood" values (each 0-1) that feed the intent scores.
const MOOD = {
  novelty: { base: 0.28, surprise: 0.48, newSignal: 0.42, repetition: 0.25, time: 1.4 },
  familiarity: { repetition: 0.45, interest: 0.55, loyalty: 0.15, time: 3.1 },
  fatigue: { lowEnergy: 0.86, effort: 0.65, time: 3.8 },
  arousal: { base: 0.12, pace: 0.29, strength: 0.33, swipe: 0.52, cadence: 0.22, calming: 0.32, fatigue: 0.18, time: 1.75 },
  confidence: { base: 0.24, autonomy: 0.25, familiarity: 0.38, mood: 0.28, swipe: 0.5, time: 3.4 },
  valence: { mood: 0.7, familiarity: 0.22, calming: 0.22, swipe: 0.26, base: 0.1, time: 3 },
  curiosity: { trait: 0.54, novelty: 0.47, energy: 0.23, fatigue: 0.24, time: 2.3 },
  playfulness: { trait: 0.48, valence: 0.27, arousal: 0.38, fatigue: 0.41, time: 2.2 },
  receptivity: { social: 0.46, affection: 0.23, confidence: 0.29, familiarity: 0.17, effort: 0.34, time: 2.8 },
  interest: { curiosity: 0.42, objectNearby: 0.25, novelty: 0.3, remembered: 0.28, time: 1.6 },
} as const;

// Weights for scoring each intent. The intent with the highest score wins,
// unless the creature needs to settle (see "quiet or recovery").
const SCORE = {
  watch: { base: 0.34, lowConfidence: 0.28, steadiness: 0.13, swipe: 0.45, phase: 0.11 },
  investigate: { curiosity: 0.41, interest: 0.44, unfinished: 0.32, objectNearby: 0.24, surprise: 0.16, phase: 0.12, remembered: 65 },
  play: { playfulness: 0.7, energy: 0.16, phase: 0.13, remembered: 56, invited: 0.35 },
  echo: { base: 0.14, receptivity: 0.26, cadence: 0.68, returning: 0.56, partner: 0.22, remembered: 65 },
  settle: { base: 0.12, fatigue: 0.54, effort: 0.47, lowValence: 0.14, calming: 0.45, remembered: 68 },
  share: { base: 0.11, receptivity: 0.59, familiarity: 0.23, partner: 0.18, greeting: 0.34, remembered: 62 },
} as const;

/** Inhibition: after an intent is chosen it is held back a little next turn, fading over ~7.5 turns. */
const INHIBITION_FADE_TURNS = 7.5;
const INHIBITION_WEIGHT = 0.68;
const INHIBITION_AFTER_CHOICE = 0.78;

/** Anti-repetition: penalty applied to the intent that starts a repeating cycle. */
const CYCLE_PENALTY = 0.25;
const CYCLE_MIN_PERIOD = 2;
const CYCLE_MAX_PERIOD = 6;
const CYCLE_HISTORY = 18;

export interface BrainInput {
  dt: number;
  energy: number;
  mood: number;
  signal?: string;
  strength?: number;
  stimulation?: number;
  ambient?: boolean;
  mode?: string;
  x?: number;
  y?: number;
  memory?: Record<InterestKey, number>;
  object?: InterestKey;
}

interface Affect {
  valence: number;
  arousal: number;
  novelty: number;
  confidence: number;
  curiosity: number;
  playfulness: number;
  fatigue: number;
  receptivity: number;
  familiarity: number;
  interest: number;
}

/** What one creature remembers between turns. */
interface BrainMemory {
  affect: Affect;
  x: number;
  y: number;
  turn: number;
  phase: number;
  effort: number;
  pulse: number;
  objectPull: number;
  partner: number;
  last: string;
  before: string;
  lastCue: string;
  penultimateCue: string;
  ownTurns: Intent[];
  repetition: number;
  inhibition: IntentScores;
  forecast: Record<string, string>;
}

function freshMemory(): BrainMemory {
  return {
    affect: {
      valence: 0.55,
      arousal: 0.29,
      novelty: 0.55,
      confidence: 0.4,
      curiosity: 0.56,
      playfulness: 0.45,
      fatigue: 0.16,
      receptivity: 0.5,
      familiarity: 0.1,
      interest: 0.48,
    },
    x: 0,
    y: 0,
    turn: 0,
    phase: 0,
    effort: 0,
    pulse: 0,
    objectPull: 0,
    partner: 0,
    last: "still",
    before: "still",
    lastCue: "",
    penultimateCue: "",
    ownTurns: [],
    repetition: 0,
    inhibition: zeroScores(),
    forecast: {},
  };
}

export interface PersonalityInput {
  curiosity: number;
  energy: number;
  playfulness: number;
  affection: number;
  loyalty: number;
  independence: number;
  discipline: number;
  social: number;
}

/**
 * Look for a repeating cycle in the creature's recent choices (periods 2-6).
 * Returns the intent that would come next if the cycle continued, so it can be
 * scored down and the creature leaves the loop.
 */
function repeatedCycleNext(history: readonly Intent[]): Intent | undefined {
  for (let period = CYCLE_MIN_PERIOD; period <= CYCLE_MAX_PERIOD; period++) {
    const start = history.length - Math.max(12, period * 3);
    if (start < 0) break;
    let cursor = start + period;
    while (cursor < history.length && history[cursor] === history[cursor - period]) cursor++;
    if (cursor === history.length) return history[cursor - period];
  }
  return undefined;
}

/**
 * One creature's decision maker. `propose` scores the options without changing
 * memory; the returned choice only takes effect when `commit` is called.
 */
function createBrain(seedInput: number, traits: PersonalityInput) {
  const seed = seedInput >>> 0;
  const disposition = {
    curiosity: fromPercent(traits.curiosity),
    pace: fromPercent(traits.energy),
    play: fromPercent(traits.playfulness),
    social: fromPercent(traits.social),
    affection: fromPercent(traits.affection),
    steadiness: fromPercent(traits.discipline),
    autonomy: fromPercent(traits.independence),
    loyalty: fromPercent(traits.loyalty),
    resonance: 0.74 + sampleMath(seed, 191) * 0.49,
    handedness: sampleMath(seed, 192) < 0.5 ? -1 : 1,
  };
  const d = disposition;
  let memory = freshMemory();

  function propose(input: BrainInput) {
    const previous = memory;
    const m = previous.affect;
    const dt = clamp(input.dt, 0.016, 10);
    const turn = (previous.turn + 1) % 1e6;
    const signal = input.signal ?? "still";
    const energy = fromPercent(input.energy);
    const mood = fromPercent(input.mood);

    // Classify the incoming signal.
    const calming = ["space", "quiet", "release", "hold", "stroke"].includes(signal);
    const deliberate = !input.ambient && signal !== "still" && signal !== "beat";
    const objectNearby = ["seed", "stone", "light", "rain", "discover"].includes(signal);
    const rhythmic = signal === "rhythm" || signal === "beat" || signal === "shape";
    const greeting = ["hello", "tap", "peer", "double-tap", "play"].includes(signal);
    const swipe = signal === "swipe" ? clamp(input.strength ?? 0.6) : 0;
    const strength = clamp(input.strength ?? (deliberate ? 0.55 : 0.18));

    const interests = input.memory ?? NO_INTERESTS;
    const remembered = interests[interestFor(signal) ?? input.object ?? "discover"] / 12;

    // Habituation: the same signal again and again counts for less.
    const repetition = previous.last === signal ? clamp(previous.repetition * 0.81 + 0.24) : 0;
    // Surprise: the signal that followed the last one last time was different.
    const expected = previous.forecast[previous.last];
    const surprise = expected && expected !== signal ? 0.57 : 0;
    // Returning pattern (A, B, A): the signal before last has come back.
    const returningPattern =
      previous.before === signal && previous.last !== signal && previous.turn >= 2 && deliberate;
    // Cadence: a fading pulse that grows with each rhythmic signal.
    const cadence = clamp(previous.pulse * Math.exp(-dt / 4.8) + (rhythmic ? 0.8 : 0));
    // Unfinished discovery: a fading pull back to an object not yet explored.
    const unfinished = previous.objectPull * Math.exp(-dt / 8);
    const partnerPull = previous.partner * Math.exp(-dt / 6);
    const effort = previous.effort * Math.exp(-dt / (5 + 4 * (1 - d.pace)));
    // A seeded phase value that gives each turn a little variation.
    const phaseNoise = Math.floor(sampleMath(seed, turn) * 10) / 9;
    const phase =
      (previous.phase + TAU * dt * (0.046 + d.pace * 0.028) * d.resonance + phaseNoise * 0.37) % TAU;
    const signalChanged = signal !== previous.last;

    // Update the running mood values towards their targets.
    const novelty = approach(
      m.novelty,
      MOOD.novelty.base + MOOD.novelty.surprise * surprise + (signalChanged ? MOOD.novelty.newSignal : 0) - MOOD.novelty.repetition * repetition,
      dt + 0.18,
      MOOD.novelty.time,
    );
    const familiarity = approach(
      m.familiarity,
      MOOD.familiarity.repetition * repetition + MOOD.familiarity.interest * remembered + MOOD.familiarity.loyalty * d.loyalty,
      dt + 0.12,
      MOOD.familiarity.time,
    );
    const fatigue = approach(
      m.fatigue,
      MOOD.fatigue.lowEnergy * (1 - energy) + effort * MOOD.fatigue.effort,
      dt + 0.06,
      MOOD.fatigue.time,
    );
    const arousal = approach(
      m.arousal,
      MOOD.arousal.base +
        d.pace * MOOD.arousal.pace +
        MOOD.arousal.strength * strength +
        swipe * MOOD.arousal.swipe +
        MOOD.arousal.cadence * cadence -
        MOOD.arousal.calming * Number(calming) -
        MOOD.arousal.fatigue * fatigue,
      dt + 0.23,
      MOOD.arousal.time,
    );
    const confidence = approach(
      m.confidence,
      MOOD.confidence.base + d.autonomy * MOOD.confidence.autonomy + familiarity * MOOD.confidence.familiarity + mood * MOOD.confidence.mood - MOOD.confidence.swipe * swipe,
      dt + 0.18,
      MOOD.confidence.time,
    );
    const valence = approach(
      m.valence,
      mood * MOOD.valence.mood + familiarity * MOOD.valence.familiarity + MOOD.valence.calming * Number(calming) - MOOD.valence.swipe * swipe + MOOD.valence.base,
      dt + 0.1,
      MOOD.valence.time,
    );
    const curiosity = approach(
      m.curiosity,
      MOOD.curiosity.trait * d.curiosity + MOOD.curiosity.novelty * novelty + MOOD.curiosity.energy * energy - MOOD.curiosity.fatigue * fatigue,
      dt + 0.12,
      MOOD.curiosity.time,
    );
    const playfulness = approach(
      m.playfulness,
      MOOD.playfulness.trait * d.play + MOOD.playfulness.valence * valence + MOOD.playfulness.arousal * arousal - MOOD.playfulness.fatigue * fatigue,
      dt + 0.12,
      MOOD.playfulness.time,
    );
    const receptivity = approach(
      m.receptivity,
      MOOD.receptivity.social * d.social +
        MOOD.receptivity.affection * d.affection +
        MOOD.receptivity.confidence * confidence +
        MOOD.receptivity.familiarity * familiarity -
        MOOD.receptivity.effort * effort,
      dt + 0.1,
      MOOD.receptivity.time,
    );
    const interest = approach(
      m.interest,
      MOOD.interest.curiosity * curiosity + MOOD.interest.objectNearby * Number(objectNearby) + MOOD.interest.novelty * novelty + MOOD.interest.remembered * remembered,
      dt + 0.15,
      MOOD.interest.time,
    );
    const affect: Affect = {
      valence,
      arousal,
      novelty,
      confidence,
      curiosity,
      playfulness,
      fatigue,
      receptivity,
      familiarity,
      interest,
    };

    // Score each intent from traits, mood and recent history.
    const scores: IntentScores = {
      watch:
        SCORE.watch.base +
        SCORE.watch.lowConfidence * (1 - confidence) +
        SCORE.watch.steadiness * d.steadiness +
        swipe * SCORE.watch.swipe +
        SCORE.watch.phase * Math.cos(phase),
      investigate:
        SCORE.investigate.curiosity * curiosity +
        SCORE.investigate.interest * interest +
        SCORE.investigate.unfinished * unfinished +
        SCORE.investigate.objectNearby * Number(objectNearby) +
        SCORE.investigate.surprise * surprise +
        SCORE.investigate.phase * phaseNoise +
        interests.discover / SCORE.investigate.remembered,
      play:
        SCORE.play.playfulness * playfulness +
        SCORE.play.energy * energy +
        SCORE.play.phase * Math.sin(phase) +
        interests.play / SCORE.play.remembered +
        SCORE.play.invited * +(signal === "play" || signal === "double-tap" || input.mode === "dance"),
      echo:
        SCORE.echo.base +
        SCORE.echo.receptivity * receptivity +
        SCORE.echo.cadence * cadence +
        SCORE.echo.returning * Number(returningPattern) +
        SCORE.echo.partner * partnerPull +
        interests.rhythm / SCORE.echo.remembered,
      settle:
        SCORE.settle.base +
        SCORE.settle.fatigue * fatigue +
        SCORE.settle.effort * effort +
        SCORE.settle.lowValence * (1 - valence) +
        SCORE.settle.calming * Number(calming) +
        interests.quiet / SCORE.settle.remembered,
      share:
        SCORE.share.base +
        SCORE.share.receptivity * receptivity +
        SCORE.share.familiarity * familiarity +
        SCORE.share.partner * partnerPull +
        SCORE.share.greeting * Number(greeting) +
        interests.hello / SCORE.share.remembered,
    };

    // Inhibition: recently chosen intents are held back, so choices vary.
    const inhibition = zeroScores();
    for (const intent of INTENTS) {
      inhibition[intent] = previous.inhibition[intent] * Math.exp(-dt / INHIBITION_FADE_TURNS);
      scores[intent] -= inhibition[intent] * INHIBITION_WEIGHT;
    }

    // Quiet or recovery: calming signals, low energy, low mood or calm mode force "settle".
    const needsRest =
      calming ||
      fromPercent(input.stimulation ?? 0) >= 0.68 ||
      energy < 0.4 ||
      mood < 0.35 ||
      input.mode === "calm";

    // Anti-repetition: if recent choices loop, penalise the intent that continues the loop.
    let cycleNext: Intent | undefined;
    if (!needsRest && signal === "still") {
      cycleNext = repeatedCycleNext(previous.ownTurns);
      if (cycleNext) scores[cycleNext] -= CYCLE_PENALTY;
    }

    const chosen: Intent = needsRest
      ? "settle"
      : INTENTS.reduce((best, intent) => (scores[best] >= scores[intent] ? best : intent));
    inhibition[chosen] = clamp(inhibition[chosen] + INHIBITION_AFTER_CHOICE);

    // Where the creature leans, and how lively its motion is.
    const side = Math.sin(phase + phaseNoise * 0.85) * d.handedness < 0 ? -1 : 1;
    const keepLooking = deliberate ? 0.16 : 0.44;
    const leanX = clamp(input.x ?? side * (0.26 + 0.53 * phaseNoise), -1, 1);
    const leanY = clamp(input.y ?? 0.56 * Math.cos(phase * 2), -1, 1);
    const x = leanX * (1 - keepLooking) + previous.x * keepLooking;
    const y = leanY * (1 - keepLooking) + previous.y * keepLooking;
    const tempo = clamp(0.86 + arousal * 0.35 + 0.13 * phaseNoise + 0.14 * cadence - 0.28 * fatigue, 0.7, 1.4);
    const pose = {
      seed,
      turn,
      intent: chosen,
      x,
      y,
      arousal,
      confidence,
      valence,
      fatigue,
      familiarity,
      phase,
      tempo,
      side,
    };

    // Pick a pose name, avoiding the last two used.
    const candidates = POSES[chosen].filter((name) => name !== previous.lastCue && name !== previous.penultimateCue);
    const expression =
      candidates[
        Math.floor(clamp(0.47 * phaseNoise + 0.26 * (1 + Math.sin(phase)), 0, 0.999) * candidates.length)
      ];

    // Explain the choice, in priority order.
    const reason: Reason = needsRest
      ? "quiet or recovery"
      : cycleNext && cycleNext !== chosen && scores[cycleNext] + CYCLE_PENALTY > scores[chosen]
        ? "leaving a repeated pattern"
        : chosen === "echo" && returningPattern
          ? "returning pattern"
          : chosen === "investigate" && unfinished > 0.25
            ? "unfinished discovery"
            : chosen === "echo" && cadence > 0.25
              ? "recent rhythm"
              : "strongest drive";

    const nextMemory: Omit<BrainMemory, "lastCue"> & { lastCue: string } = {
      ownTurns: [...previous.ownTurns.slice(-(CYCLE_HISTORY - 1)), chosen],
      affect,
      x,
      y,
      turn,
      phase,
      inhibition,
      repetition,
      pulse: chosen === "echo" ? cadence * 0.36 : cadence,
      effort: clamp(
        effort + (chosen === "play" || chosen === "echo" ? 0.64 : chosen === "settle" ? -0.4 : 0.04),
      ),
      objectPull: chosen === "investigate" ? 0 : objectNearby ? 1 : unfinished,
      partner: chosen === "share" || chosen === "echo" ? 0 : greeting ? 1 : partnerPull,
      last: signal,
      before: previous.last,
      forecast: { ...previous.forecast, [previous.last]: signal },
      lastCue: expression,
      penultimateCue: previous.lastCue,
    };

    return {
      intent: chosen,
      pose,
      affect,
      scores,
      expression,
      signal,
      familiar: remembered,
      surprise,
      refrain: returningPattern,
      cadence,
      reason,
      commit(cue = expression) {
        // Only commit if no newer choice has been committed since this one was proposed.
        if (previous !== memory) return false;
        memory = { ...nextMemory, lastCue: cue };
        return true;
      },
    };
  }

  return {
    disposition,
    propose,
    reset() {
      memory = freshMemory();
    },
    step(input: BrainInput) {
      const choice = propose(input);
      choice.commit();
      return choice;
    },
  };
}

export type Brain = ReturnType<typeof createBrain>;
export type Choice = ReturnType<Brain["step"]>;

// ---------------------------------------------------------------------------
// The pool: three creatures and the things dropped into the water
// ---------------------------------------------------------------------------

export type ObjectKind = "seed" | "light" | "stone";
export type PlaceKind = ObjectKind | "rain";

export interface PoolObject {
  x: number;
  y: number;
  born: number;
  kind: ObjectKind;
  /** Bit mask of creatures that have reached this object (bit 0, 1, 2). All three = 7. */
  visitors: number;
}

interface Ripple {
  x: number;
  y: number;
  born: number;
}

export interface Creature {
  index: number;
  brain: Brain;
  choice: Choice;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gazeX: number;
  gazeY: number;
  wake: number;
  phase: number;
  pace: number;
  sociability: number;
  flavour: number;
  target: { x: number; y: number };
  response: boolean;
  lastPeer: number;
}

export interface DreamWorld {
  seed: number;
  school: Creature[];
  objects: PoolObject[];
  frame: number;
  rain: boolean;
  blooms: number;
  echoes: number;
  meetings: number;
  bloom: Ripple;
  ripple: Ripple;
}

const ALL_VISITORS = 0b111;
const START_X = [0, -0.57, 0.57];
const START_Y = [0.42, -0.1, 0.04];

/**
 * Create creature `index`. Creature 0 uses the group's own seed and traits;
 * creatures 1 and 2 get their own seed and traits derived from the group seed.
 */
function createCreature(groupSeedValue: number, traits: PersonalityInput, index: number): Creature {
  const seed = index ? Math.floor(sampleMath(groupSeedValue, 20 + index) * 4294967296) : groupSeedValue;
  const own: PersonalityInput = index
    ? {
        ...traits,
        energy: sampleMath(seed, 1) * 100,
        curiosity: sampleMath(seed, 2) * 100,
        playfulness: sampleMath(seed, 3) * 100,
        social: sampleMath(seed, 4) * 100,
        independence: sampleMath(seed, 5) * 100,
      }
    : traits;
  const brain = createBrain(seed, own);
  const choice = brain.step({ dt: 1, energy: 80, mood: 70, signal: "light" });
  return {
    index,
    brain,
    choice,
    x: START_X[index],
    y: START_Y[index],
    vx: 0,
    vy: 0,
    gazeX: 0,
    gazeY: 0,
    wake: 0,
    phase: TAU * sampleMath(seed, 7),
    pace: 2 + 0.7 * sampleMath(seed, 9),
    sociability: 0.35 + own.social * 0.006,
    flavour: sampleMath(seed, 11),
    target: { x: 0, y: 0 },
    response: false,
    lastPeer: -1e3,
  };
}

export function createWorld(seed: number, traits: PersonalityInput): DreamWorld {
  return {
    seed,
    school: [0, 1, 2].map((index) => createCreature(seed, traits, index)),
    objects: [{ x: 0.12, y: -0.03, born: 0, kind: "seed", visitors: 0 }],
    frame: 0,
    rain: false,
    blooms: 0,
    echoes: 0,
    meetings: 0,
    bloom: { x: 0, y: 0, born: -1e3 },
    ripple: { x: 0, y: 0, born: -1e3 },
  };
}

/** Drop an item into the pool. Rain toggles instead. At most six objects stay in the water. */
export function placeItem(world: DreamWorld, kind: PlaceKind, x: number, y: number): void {
  if (kind === "rain") {
    world.rain = !world.rain;
    return;
  }
  const at = { x: clamp(x, -0.92, 0.92), y: clamp(y, -0.92, 0.92) };
  world.ripple = { ...at, born: world.frame };
  if (world.objects.length === 6) world.objects.shift();
  world.objects.push({ ...at, born: world.frame, kind, visitors: 0 });
}

/** Nearest other creature. */
function nearestPeer(world: DreamWorld, creature: Creature): Creature {
  let nearest = world.school[(creature.index + 1) % 3];
  for (const other of world.school) {
    if (other !== creature && distance(creature, other) < distance(creature, nearest)) nearest = other;
  }
  return nearest;
}

/** How attractive an object is: closer, newer and not yet visited by this creature wins. */
function objectCost(world: DreamWorld, creature: Creature, object: PoolObject): number {
  return (
    distance(creature, object) +
    (world.frame - object.born) / 700 +
    (object.visitors & (1 << creature.index) ? 0.9 : 0)
  );
}

/** One decision for one creature: read what is nearby, choose, then pick a target to swim to. */
function decide(world: DreamWorld, creature: Creature, seconds: number, peerEchoes: boolean): void {
  const peer = nearestPeer(world, creature);
  const peerNear = distance(creature, peer) < 0.78;

  let focus: PoolObject | undefined;
  for (const object of world.objects) {
    if (!focus || objectCost(world, creature, object) < objectCost(world, creature, focus)) focus = object;
  }

  // Echo a nearby peer that just pulsed, if echoes are on.
  const echoPeer = peerEchoes && peerNear && world.frame - peer.lastPeer < 29 && !peer.response;
  const aim = focus ?? peer;
  const signal = echoPeer ? "rhythm" : (focus?.kind ?? (world.rain ? "rain" : peerNear ? "peer" : "still"));

  creature.choice = creature.brain.step({
    dt: 1,
    energy: 63 + 20 * Math.sin(seconds * 0.12 + creature.index),
    mood: world.rain ? 56 : 78,
    signal,
    x: clamp(aim.x - creature.x, -1, 1),
    y: clamp(aim.y - creature.y, -1, 1),
    strength: peerNear ? 0.7 : 0.45,
  });

  const { intent, pose } = creature.choice;
  const offset = creature.phase + (pose.side * creature.index * TAU) / 3;
  const wanderX = 0.72 * Math.sin(0.48 * seconds + creature.flavour * TAU + creature.index);
  const wanderY = 0.18 + 0.4 * Math.sin(0.31 * seconds + pose.phase + creature.index);

  if (focus?.kind === "stone") {
    // Circle a stone rather than sit on it.
    const angle = Math.atan2(creature.y - focus.y, creature.x - focus.x);
    const radius = world.rain && intent === "settle" ? 0.24 : 0.63;
    creature.target = { x: focus.x + radius * Math.cos(angle), y: focus.y + radius * Math.sin(angle) };
  } else if (intent === "settle") {
    creature.target = { x: creature.x * 0.85, y: 0.58 };
  } else if (focus && !(focus.visitors & (1 << creature.index))) {
    const radius = intent === "watch" ? 0.23 : 0.09;
    creature.target = { x: focus.x + radius * Math.sin(offset), y: focus.y + radius * Math.cos(offset) };
  } else if (intent === "share" || intent === "echo" || echoPeer) {
    creature.target = { x: peer.x + Math.cos(offset) * 0.38, y: peer.y + Math.sin(offset) * 0.38 };
  } else {
    creature.target = { x: wanderX, y: wanderY };
  }
  creature.target.x = clamp(creature.target.x, -0.78, 0.78);
  creature.target.y = clamp(creature.target.y, -0.28, 0.66);
}

const AMBIENT_DROP_EVERY = 285;
const SEED_LIFETIME = 340;
const OTHER_LIFETIME = 530;
const VISIT_RADIUS = 0.235;
const PERSONAL_SPACE = 0.295;

/** Advance the pool by one fixed step (1/30 s). */
export function tickWorld(world: DreamWorld, peerEchoes = true): void {
  world.frame++;
  const seconds = world.frame / TICKS_PER_SECOND;

  // Now and then the pool drops a seed or light of its own, if nothing new is around.
  if (world.frame % AMBIENT_DROP_EVERY === 0 && !world.objects.some((o) => world.frame - o.born < 210)) {
    const drop = world.frame / AMBIENT_DROP_EVERY;
    placeItem(
      world,
      drop % 3 ? "seed" : "light",
      sampleMath(world.seed, drop + 400) * 1.25 - 0.625,
      0.08 + 0.35 * sampleMath(world.seed, drop + 800),
    );
  }

  // Age objects, drift them, and record visits. A seed visited by all three blooms into light.
  for (let i = world.objects.length - 1; i >= 0; --i) {
    const object = world.objects[i];
    if (world.frame - object.born > (object.kind === "seed" ? SEED_LIFETIME : OTHER_LIFETIME)) {
      world.objects.splice(i, 1);
      continue;
    }
    const restY = object.kind === "stone" ? 0.74 : object.kind === "seed" ? 0.28 : -0.08;
    object.y += (restY - object.y) * (object.kind === "stone" ? 0.06 : 0.016);
    if (object.kind === "light") {
      object.x = clamp(object.x + 0.004 * Math.cos(seconds + i), -0.85, 0.85);
    }
    if (object.kind !== "stone") {
      for (const creature of world.school) {
        if (distance(creature, object) < VISIT_RADIUS && !(object.visitors & (1 << creature.index))) {
          object.visitors |= 1 << creature.index;
          creature.wake = 1;
          world.meetings++;
        }
      }
      if (object.kind === "seed" && object.visitors === ALL_VISITORS) {
        world.blooms++;
        world.bloom = { x: object.x, y: object.y, born: world.frame };
        object.kind = "light";
        object.born = world.frame;
      }
    }
  }

  // Each creature decides once a second, staggered by a third of a second.
  for (const creature of world.school) {
    if (world.frame === 1 || world.frame % TICKS_PER_SECOND === creature.index * 10) {
      decide(world, creature, seconds, peerEchoes);
    }
  }

  // Move each creature towards its target, with a gentle sway and peer coupling.
  for (const creature of world.school) {
    const { pose, intent } = creature.choice;
    let dx = creature.target.x - creature.x;
    let dy = creature.target.y - creature.y;
    let coupling = 0;
    creature.gazeX += 0.13 * (clamp(dx * 5, -1, 1) - creature.gazeX);
    creature.gazeY += 0.13 * (clamp(dy * 5, -1, 1) - creature.gazeY);

    for (const other of world.school) {
      if (creature === other) continue;
      const gap = Math.max(0.001, distance(creature, other));
      const push = (Math.max(0, 0.43 - gap) * 2.7) / gap;
      dx += (creature.x - other.x) * push;
      dy += (creature.y - other.y) * push;
      if (peerEchoes && gap < 0.92) {
        coupling += (1 - gap / 0.92) * Math.sin(other.phase - creature.phase);
        if (
          !other.response &&
          world.frame - other.lastPeer === 8 + creature.index * 2 &&
          world.frame - creature.lastPeer > 32
        ) {
          creature.wake = 1;
          creature.lastPeer = world.frame;
          creature.response = true;
          world.echoes++;
        }
      }
    }

    creature.phase += (creature.pace * pose.tempo + 0.29 * creature.sociability * coupling) / TICKS_PER_SECOND;
    if (creature.phase >= TAU) {
      creature.phase -= TAU;
      if (world.frame - creature.lastPeer > 38) {
        creature.wake = 0.7;
        creature.lastPeer = world.frame;
        creature.response = false;
      }
    }

    const pull = intent === "settle" ? 0.18 : 0.61 + pose.arousal * 0.65;
    const sway = intent === "play" ? 0.18 : 0.036;
    creature.vx += ((dx + sway * Math.cos(creature.phase)) * pull - creature.vx) * 0.104;
    creature.vy += ((dy + sway * Math.sin(creature.phase)) * pull - creature.vy) * 0.104;
    creature.x = clamp(creature.x + clamp(creature.vx, -0.58, 0.58) / TICKS_PER_SECOND, -0.8, 0.8);
    creature.y = clamp(creature.y + clamp(creature.vy, -0.58, 0.58) / TICKS_PER_SECOND, -0.29, 0.68);
    creature.wake *= 0.91;
  }

  // Separate overlapping creatures so they keep their personal space.
  for (let pass = 0; pass < 3; ++pass) {
    for (const a of world.school) {
      for (const b of world.school) {
        if (b.index <= a.index) continue;
        const gap = distance(a, b);
        if (gap >= PERSONAL_SPACE) continue;
        const nx = gap ? (a.x - b.x) / gap : 1;
        const ny = gap ? (a.y - b.y) / gap : 0;
        const shift = (PERSONAL_SPACE - gap) * 0.5;
        a.x = clamp(a.x + nx * shift, -0.8, 0.8);
        b.x = clamp(b.x - nx * shift, -0.8, 0.8);
        a.y = clamp(a.y + ny * shift, -0.29, 0.68);
        b.y = clamp(b.y - ny * shift, -0.29, 0.68);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Groups
// ---------------------------------------------------------------------------

/** Seed for group number 1-64. */
export function groupSeed(group: number): number {
  return Math.floor(4294967296 * sampleMath(group, 44));
}

export interface GroupPersonality extends PersonalityInput {
  quirks: string[];
  temperament: string;
}

/** Starting traits (0-100) for a group number. */
export function groupPersonality(group: number): GroupPersonality {
  const seed = groupSeed(group);
  const trait = (n: number) => Math.round(100 * sampleMath(seed, n));
  return {
    curiosity: trait(1),
    energy: trait(2),
    playfulness: trait(3),
    affection: trait(4),
    loyalty: trait(5),
    independence: trait(6),
    discipline: trait(7),
    social: trait(8),
    quirks: [],
    temperament: "",
  };
}

export function createGroupWorld(group: number): DreamWorld {
  return createWorld(groupSeed(group), groupPersonality(group));
}

/** Reset in place so the canvas keeps drawing the same world object. */
export function resetWorld(world: DreamWorld, group: number): void {
  Object.assign(world, createGroupWorld(group));
}
