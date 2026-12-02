"use client";

/**
 * One small, still toast for newly earned achievements.
 *
 * - No motion at all, so it is the same with the device's reduced-motion
 *   setting and MetaPet's own Reduce Motion switch (a fuller celebration on
 *   the main pet stage is a later, motion-aware step).
 * - The live region is always in the DOM and polite, so screen readers hear
 *   the unlock without it interrupting what the child is doing.
 * - It never steals focus. "Nice!" closes it; it also closes on its own
 *   after a while unless the child is hovering over or focused inside it.
 */

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Trophy } from "lucide-react";

import {
  dismissAchievementAnnouncement,
  getAchievementAnnouncements,
  subscribeAchievementAnnouncements,
} from "@/lib/achievements/announce";

const EMPTY: readonly never[] = [];
export const ACHIEVEMENT_TOAST_MS = 8000;

export function AchievementToast() {
  const queue = useSyncExternalStore(
    subscribeAchievementAnnouncements,
    getAchievementAnnouncements,
    () => EMPTY,
  );
  const current = queue[0];
  const [held, setHeld] = useState(false);
  const region = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!current || held) return;
    const timer = window.setTimeout(
      () => dismissAchievementAnnouncement(current.id),
      ACHIEVEMENT_TOAST_MS,
    );
    return () => window.clearTimeout(timer);
  }, [current, held]);

  const waiting = queue.length - 1;

  return (
    <div
      ref={region}
      data-achievement-region=""
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-3 bottom-28 z-[65] flex justify-center"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!region.current?.contains(event.relatedTarget as Node | null)) setHeld(false);
      }}
    >
      {current ? (
        <div
          data-achievement-toast={current.id}
          className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-amber-300/60 bg-slate-950 px-4 py-3 text-left text-sm text-amber-50 shadow-2xl"
        >
          <Trophy aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-amber-100">You earned “{current.title}”</p>
            <p className="mt-0.5 text-xs leading-5 text-slate-200">{current.description}</p>
            {waiting > 0 ? (
              <p className="mt-1 text-xs text-amber-200">
                {waiting} more to see after this one.
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className="min-h-11 shrink-0 rounded-lg border border-amber-300/70 px-3 text-sm font-semibold text-amber-100 hover:bg-amber-300/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
            onClick={() => {
              setHeld(false);
              dismissAchievementAnnouncement(current.id);
            }}
          >
            Nice!
          </button>
        </div>
      ) : null}
    </div>
  );
}
