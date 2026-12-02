"use client";

/**
 * Announces achievements the pet store unlocks during play.
 *
 * The baseline is taken once the registered pet has hydrated, so achievements
 * restored from the save (or reconciled at hydrate) are never announced as
 * new on reload. Only ids that appear after that point are announced.
 */

import { useEffect } from "react";

import { announceAchievement } from "@/lib/achievements/announce";
import { ACHIEVEMENT_CATALOG } from "@/lib/progression/types";
import { usePetRegistryStore } from "@/lib/registry";
import { useStore } from "@/lib/store";

const definitions = new Map(ACHIEVEMENT_CATALOG.map((entry) => [entry.id, entry]));

export function AchievementUnlockWatcher() {
  useEffect(() => {
    let known: Set<string> | null = null;
    let unsubscribeStore: (() => void) | null = null;

    const start = () => {
      if (known || typeof useStore.subscribe !== "function") return;
      known = new Set(useStore.getState().achievements.map((entry) => entry.id));
      unsubscribeStore = useStore.subscribe((state, previous) => {
        if (!known || state.achievements === previous.achievements) return;
        for (const entry of state.achievements) {
          if (known.has(entry.id)) continue;
          known.add(entry.id);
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
    };

    if (usePetRegistryStore.getState().status === "ready") start();
    const unsubscribeRegistry = usePetRegistryStore.subscribe((state) => {
      if (state.status === "ready") start();
    });

    return () => {
      unsubscribeRegistry();
      unsubscribeStore?.();
    };
  }, []);

  return null;
}
