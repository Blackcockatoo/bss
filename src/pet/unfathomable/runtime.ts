import type { PersonalityTraits } from "@/genome/types";
import type { MathSignature } from "@/lib/moss60/living/core";
import type { PerformanceCue, PerformanceSample } from "@/lib/expressions/take";
import { createBrain, interestOf, type Decision, type Input, type MotorPlan } from "./brain";
import type { createMemory } from "./memory";
import { composeMotion } from "./motor";

export type Observation = Omit<Decision, "commit"> & { played: string; latency: number | null; frameMs: number | null };
export type Stimulus = Pick<Input, "signal" | "x" | "y" | "strength" | "stimulation" | "object"> & {
  improvise?: boolean;
  learn?: boolean;
};
type Config = {
  personality: PersonalityTraits;
  signature: MathSignature;
  memory: ReturnType<typeof createMemory>;
};

export function createRuntime({ signature, personality, memory }: Config) {
  const brain = createBrain(signature.seed, personality, signature);
  const plans = new WeakMap<PerformanceCue, MotorPlan>();
  const observers = new Set<() => void>();
  let observations: readonly Observation[] = [];
  let lastTime: number | undefined, lastFrame: number | undefined;
  let first: PerformanceCue | undefined;
  let lastDecision: { played: string; pose: MotorPlan } | undefined;
  let frameMs: number | null = null;
  function notify() { for (const fn of observers) fn(); }
  return {
    last: () => lastDecision,
    disposition: brain.disposition,
    observe(fn: () => void) {
      observers.add(fn);
      return () => { observers.delete(fn); if (!observers.size) observations = []; };
    },
    read: () => observations,
    reset() {
      brain.reset();
      observations = [];
      lastTime = lastFrame = first = lastDecision = undefined;
      frameMs = null;
      notify();
    },
    pause() { lastTime = lastFrame = first = undefined; },
    propose(input: Omit<Input, "dt">, now: number) {
      return brain.propose({ ...input, dt: lastTime === undefined ? 1 : (now - lastTime) / 1000, memory: memory.read() });
    },
    accept(decision: Decision, cue: PerformanceCue, remember: boolean) {
      if (!decision.commit(cue.expressionId)) return;
      lastTime = cue.at;
      lastDecision = { played: cue.expressionId, pose: decision.pose };
      const field = interestOf(decision.signal);
      if (remember && field) memory.learn(field);
      plans.set(cue, decision.pose);
      if (observers.size) {
        const { pose, affect, scores, intent, signal, reason, familiar, surprise, cadence, refrain, expression } = decision;
        observations = [...observations.slice(-47), { pose, affect, scores, intent, signal, reason,
          familiar, surprise, cadence, refrain, expression, played: cue.expressionId, frameMs, latency: null }];
        first = cue;
        notify();
      }
    },
    compose(sample: PerformanceSample, now: number) {
      const { cue } = sample;
      const plan = plans.get(cue);
      if (!plan) return sample;
      if (observers.size) {
        const gap = now - (lastFrame ?? now);
        if (gap > 0 && gap < 150) frameMs = .8 * (frameMs ?? gap) + .2 * gap;
        lastFrame = now;
        const last = observations.at(-1);
        if (first === cue && last) {
          first = undefined;
          observations = [...observations.slice(0, -1), { ...last, latency: Math.max(0, now - cue.at), frameMs }];
          notify();
        }
      }
      return composeMotion(sample, (now - cue.at) / cue.duration, plan);
    },
  };
}
export type Runtime = ReturnType<typeof createRuntime>;
