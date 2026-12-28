import type { PersonalityTraits } from "@/genome/types";

export type SocialAction = "hello" | "play" | "discover" | "quiet" | "space";
export type SocialSignal = SocialAction | "tap" | "double-tap" | "rhythm" | "hold" | "stroke" | "swipe" | "release";
export type SocialContext = { energy: number; mood: number; resting: boolean };
export type SocialStyle = "Mischievous" | "Affectionate" | "Inquisitive" | "Independent" | "Steady";
export type SocialState = {
  turns: number;
  lastAt: number;
  lastSignal: SocialSignal | null;
  stimulation: number;
  recent: readonly string[];
  description: string;
  offer: SocialAction | null;
};
export type SocialReply = { expression: string; intensity: number; next: SocialState };

export const SOCIAL_START: SocialState = Object.freeze({
  turns: 0, lastAt: -Infinity, lastSignal: null, stimulation: 0,
  recent: Object.freeze([]), description: "Try a greeting or a gentle touch.", offer: null,
});
const bounded = (n: number, min = 0, max = 100) => Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;

export function socialStyle(p: PersonalityTraits): SocialStyle {
  const scores: [SocialStyle, number][] = [
    ["Mischievous", (bounded(p.playfulness) + bounded(p.energy)) / 2],
    ["Affectionate", (bounded(p.affection) + bounded(p.social)) / 2],
    ["Inquisitive", (bounded(p.curiosity) + bounded(p.independence)) / 2],
    ["Independent", (bounded(p.independence) + bounded(p.discipline)) / 2],
    ["Steady", (bounded(p.loyalty) + bounded(p.discipline)) / 2],
  ];
  return scores.reduce((best, item) => item[1] > best[1] ? item : best)[0];
}

type Pool = readonly string[];
const pools: Record<SocialStyle, Record<"hello" | "play" | "discover" | "gentle", Pool>> = {
  Mischievous: { hello: ["social-wag", "cheeky", "wink", "hello"], play: ["lol", "high-five", "zoomies", "dance"], discover: ["eureka", "plot-twist", "question", "explore"], gentle: ["happy", "shimmer", "peace"] },
  Affectionate: { hello: ["social-bow", "hello", "welcome", "happy"], play: ["cheer", "high-five", "dance", "applause"], discover: ["curious", "discovery", "question", "got-it"], gentle: ["peace", "hug", "shimmer", "lotus"] },
  Inquisitive: { hello: ["social-inspect", "curious", "question", "hello"], play: ["experiment", "resonance", "high-five", "spiral"], discover: ["explore", "think", "discovery", "eureka"], gentle: ["stargazing", "lotus", "peace"] },
  Independent: { hello: ["social-bow", "okay", "curious", "hello"], play: ["swagger", "flex", "resonance", "ready"], discover: ["think", "explore", "question", "discovery"], gentle: ["lotus", "peace", "shimmer"] },
  Steady: { hello: ["social-bow", "hello", "okay", "welcome"], play: ["ready", "high-five", "cheer", "dance"], discover: ["curious", "think", "got-it", "discovery"], gentle: ["peace", "lotus", "shimmer"] },
};
const calm = ["social-settle", "peace", "lotus", "stargazing"];
const startle = ["surprised", "wobbly", "curious"];
const gentle = (signal: SocialSignal) => signal === "quiet" || signal === "space" || signal === "stroke" || signal === "hold" || signal === "release";

export function planSocialTurn(
  state: SocialState, signal: SocialSignal, pressure: number, context: SocialContext,
  personality: PersonalityTraits, seed: number, now: number, mode: "playful" | "calm" | "dance",
): SocialReply | null {
  if (context.resting || !Number.isFinite(now)) return null;
  const elapsed = Math.max(0, now - state.lastAt);
  const previous = Math.max(0, state.stimulation - elapsed / 65);
  const strength = bounded(pressure, 0, 1);
  const soft = gentle(signal);
  const cost = signal === "swipe" ? 18 + strength * 24 : soft ? -23 : 5 + strength * 10;
  const stimulation = bounded(previous + cost);
  const energy = bounded(context.energy);
  const mood = bounded(context.mood);
  const style = socialStyle(personality);
  const repertoire = pools[style];
  const isPlay = signal === "play" || signal === "double-tap" || signal === "rhythm";
  const isDiscover = signal === "discover" || signal === "swipe";
  const matched = (signal === "play" || signal === "discover" || signal === "quiet") && state.offer === signal && elapsed <= 15000;
  let pool: Pool;
  let description: string;
  let offer: SocialAction | null = null;
  let intensity = .83;
  if (signal === "space" || stimulation >= 68) {
    pool = ["social-settle", "peace"]; description = "Your companion settles into its own space."; intensity = .55;
  } else if (energy < 35 || mood < 28 || mode === "calm" || signal === "quiet") {
    pool = calm; description = "A quiet, gentle response."; intensity = .58;
  } else if (signal === "swipe" && strength >= .8) {
    pool = startle; description = "A startled movement, then a pause."; intensity = .68;
  } else if (soft) {
    pool = repertoire.gentle; description = "A soft response to your gentle movement."; intensity = .7;
  } else if (isPlay) {
    pool = matched ? ["social-echo", "high-five", "cheer", "resonance"] : mode === "dance" ? ["dance", "resonance", "spiral"] : repertoire.play;
    description = matched ? "Your companion returns your play invitation." : "A playful answer in its own style.";
    intensity = .96; offer = bounded(personality.curiosity) >= 55 ? "discover" : "quiet";
  } else if (isDiscover) {
    pool = matched ? ["social-inspect", "discovery", "eureka"] : repertoire.discover; description = matched ? "A shared moment of discovery." : "Your companion investigates with you.";
    offer = "quiet";
  } else {
    pool = repertoire.hello;
    description = state.turns > 0 && elapsed <= 15000 && state.lastSignal === signal
      ? "A familiar greeting, with a new flourish." : "Your companion acknowledges your greeting.";
    offer = bounded(personality.playfulness) >= bounded(personality.curiosity) ? "play" : "discover";
  }
  // Avoid immediate repeats without random, unbounded searches or storage.
  const available = pool.filter(id => !state.recent.includes(id));
  const choices = available.length ? available : pool;
  const index = ((Math.trunc(Number.isFinite(seed) ? seed : 0) + state.turns) % choices.length + choices.length) % choices.length;
  const expression = choices[index];
  return {
    expression, intensity,
    next: {
      turns: (state.turns + 1) % 10000, lastAt: now, lastSignal: signal,
      stimulation, recent: [expression, ...state.recent].slice(0, 2), description, offer,
    },
  };
}
