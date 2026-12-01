import type { Genome } from "@/lib/genome";
import { deriveMoss60PetProfile } from "../petProfile";
import { createMathSignature, type MathSignature } from "./core";

const canonical = createMathSignature();
const cache = new WeakMap<Genome, MathSignature>();

export function companionSignature(genome?: Genome | null) {
  if (!genome) return canonical;
  const previous = cache.get(genome);
  if (previous) return previous;
  const signature = createMathSignature(deriveMoss60PetProfile({ genome, source: "live" }).strands);
  cache.set(genome, signature);
  return signature;
}

export type LivingPose = "curious" | "playful" | "content" | "resting" | "overstimulated" | "cocoon" | "awakening" | "evolving";

export function resolveLivingPose(input: {
  cocoon: boolean;
  energy: number;
  mood: number;
  recentlyAwake: boolean;
  evolving: boolean;
  recentPlay: boolean;
  burst: number;
}): LivingPose {
  if (input.cocoon) return "cocoon";
  if (input.evolving) return "evolving";
  if (input.recentlyAwake) return "awakening";
  if (input.burst >= 5) return "overstimulated";
  if (input.energy < 40) return "resting";
  if (input.recentPlay || (input.energy >= 65 && input.mood >= 78)) return "playful";
  if (input.energy >= 56 && input.mood < 65) return "curious";
  return "content";
}
