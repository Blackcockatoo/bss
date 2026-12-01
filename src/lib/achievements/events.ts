/**
 * recordAchievementEvent — the one way a feature reports "the child just did
 * X" to the achievements system, without importing any panel or store code.
 *
 *   recordAchievementEvent({ type: "playground.goal" });
 *   recordAchievementEvent({ type: "care", action: "feed" });
 *   recordAchievementEvent({ type: "expressions.sticker" });
 *
 * What is stored (localStorage, this device only, nothing is ever sent):
 *   - a count per event type, and
 *   - when each event achievement was first reached.
 * Never content, captions, images, creation ids, genome or identity. The
 * Expressions creative workspace keeps its own separate storage and is not
 * read or written here.
 *
 * The ledger is the durable source for these counters. When a registered pet
 * is loaded, AchievementEventBridge copies reached achievements into the pet's
 * existing `achievements` list, so they appear in the same panel and are saved
 * by the same pet-record persistence as every other achievement. Expressions
 * runs without loading the pet, so its unlocks wait in the ledger until the
 * next pet route.
 *
 * School and Field Mode: recording is a no-op on the schools profile and the
 * bridge/toast are never mounted on school surfaces.
 */

import { IS_SCHOOLS_PROFILE } from "@/lib/env/features";
import {
  ACHIEVEMENT_CATALOG,
  ACHIEVEMENT_EVENT_COUNTERS,
  ACHIEVEMENT_TARGETS,
  EVENT_ACHIEVEMENTS,
  type AchievementEventCounter,
} from "@/lib/progression/types";

import { announceAchievement } from "./announce";

export type CareAction = "feed" | "play" | "clean" | "sleep";

export type AchievementEvent =
  | { type: "care"; action: CareAction }
  | { type: "playground.goal" }
  | { type: "expressions.sticker" }
  | { type: "expressions.animation" }
  | { type: "expressions.meme" }
  | { type: "expressions.comic" }
  | { type: "expressions.scene" }
  | { type: "expressions.export" };

export const ACHIEVEMENT_LEDGER_KEY = "metapet:achievement-events:v1";
export const ACHIEVEMENT_LEDGER_EVENT = "metapet:achievement-ledger";
/** Counters stop here; nothing needs more, and it keeps the record tiny. */
const COUNT_CAP = 9999;

export interface AchievementLedger {
  version: 1;
  counts: Partial<Record<AchievementEventCounter, number>>;
  reachedAt: Partial<Record<string, number>>;
}

const COUNTERS = new Set<string>(ACHIEVEMENT_EVENT_COUNTERS);
const EVENT_IDS = new Set<string>(EVENT_ACHIEVEMENTS.map((entry) => entry.id));
const definitions = new Map(ACHIEVEMENT_CATALOG.map((entry) => [entry.id, entry]));

function emptyLedger(): AchievementLedger {
  return { version: 1, counts: {}, reachedAt: {} };
}

function counterFor(event: AchievementEvent): AchievementEventCounter {
  return event.type === "care" ? `care.${event.action}` : event.type;
}

/** Parse defensively: unknown keys and bad values are dropped, never trusted. */
export function parseAchievementLedger(raw: string | null): AchievementLedger {
  if (!raw) return emptyLedger();
  try {
    const value = JSON.parse(raw) as Partial<AchievementLedger> | null;
    if (!value || typeof value !== "object" || value.version !== 1) return emptyLedger();
    const ledger = emptyLedger();
    for (const [key, count] of Object.entries(value.counts ?? {})) {
      if (COUNTERS.has(key) && Number.isInteger(count) && (count as number) > 0) {
        ledger.counts[key as AchievementEventCounter] = Math.min(COUNT_CAP, count as number);
      }
    }
    for (const [id, at] of Object.entries(value.reachedAt ?? {})) {
      if (EVENT_IDS.has(id) && typeof at === "number" && Number.isFinite(at) && at > 0) {
        ledger.reachedAt[id] = at;
      }
    }
    return ledger;
  } catch {
    return emptyLedger();
  }
}

let cached: { raw: string | null; ledger: AchievementLedger } | null = null;

export function readAchievementLedger(): AchievementLedger {
  if (typeof window === "undefined") return emptyLedger();
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(ACHIEVEMENT_LEDGER_KEY);
  } catch {
    raw = null;
  }
  if (cached && cached.raw === raw) return cached.ledger;
  cached = { raw, ledger: parseAchievementLedger(raw) };
  return cached.ledger;
}

function writeLedger(ledger: AchievementLedger): boolean {
  try {
    const raw = JSON.stringify(ledger);
    window.localStorage.setItem(ACHIEVEMENT_LEDGER_KEY, raw);
    cached = { raw, ledger };
    return true;
  } catch {
    return false;
  }
}

/** Ids whose counter has reached its target, as of this ledger. */
export function reachedEventAchievements(ledger: AchievementLedger): Array<{ id: string; earnedAt: number }> {
  return EVENT_ACHIEVEMENTS.flatMap(({ id }) => {
    const at = ledger.reachedAt[id];
    return typeof at === "number" ? [{ id, earnedAt: at }] : [];
  });
}

/**
 * Report one real action. Returns the ids this event unlocked (usually none).
 * Safe to call from any client component; it never throws.
 */
export function recordAchievementEvent(event: AchievementEvent, now: number = Date.now()): string[] {
  if (IS_SCHOOLS_PROFILE || typeof window === "undefined") return [];
  const counter = counterFor(event);
  if (!COUNTERS.has(counter)) return [];

  const current = readAchievementLedger();
  const count = Math.min(COUNT_CAP, (current.counts[counter] ?? 0) + 1);
  const next: AchievementLedger = {
    version: 1,
    counts: { ...current.counts, [counter]: count },
    reachedAt: { ...current.reachedAt },
  };
  const unlocked: string[] = [];
  for (const entry of EVENT_ACHIEVEMENTS) {
    if (entry.counter !== counter || typeof next.reachedAt[entry.id] === "number") continue;
    if (count >= ACHIEVEMENT_TARGETS[entry.id]) {
      next.reachedAt[entry.id] = now;
      unlocked.push(entry.id);
    }
  }
  if (!writeLedger(next)) return [];

  for (const id of unlocked) {
    const definition = definitions.get(id);
    if (definition) {
      announceAchievement({ id, title: definition.title, description: definition.description });
    }
  }
  window.dispatchEvent(new CustomEvent(ACHIEVEMENT_LEDGER_EVENT));
  return unlocked;
}

/** useSyncExternalStore subscription: same-tab changes and other tabs. */
export function subscribeAchievementLedger(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === ACHIEVEMENT_LEDGER_KEY) onChange();
  };
  window.addEventListener(ACHIEVEMENT_LEDGER_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(ACHIEVEMENT_LEDGER_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const EMPTY_LEDGER = emptyLedger();
export function getServerAchievementLedger(): AchievementLedger {
  return EMPTY_LEDGER;
}
