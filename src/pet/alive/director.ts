import type { Runtime, Stimulus } from "../unfathomable/runtime";
import { activityOf, type Activity } from "./genesis";
import { TAU, wave, type MathSignature } from "@/lib/moss60/living/core";
import type { Moss60Embodiment } from "@/lib/moss60/embodiment";
import type { PersonalityTraits } from "@/genome/types";
import type { PetForm } from "@/lib/petForms";
import { clamp, DEFAULT_SETTINGS, durationMs, getExpression } from "@/lib/expressions/studio";
import { sampleTake, TAKE_LIMIT_CUES, TAKE_LIMIT_MS, type CueSource, type PerformanceCue, type PerformanceSample, type PerformanceTake } from "@/lib/expressions/take";
import { MovementPriority } from "@/pet/movement/movementVocabulary";
import type { GreetingSide } from "./greetingHabit";
import { seededUnit } from "@/pet/movement/movementScheduler";
import { planSocialTurn, SOCIAL_START, type SocialAction, type SocialContext, type SocialReply } from "./social";

export type AliveMode = "playful" | "calm" | "dance";
export type Gesture = {
  kind: "hover" | "tap" | "double-tap" | "rhythm" | "hold" | "stroke" | "swipe" | "release";
  intensity: number;
  direction: -1 | 1;
  greetingSide?: GreetingSide;
  tapAt?: number;
  x?: number; y?: number;
};

export const CUE_PRIORITY: Record<CueSource, MovementPriority> = {
  ambient: MovementPriority.Attention,
  touch: MovementPriority.TouchReaction,
  learned: MovementPriority.AudioBeat,
  music: MovementPriority.AudioBeat,
  directed: MovementPriority.BigEmotion,
};

export function gestureExpression(gesture: Gesture, mode: AliveMode, personality: PersonalityTraits) {
  if (gesture.kind === "swipe") return gesture.intensity > .82 ? "surprised" : "curious";
  if (gesture.kind === "rhythm") return mode === "calm" ? "resonance" : "dance";
  if (gesture.kind === "double-tap") return personality.playfulness > 48 && mode !== "calm" ? "lol" : "happy";
  if (gesture.kind === "hold") return "focus";
  if (gesture.kind === "stroke") return personality.affection > 49 ? "love" : "peace";
  if (gesture.kind === "release") return "peace";
  return mode === "dance" ? "dance" : mode === "calm" ? "curious" : personality.social > 50 ? "hello" : "cheeky";
}

const idleRepertoires = {
  tired: ["sleepy", "yawn", "moonbeam", "goodnight"],
  calm: ["peace", "stargazing", "shimmer", "mandala"],
  dance: ["dance", "resonance", "spiral", "blue-streak"],
  curious: ["curious", "explore", "discovery", "question"],
  playful: ["stretching", "wink", "cheeky", "shimmer", "zoomies", "snake-energy"],
} as const;

export function idleExpression(seed: number, index: number, mode: AliveMode, tired: boolean, curiosity: number) {
  const pool = tired ? idleRepertoires.tired : mode === "calm" ? idleRepertoires.calm :
    mode === "dance" ? idleRepertoires.dance :
    seededUnit(seed, index, 17) < curiosity / 210 ? idleRepertoires.curious : idleRepertoires.playful;
  // Step through the pool from a per-pet offset so neighbouring picks vary.
  return pool[(Math.floor(seededUnit(seed, 0, 18) * pool.length) + index) % pool.length];
}

export function idleDelayMs(seed: number, index: number, mode: AliveMode) {
  const spread = seededUnit(seed, index, 7);
  return mode === "calm" ? 4500 + spread * 2200 : 2500 + spread * 1600;
}

const touchVariations: Partial<Record<Gesture["kind"], readonly string[]>> = {
  tap: ["wink", "high-five", "cheer"],
  "double-tap": ["happy", "lol", "wobbly"],
  rhythm: ["dance", "zoomies", "resonance"],
  stroke: ["shimmer", "best-friends", "hug"],
  swipe: ["spin-out", "blue-streak", "wobbly"],
};

type CueOptions = { stimulus?: Stimulus; travel?: number; source: CueSource; duration?: number; intensity?: number; direction?: -1 | 1; record?: boolean; replay?: Pick<PerformanceCue, "intensity" | "exaggeration"> };
type Clock = { now: () => number; request: (f: FrameRequestCallback) => number; cancel: (id: number) => void };
type DirectorConfig = {
  form: PetForm; personality: PersonalityTraits; seed: number;
  blocked: () => boolean; reduced: () => boolean; clock?: Clock;
  embodiment?: Moss60Embodiment;
  signature?: MathSignature;
  onActivity?: (activity: Activity) => void;
  learnedReply?: (activity: Activity) => string | undefined;
  onGreeting?: (side: GreetingSide) => void;
  runtime?: Runtime;
  socialContext?: () => SocialContext;
};
const clock: Clock = {
  now: () => performance.now(), request: callback => requestAnimationFrame(callback), cancel: id => cancelAnimationFrame(id),
};

