import { describe, expect, it } from "vitest";
import type { PersonalityTraits } from "@/genome/types";
import { getExpression } from "@/lib/expressions/studio";
import { createDirector } from "./director";
import { planSocialTurn, SOCIAL_START, socialStyle, type SocialSignal } from "./social";

const p: PersonalityTraits = { affection: 40, curiosity: 60, discipline: 30, energy: 95, independence: 35, loyalty: 40, playfulness: 95, social: 40, temperament: "playful", quirks: [] };
const context = { energy: 80, mood: 75, resting: false };

describe("Project Rapport social behaviour", () => {
  it("uses inherited temperament, acknowledges repetition and avoids immediate duplicates", () => {
    const a = planSocialTurn(SOCIAL_START, "hello", .5, context, p, 2, 100, "playful")!;
    const b = planSocialTurn(a.next, "hello", .5, context, p, 2, 800, "playful")!;
    expect(socialStyle(p)).toBe("Mischievous");
    expect(socialStyle({ ...p, energy: 10, playfulness: 10, affection: 100, social: 100 })).toBe("Affectionate");
    expect(a.next.offer).toBe("play");
    expect(b.expression).not.toBe(a.expression);
    expect(b.next.description).toMatch(/familiar/);
    const reply = planSocialTurn(b.next, "play", .5, context, p, 2, 1100, "playful")!;
    expect(reply.next.description).toMatch(/returns/);
  });

  it("bounds stimulation during rapid inputs, quiets down and honours a resting body", () => {
    let state = SOCIAL_START;
    for (let i = 0; i < 100; i++) state = planSocialTurn(state, "swipe", 1, context, p, 2, 10 + i * 20, "playful")!.next;
    expect(state.stimulation).toBeLessThanOrEqual(100);
    expect(state.recent).toHaveLength(2);
    expect(state.description).toMatch(/space/);
    expect(state.offer).toBeNull();
    const quiet = planSocialTurn(state, "quiet", .1, context, p, 2, 20_000, "calm")!;
    expect(quiet.next.stimulation).toBe(0);
    expect(quiet.intensity).toBeLessThan(.7);
    expect(planSocialTurn(state, "hello", .5, { ...context, resting: true }, p, 2, 20_000, "playful")).toBeNull();
  });

  it("only selects registered expressions across modes and varied personalities", () => {
    const signals: SocialSignal[] = ["hello", "play", "discover", "quiet", "space", "tap", "double-tap", "rhythm", "hold", "stroke", "swipe", "release"];
    for (const mode of ["playful", "calm", "dance"] as const) {
      for (let seed = 0; seed < 24; seed++) {
        let state = SOCIAL_START;
        for (let i = 0; i < 48; i++) {
          const reply = planSocialTurn(state, signals[i % signals.length], (i % 10) / 10, context,
            { ...p, energy: seed * 4, affection: 100 - seed * 4, social: seed * 3, curiosity: 80 }, seed, i * 1100, mode)!;
          expect(getExpression(reply.expression)).toBeDefined();
          expect(reply.next.recent.length).toBeLessThanOrEqual(2);
          state = reply.next;
        }
      }
    }
  });

  it("initiates at most one optional gesture after a reciprocal exchange, without an extra clock", () => {
    let time = 0;
    const director = createDirector({
      form: "auralia", personality: p, seed: 0, socialContext: () => context,
      blocked: () => false, reduced: () => false,
      clock: { now: () => time, request: () => 1, cancel: () => {} },
    });
    director.socialAction("hello");
    expect(director.offerSocialTurn()).toBe(false);
    time = 1000;
    director.socialAction("play");
    time = 5000;
    expect(director.offerSocialTurn()).toBe(true);
    expect(director.getSocial().description).toMatch(/gesture of its own/);
    expect(director.getSocial().turns).toBe(2);
    time = 8000;
    expect(director.offerSocialTurn()).toBe(false);
    director.resetSocial();
    expect(director.offerSocialTurn()).toBe(false);
  });

  it("commits only accepted turns, keeps all three forms in the same director, and respects pause, priority and reset", () => {
    for (const form of ["auralia", "geometry", "evolved"] as const) {
      let time = 0, request: FrameRequestCallback | undefined;
      let blocked = false, reduced = false;
      const director = createDirector({
        form, personality: p, seed: 0, socialContext: () => context,
        blocked: () => blocked, reduced: () => reduced,
        clock: { now: () => time, request: callback => { request = callback; return 1; }, cancel: () => { request = undefined; } },
      });
      expect(director.socialAction("hello")).toBe(true);
      expect(director.getSocial().turns).toBe(1);
      time = 100; request?.(time);
      expect(director.getFrame()?.cue.expressionId).toBe("social-wag");
      blocked = true;
      expect(director.socialAction("play")).toBe(false);
      expect(director.getSocial().turns).toBe(1);
      blocked = false;
      director.setPaused(true);
      expect(director.socialAction("hello")).toBe(false);
      director.setPaused(false);
      reduced = true;
      expect(director.socialAction("space")).toBe(true);
      time = 150; request?.(time);
      const still = director.getFrame();
      time = 250; request?.(time);
      expect(director.getFrame()).toEqual(still);
      time = 2000; request?.(time);
      expect(director.play("hello", { source: "ambient" })).toBe(false);
      director.startTake();
      expect(director.socialAction("play")).toBe(false);
      director.finishTake();
      director.resetSocial();
      expect(director.getSocial()).toBe(SOCIAL_START);
      director.stop();
    }
  });
});
