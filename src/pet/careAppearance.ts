import type { Interaction, Vitals } from "@/vitals";

export type CareAppearance = "steady" | "lively" | "sated" | "hungry" | "cocoon";

export const MEAL_SETTLE_MS = 3_200;

export const CARE_APPEARANCE_WINDOW_MS: Partial<Record<Interaction, number>> = {
  feed: 11_000,
  sleep: 14_000,
};

export function resolveCareAppearance(
  vitals: Pick<Vitals, "hunger" | "energy" | "mood">,
  recentAction: "feed" | "fed-rest" | "sleep" | null,
): CareAppearance {
  if (recentAction === "sleep" || vitals.energy <= 24) return "cocoon";
  if (vitals.hunger <= 12) {
    if (recentAction === "fed-rest") return "cocoon";
    if (recentAction === "feed") return "sated";
  }
  if (vitals.hunger >= 75) return "hungry";
  if (vitals.energy >= 65 && vitals.mood >= 78) return "lively";
  return "steady";
}
