# MetaPet achievements audit (step 1)

Audited on 2 December 2026 (AEDT) against `main` at `0e45ea8`.
Branch: `feature/achievements-audit`.

## How the system works today

| Concern | Where | Notes |
| --- | --- | --- |
| Definitions | `src/progression/types.ts` (`ACHIEVEMENT_CATALOG`, `ACHIEVEMENT_TARGETS`, `MINIGAME_ACHIEVEMENT_CHECKS`), re-exported as `@/lib/progression/types` | 26 achievements: 2 exploration, 2 battle, 18 mini-game, 3 evolution, 1 breeding. |
| Unlocking | `src/store/index.ts` (`unlockAchievementWithReward`) | Unlocks happen only inside real store actions: `recordBattle`, `recordMiniGameResult`, `exploreCell`, `resolveAnomaly`, `tryEvolve` (via `STAGE_ACHIEVEMENT_IDS` in `src/evolution/index.ts`) and `recordBreeding`. Each unlock appends `{ id, title, description, category, earnedAt }` once and pushes a reward-history entry. |
| Storage | `state.achievements` in the core store | Listed in `PET_PROGRESS_KEYS` (`src/lib/registry/record.ts`), so it is saved inside the registered pet record (`MetaPetRegistryDB` → `petRecords[].progress.achievements`) by `createPetProgressPersistence` (750 ms throttle, flush on `pagehide` / hidden tab). Legacy `.metapet` files carry the same array (`src/lib/persistence/indexeddb.ts`). |
| Display | `src/components/AchievementsPanel.tsx`, mounted in the Achievements tab of `FeaturesDashboard` at `/app/activities?tab=achievements` | Progress bars are recomputed from live store state; "unlocked" means the id is in `state.achievements`. |
| Related | Mini-game ranks (`src/lib/minigames/ranks.ts`) and mastery stars (`MASTERY_TRACKS`) feed two achievements. The wardrobe progress layer (`src/lib/wardrobe/progress.ts`) mirrors achievement ids for wardrobe unlock conditions. |
| School / Field | `/app/activities` is not on the schools or field route allowlists (`src/lib/childSafeBaseline.ts`), and `ClientBody` mounts no pet boot, wardrobe bridge or (now) achievement watcher/toast on school surfaces. |

## What was tested

Browser (`scripts/verify-achievements-audit.mjs`, Playwright + axe-core, fresh profile, desktop 1280 px and phone 360 px):

- Every catalog card renders.
- A real battle in the Consciousness Arena (clicking moves until a win) unlocks **First Victory**.
- A real first field scan on the Vimana map unlocks **First Step**.
- Both are written to the pet record in IndexedDB, still unlocked after reload, not announced again after reload, and not duplicated.
- The panel is checked with axe (WCAG 2.1 A/AA).

Unit (`src/store/achievements.test.ts`, `src/components/AchievementsPanel.test.tsx`):

- Every catalog entry has a numeric target and a unique id.
- All 18 mini-game achievements unlock purely from `recordMiniGameResult` sessions, once each.
- Reconciliation and hydrate behaviour (below).
- The panel shows finite progress for every card and the evolution filter works.

Existing tests already cover `battle-streak`, `evolve-neuro`, `explorer-anomaly-hunter` and `breeding-first` through their store actions.

## Findings

| # | Finding | Kind | Status |
| --- | --- | --- | --- |
| 1 | **Evolution achievements showed "NaN / NaN%".** `evolve-neuro`, `evolve-quantum` and `evolve-speciation` are in the catalog but had no entry in `ACHIEVEMENT_TARGETS`, so the panel divided by `undefined`. Seen in the browser on a fresh pet. | Wrong progress | Fixed: targets added; panel derives stage progress from `evolution.state`; a fallback target guards future entries. |
| 2 | **No way to filter evolution achievements.** The category chips had no Evolution option, so those three cards only appeared under "All". | Display | Fixed: "Growing Up" filter. |
| 3 | **Unlocks were silent everywhere.** The only unlock toast lived in `AchievementShelf.tsx`, which is not mounted anywhere. The reward history `lastReward` has no reader outside the store. | Never announced | Fixed: `AchievementUnlockWatcher` plus `AchievementToast`, a still, polite, keyboard-dismissable toast. It takes its baseline after the pet hydrates, so restored achievements are never re-announced. |
| 4 | **A second, dead achievements system.** `src/lib/achievements/index.ts` held a separate 17-entry catalog with different ids, such as `first-victory` and `caretaker-novice`, and no importers. `AchievementShelf.tsx` was unmounted, and if it had been mounted before hydration its `+25 essence per new id` logic would have granted essence again for every restored achievement on each load. | Duplicate system or double-award risk | Removed both. There is now one catalog, one store path and one panel. |
| 5 | **Saves that already met a condition stayed locked forever.** Unlocks only fire at the moment of an action. A pet that evolved before stage achievements existed, or whose mini-game stats predate newer achievements such as Star Collector, showed "8 / 8 · Locked" until the next qualifying action, and could never unlock if that action could not recur (for example a pet already at QUANTUM can never re-reach NEURO). | Never unlocks / wrong progress | Fixed: `reconcileEarnedAchievements` runs at hydrate. It grants only what saved state proves: wins, current streak, discovered fields, resolved anomalies, mini-game stats and evolution stage. It never invents a past streak or breeding, and it never touches genome, traits, evolution or vitals. |
| 6 | **Duplicate ids in a save would double-count** in wardrobe "achievement set" progress. | Double-unlock (defensive) | Fixed: hydrate keeps the first entry per id. No duplicates were seen in fresh saves. |
| 7 | **29 axe colour-contrast failures** in the panel (`text-zinc-500` on near-black). | Accessibility | Fixed: `text-zinc-400`; axe is clean at 1280 px and 360 px. |
| 8 | Category chips did not expose their selected state, and progress bars had no accessible value. | Accessibility | Fixed: `aria-pressed`, a labelled group, and `role="progressbar"` with values. |
| 9 | **Streak-shaped achievements.** "Momentum Rising" (3-win streak) and "Focused Explorer" (5-run focus streak) show the current streak, which drops to 0 after a loss or a zero-score run. That is loss-framed and sits awkwardly with the no-streaks rule for new work. | Design | **Not changed.** This needs Tom's call (see the open questions). |
| 10 | Achievements grant no essence, because the only essence grant was in the dead shelf. | Note | Left as is. Adding a reward is a design decision. |

### Working as intended

- First Victory and First Step unlock from real play, save to IndexedDB within about a second, survive reload and are recorded once.
- Every mini-game achievement is reachable from real session results.
- A sealed pet (`systemState === "sealed"`) cannot unlock anything, because every unlocking action returns early.
- Achievement records hold only id, title, description, category and time. They hold no content, genome or identifiers.

## Open questions for Tom

1. Should "Momentum Rising" and "Focused Explorer" become non-streak goals, for example "win 3 battles" and "finish 5 game runs"? Or should they show the best streak ever reached, so the bar never goes backwards?
2. Should earning an achievement also give essence? It used to be planned at +25 in the unused shelf.
