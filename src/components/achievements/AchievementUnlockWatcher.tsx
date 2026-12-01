"use client";

/**
 * The achievements bridge for pet routes (mounted in ClientBody on consumer
 * surfaces only, never on school or Field Mode surfaces, and not on
 * /expressions, which runs without loading the pet).
 *
 * Once the registered pet has hydrated it:
 * 1. Announces achievements the pet store unlocks during play. The baseline
 *    is taken after hydration, so restored achievements are never announced
 *    again on reload.
 * 2. Copies event-counted achievements reached in the ledger (care,
 *    playground and Expressions; see src/lib/achievements/events.ts) into the
 *    pet's achievements, so they are saved with the pet record like every
 *    other achievement. Those were already announced where they happened.
 * 3. Reports care actions: each new `lastActionAt` from the store's real
 *    feed/play/clean/sleep actions is one care event.
 */

import { useEffect } from "react";

import { announceAchievement } from "@/lib/achievements/announce";
import {
  ACHIEVEMENT_LEDGER_EVENT,
  readAchievementLedger,
  reachedEventAchievements,
  recordAchievementEvent,
} from "@/lib/achievements/events";
import { ACHIEVEMENT_CATALOG, EVENT_ACHIEVEMENT_IDS } from "@/lib/progression/types";
import { usePetRegistryStore } from "@/lib/registry";
import { useStore } from "@/lib/store";

const definitions = new Map(ACHIEVEMENT_CATALOG.map((entry) => [entry.id, entry]));

export function AchievementUnlockWatcher() {
  useEffect(() => {
    let known: Set<string> | null = null;
    let unsubscribeStore: (() => void) | null = null;
    let syncTimer: number | undefined;

    const syncLedger = () => {
      if (!known) return;
      const reached = reachedEventAchievements(readAchievementLedger());
      const missing = reached.filter(
        (entry) => !useStore.getState().achievements.some((existing) => existing.id === entry.id),
      );
      if (missing.length > 0) useStore.getState().recordEarnedAchievements(missing);
    };

    const start = () => {
      if (known || typeof useStore.subscribe !== "function") return;
      known = new Set(useStore.getState().achievements.map((entry) => entry.id));
      unsubscribeStore = useStore.subscribe((state, previous) => {
        if (!known) return;
        if (state.lastAction && state.lastActionAt !== previous.lastActionAt && state.lastActionAt > 0) {
          recordAchievementEvent({ type: "care", action: state.lastAction });
        }
        if (state.achievements === previous.achievements) return;
        for (const entry of state.achievements) {
          if (known.has(entry.id)) continue;
          known.add(entry.id);
          // Event achievements were announced where they happened.
          if (EVENT_ACHIEVEMENT_IDS.has(entry.id)) continue;
          const definition = definitions.get(entry.id);
          if (definition) {
            announceAchievement({
              id: definition.id,
              title: definition.title,
              description: definition.description,
            });
          }
        }
      });
      // The registry reports "ready" a moment before the pet-record persistence
      // subscribes to the store (PetRegistryBootstrap). Copy ledger unlocks on
      // the next task so the persistence layer sees the change and saves it.
      syncTimer = window.setTimeout(syncLedger, 0);
    };

    if (usePetRegistryStore.getState().status === "ready") start();
    const unsubscribeRegistry = usePetRegistryStore.subscribe((state) => {
      if (state.status === "ready") start();
    });
    window.addEventListener(ACHIEVEMENT_LEDGER_EVENT, syncLedger);
    window.addEventListener("storage", syncLedger);

    return () => {
      window.clearTimeout(syncTimer);
      unsubscribeRegistry();
      unsubscribeStore?.();
      window.removeEventListener(ACHIEVEMENT_LEDGER_EVENT, syncLedger);
      window.removeEventListener("storage", syncLedger);
    };
  }, []);

  return null;
}