/** Presentation-only channel. Subscribers wake only while a cue is changing. */
export function createDirector(config: DirectorConfig) {
  const timer = config.clock ?? clock;
  const travel = new WeakMap<PerformanceCue, number>();
  const timeline: PerformanceTake = { version: 1, form: config.form, cues: [] };
  const listeners = new Set<() => void>();
  const policyListeners = new Set<() => void>();
  const stageTapListeners = new Set<(at: number | null) => boolean>();
  let sample: PerformanceSample | null = null;
  let request = 0;
  let lastTick = -Infinity;
  let stillUntil = 0;
  let paused = false;
  let pendingPair = false;
  let mode: AliveMode = "playful";
  let intensity = 1;
  let exaggeration = .8;
  let recording: { start: number; cues: PerformanceCue[] } | null = null;
  let last: PerformanceCue | null = null;
  let lastLook = -Infinity;
  const gestures = new Map<Gesture["kind"], number>();
  let social = SOCIAL_START;
  let invitedTurn = -1;
  let lastInviteAt = -Infinity;
  const socialListeners = new Set<() => void>();
  function publishSocial(reply: SocialReply) {
    social = reply.next;
    for (const listener of socialListeners) listener();
  }

  function publish(next: PerformanceSample | null) {
    if (sample !== next) {
      sample = next;
      for (const listener of listeners) listener();
    }
  }

  function stop() {
    timer.cancel(request);
    request = 0;
    stillUntil = 0;
    timeline.cues = [];
    publish(null);
  }

  function tick(now: number) {
    request = 0;
    if (paused || config.blocked()) { stop(); return; }
    const reduced = config.reduced();
    if (reduced ? now >= stillUntil : !timeline.cues.some(cue => now < cue.at + cue.duration)) {
      stop();
      return;
    }
    if (now - lastTick >= 33 && (!reduced || sample?.cue !== timeline.cues.at(-1))) {
      lastTick = now;
      const pose = sampleTake(timeline, now, config.personality, config.seed, reduced,
        !reduced && !recording ? config.runtime?.compose : undefined);
      const signature = config.signature;
      if (pose && signature && !reduced && pose.cue.source === "ambient") {
        const phase = TAU * (now - pose.cue.at) / signature.periodMs;
        const sway = wave(signature.harmonics, phase);
        const breath = wave(signature.harmonics, phase + Math.PI / 2);
        const reach = (travel.get(pose.cue) ?? 0) * Math.sin(Math.PI * (now - pose.cue.at) / pose.cue.duration);
        publish({ ...pose, frame: {
          ...pose.frame,
          x: clamp(pose.frame.x + 7 * sway + reach, -40, 40),
          gazeX: clamp(pose.frame.gazeX + reach / 32, -1, 1),
          y: clamp(pose.frame.y + 6 * breath, -45, 34),
          squash: clamp(pose.frame.squash + .035 * breath, -.25, .25),
        } });
      } else {
        publish(pose);
      }
    }
    request = timer.request(tick);
  }

  function play(expressionId: string, options: CueOptions) {
    let expression = getExpression(expressionId);
    if (!expression || paused || config.blocked() || (recording && options.source === "ambient")) return false;
    const now = timer.now();
    // Give space is a temporary presentation boundary, never a care penalty.
    if (options.source === "ambient" && config.socialContext &&
        ((social.lastSignal === "space" && now - social.lastAt < 8000) ||
         (social.stimulation >= 68 && now - social.lastAt < 4000))) return false;
    const current = timeline.cues.at(-1);
    // Intentional touches interrupt passive motion. Equal-priority gestures
    // can continue a rhythm. One active cue owns the performance channels.
    const incoming = CUE_PRIORITY[options.source];
    if (current && now < current.at + current.duration &&
      (options.source === "ambient" || (incoming < CUE_PRIORITY[current.source] &&
        !(options.source === "touch" && current.source === "music")))) return false;
    // Plan only after all priority gates pass. Ambient cues can improvise.
    // Directed actions, music timing, takes and care keep their authored cues.
    const stimulus = options.stimulus ?? (options.source === "music" ? { signal: "beat" as const } : undefined);
    const context = stimulus && !recording && config.runtime ? config.socialContext?.() : undefined;
    const response = context && stimulus && (!context.resting || stimulus.signal === "shape")
      ? config.runtime?.propose({ ...stimulus, energy: context.energy, mood: context.mood, mode,
          ambient: options.source === "ambient" }, now) : undefined;
    let duration = options.duration;
    let direction = options.direction;
    if (response && stimulus?.improvise && !config.reduced()) {
      const improvised = getExpression(response.expression);
      if (improvised) {
        expression = improvised;
        expressionId = response.expression;
        direction = response.pose.side;
        duration = (duration ?? expression.duration) / response.pose.tempo;
      }
    } else if (response && options.source === "touch" && !duration) {
      duration = durationMs(expression, DEFAULT_SETTINGS, config.personality) /
        ((config.embodiment?.expressionPace ?? 1) * response.pose.tempo);
    }
    const cue: PerformanceCue = {
      at: now, expressionId, source: options.source,
      duration: Math.round(clamp(duration ?? durationMs(expression, DEFAULT_SETTINGS, config.personality) / (config.embodiment?.expressionPace ?? 1), 120, 5000)),
      intensity: options.replay?.intensity ?? clamp(intensity * (options.intensity ?? 1) * (config.embodiment?.expressionStrength ?? 1) * (mode === "calm" ? .68 : 1), .45, 1.45),
      exaggeration: options.replay?.exaggeration ?? exaggeration, direction: direction ?? 1,
    };
    if (response) config.runtime?.accept(response, cue, !!stimulus?.learn);
    if (options.source !== "ambient" && options.record !== false) last = cue;
    if (recording && options.record !== false && options.source !== "ambient" && recording.cues.length < TAKE_LIMIT_CUES &&
      now - recording.start <= TAKE_LIMIT_MS) {
      recording.cues.push({ ...cue, at: Math.round(now - recording.start) });
    }
    if (options.source === "ambient" && options.travel) travel.set(cue, options.travel);
    timeline.cues = current ? [current, cue] : [cue];
    stillUntil = now + Math.min(650, cue.duration);
    if (!request) request = timer.request(tick);
    return true;
  }

  return {
    form: config.form,
    personality: config.personality,
    seed: config.seed,
    embodiment: config.embodiment,
    signature: config.signature,
    play,
    isBlocked: config.blocked,
    isReduced: config.reduced,
    stopCue(id: string) {
      const current = timeline.cues.at(-1);
      if (current?.expressionId === id) stop();
    },
    subscribeStageTap(listener: (at: number | null) => boolean) {
      stageTapListeners.add(listener);
      return () => { stageTapListeners.delete(listener); };
    },
    finishPair() {
      if (pendingPair && !paused && !recording && !config.blocked()) config.onActivity?.("play");
      pendingPair = false;
    },
    clearStageTaps() {
      pendingPair = false;
      for (const listener of stageTapListeners) listener(null);
    },
    experience(activity: Activity) {
      if (!paused && !recording && !config.blocked()) config.onActivity?.(activity);
    },
    getSocial: () => social,
    subscribeSocial(listener: () => void) {
      socialListeners.add(listener);
      return () => { socialListeners.delete(listener); };
    },
    resetSocial() {
      config.runtime?.reset();
      social = SOCIAL_START;
      invitedTurn = -1;
      lastInviteAt = -Infinity;
      for (const listener of socialListeners) listener();
    },
    /** Reuse the ambient scheduler, never a second timer or a notification. */
    offerSocialTurn() {
      if (!config.socialContext || paused || recording || config.blocked() || config.reduced() || mode === "calm") return false;
      const now = timer.now();
      const elapsed = now - social.lastAt;
      const context = config.socialContext();
      if (!social.offer || social.turns < 2 || invitedTurn === social.turns ||
          elapsed < 3500 || elapsed > 10000 || now - lastInviteAt < 18000 ||
          context.resting || context.energy < 45 || context.mood < 40 || social.stimulation >= 55) return false;
      const expression = social.offer === "play" ? "social-echo" :
        social.offer === "discover" ? "social-inspect" : "social-settle";
      if (!play(expression, { source: "ambient", stimulus: { signal: "peer" }, intensity: .65, record: false })) return false;
      invitedTurn = social.turns;
      lastInviteAt = now;
      social = { ...social, description: "Your companion offers a little gesture of its own." };
      for (const listener of socialListeners) listener();
      return true;
    },
    socialAction(action: SocialAction) {
      if (!config.socialContext || paused || recording || config.blocked()) return false;
      const reply = planSocialTurn(social, action, .5, config.socialContext(), config.personality, config.seed, timer.now(), mode);
      if (!reply || !play(reply.expression, { source: "touch", intensity: reply.intensity, record: false,
        stimulus: { signal: action, stimulation: reply.next.stimulation, learn: true } })) return false;
      pendingPair = false;
      for (const listener of stageTapListeners) listener(null);
      publishSocial(reply);
      return true;
    },
    gesture(gesture: Gesture) {
      if (gesture.kind !== "hover") pendingPair = false;
      if (gesture.tapAt !== undefined && !config.blocked()) {
        for (const listener of stageTapListeners) {
          if (listener(gesture.tapAt)) return true;
        }
      } else if (gesture.kind === "hold" || gesture.kind === "swipe" || gesture.kind === "stroke") {
        for (const listener of stageTapListeners) listener(null);
      }
      if (gesture.kind === "hover") {
        const now = timer.now();
        const current = timeline.cues.at(-1);
        if (config.reduced() || now - lastLook < 3000 ||
          (current && current.source !== "ambient" && now < current.at + current.duration)) return false;
        const accepted = play("curious", { source: "ambient", intensity: .69, direction: gesture.direction,
          stimulus: { signal: "hover", strength: gesture.intensity, x: gesture.x, y: gesture.y } });
        if (accepted) lastLook = now;
        return accepted;
      }
      const count = gestures.get(gesture.kind) ?? 0;
      const options = touchVariations[gesture.kind];
      const variation = count % 2 === 1 && options && mode === "playful" && !config.reduced()
        ? options[(Math.floor(count / 2) + config.seed % options.length) % options.length] : undefined;
      const activity = activityOf(gesture.kind);
      const learned = activity && !recording && mode === "playful" && !config.reduced() && count % 2 === 0
        ? config.learnedReply?.(activity) : undefined;
      const context = !recording ? config.socialContext?.() : undefined;
      const reply = context ? planSocialTurn(social, gesture.kind, gesture.intensity, context, config.personality, config.seed, timer.now(), mode) : null;
      // Resting bodies must not be woken by a social performance.
      if (context?.resting) return false;
      // Persistent, opt-in activity habits still have a voice when the creature is receptive.
      const useLearned = learned && reply && reply.next.stimulation < 55 &&
        context && context.energy >= 40 && context.mood >= 35 &&
        gesture.kind !== "swipe" && gesture.kind !== "release";
      const expression = (useLearned ? learned : undefined) ?? reply?.expression ?? learned ?? variation ?? gestureExpression(gesture, mode, config.personality);
      const accepted = play(expression, {
        source: "touch", direction: gesture.direction,
        stimulus: { signal: gesture.kind, x: gesture.x ?? gesture.direction * .58, y: gesture.y,
          strength: gesture.intensity, stimulation: reply?.next.stimulation, learn: true },
        intensity: reply?.intensity ?? .79 + clamp(gesture.intensity, 0, 1) * .46,
        duration: gesture.kind === "release" ? 830 : undefined,
      });
      if (accepted) {
        if (reply) publishSocial(useLearned ? { ...reply, next: {
          ...reply.next, recent: [expression, ...social.recent].slice(0, 2),
          description: "A familiar response to an activity your pet has learned.",
        } } : reply);
        // Let the beat recogniser disambiguate a pair from the first two taps of a rhythm.
        if (activity === "play" && gesture.tapAt !== undefined && stageTapListeners.size) {
          pendingPair = !recording;
        } else if (activity && !recording) config.onActivity?.(activity);
        gestures.set(gesture.kind, count + 1);
        if (gesture.kind === "tap" && gesture.greetingSide) config.onGreeting?.(gesture.greetingSide);
      }
      return accepted;
    },
    replay() {
      return last ? play(last.expressionId, { source: "directed", duration: last.duration, direction: last.direction, replay: last }) : false;
    },
    getFrame: () => sample,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    subscribePolicy(listener: () => void) { policyListeners.add(listener); return () => { policyListeners.delete(listener); }; },
    isPaused: () => paused,
    setPaused(next: boolean) {
      paused = next;
      if (next) { pendingPair = false; config.runtime?.pause(); stop(); }
      for (const listener of policyListeners) listener();
    },
    getMode: () => mode,
    tune(nextMode: AliveMode, nextIntensity: number, nextExaggeration: number) {
      mode = nextMode; intensity = nextIntensity; exaggeration = nextExaggeration;
    },
    startTake() { pendingPair = false; stop(); recording = { start: timer.now(), cues: [] }; },
    finishTake(): PerformanceTake | null {
      const cues = recording?.cues;
      recording = null;
      if (!cues?.length) return null;
      const first = cues[0].at;
      return { version: 1, form: config.form, cues: cues.map(cue => ({ ...cue, at: cue.at - first })) };
    },
    stop() { config.runtime?.pause(); stop(); },
  };
}

export type Director = ReturnType<typeof createDirector>;
