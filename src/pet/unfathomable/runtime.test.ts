import { describe, expect, it, vi } from "vitest";
import { PET_FORMS, type PetForm } from "@/lib/petForms";
import { createDirector } from "../alive/director";
import { fixture } from "../alive/twins";
import { createMemory } from "./memory";
import { createRuntime } from "./runtime";

function scene(form: PetForm = "auralia", reduced = false) {
  const { signature, personality } = fixture(19);
  const memory = createMemory("local-test");
  const learn = vi.spyOn(memory, "learn");
  const runtime = createRuntime({ signature, personality, memory });
  let t = 0, callback: FrameRequestCallback | undefined;
  const flags = { blocked: false, resting: false };
  const director = createDirector({
    form, seed: signature.seed, signature, personality, runtime,
    blocked: () => flags.blocked, reduced: () => reduced,
    socialContext: () => ({ energy: 80, mood: 75, resting: flags.resting }),
    clock: { now: () => t, request: f => { callback = f; return 1; }, cancel: () => { callback = undefined; } },
  });
  function advance(dt: number) {
    t += dt;
    const next = callback;
    callback = undefined;
    next?.(t);
    return director.getFrame();
  }
  const touch = () => director.gesture({ kind: "tap", direction: 1, x: .8, y: -.5, intensity: .6 });
  return { director, flags, runtime, learn, advance, touch };
}

describe("stage integration", () => {
  it.each(PET_FORMS)("responds at the next frame and never learns rejected turns in %s", form => {
    const { director, flags, runtime, learn, advance, touch } = scene(form);
    const close = runtime.observe(() => {});
    director.setPaused(true);
    expect(touch()).toBe(false);
    director.setPaused(false);
    flags.resting = true;
    expect(touch()).toBe(false);
    flags.resting = false;
    flags.blocked = true;
    expect(touch()).toBe(false);
    flags.blocked = false;
    expect(director.play("hello", {source:"directed", duration: 500})).toBe(true);
    expect(touch()).toBe(false);
    expect(learn).not.toHaveBeenCalled();
    expect(runtime.last()).toBeUndefined();
    advance(600);
    expect(touch()).toBe(true);
    expect(advance(16)?.cue.expressionId).toBe(runtime.last()?.played);
    expect(runtime.read().at(-1)?.latency).toBe(16);
    expect(learn).toHaveBeenCalledExactlyOnceWith("hello");
    director.setPaused(true);
    expect(advance(3_600_000)).toBeNull();
    director.setPaused(false);
    expect(touch()).toBe(true);
    expect(runtime.last()?.pose.turn).toBe(2);
    close();
    expect(runtime.read()).toEqual([]);
  });

  it("keeps takes independent and gives reduced motion a single still frame", () => {
    const { director, advance, runtime, touch, learn } = scene("geometry", true);
    director.startTake();
    expect(director.socialAction("hello")).toBe(false);
    expect(touch()).toBe(true);
    expect(director.finishTake()?.cues).toHaveLength(1);
    expect(runtime.last()).toBeUndefined();
    expect(learn).not.toHaveBeenCalled();
    advance(3000);
    expect(touch()).toBe(true);
    const still = advance(16);
    expect(still).not.toBeNull();
    expect(advance(100)).toBe(still);
    expect(advance(700)).toBeNull();
    expect(runtime.read()).toEqual([]);
  });

  it("keeps only observed decisions and honours recovery after ambient travel", () => {
    const { runtime, director, advance } = scene();
    const close = runtime.observe(() => {});
    for (let i = 0; i < 65; i++) {
      expect(director.play("peace", { source:"ambient", travel: i % 2 ? 60 : -60, duration: 800,
        stimulus: { signal:"quiet" } })).toBe(true);
      const sample = advance(400);
      expect(Math.abs(sample!.frame.x)).toBeLessThanOrEqual(40);
      expect(runtime.last()?.pose.intent).toBe("settle");
      advance(500);
    }
    expect(runtime.read()).toHaveLength(48);
    director.resetSocial();
    expect(runtime.last()).toBeUndefined();
    expect(runtime.read()).toEqual([]);
    close();
  });
});
