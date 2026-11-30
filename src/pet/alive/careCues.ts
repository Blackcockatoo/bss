import type { PetForm } from "@/lib/petForms";

export type CareAction = "feed" | "clean" | "play" | "sleep";

/**
 * How long a care action owns the living stage. The Evolved and Geometry
 * renderers choreograph care natively during this window, so the living
 * director stays quiet for them instead of fighting their movement.
 */
export const CARE_RESPONSE_MS = 2700;

/**
 * Auralia has no native care choreography, so the living director voices its
 * reply to Feed, Clean, Play and Sleep. Presentation only: these cues never
 * change vitals and never enter recorded performance takes.
 */
export const CARE_CUES: Record<CareAction, { expression: string; intensity: number }> = {
  feed: { expression: "thanks", intensity: .82 },
  clean: { expression: "splash", intensity: .8 },
  play: { expression: "zoomies", intensity: .9 },
  sleep: { expression: "yawn", intensity: .62 },
};

/** True for forms that need the living director to show their care reaction. */
export function directorVoicesCare(form: PetForm) {
  return form === "auralia";
}

export function careCue(action: string | null | undefined) {
  return action && action in CARE_CUES ? CARE_CUES[action as CareAction] : null;
}
