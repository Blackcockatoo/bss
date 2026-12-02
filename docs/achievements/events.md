# Achievement events (step 2): care, playground and Expressions

This connects new features to the **existing** achievements system: the same catalog (`ACHIEVEMENT_CATALOG`), the same store list (`state.achievements`), the same pet-record persistence and the same panel (`AchievementsPanel`). It adds no second system.

## The hook

```ts
import { recordAchievementEvent } from "@/lib/achievements/events";

recordAchievementEvent({ type: "playground.goal" });
recordAchievementEvent({ type: "care", action: "feed" });
recordAchievementEvent({ type: "expressions.sticker" });
```

- Features import only this function. They import no panel, store or toast code.
- The event type is a closed union, so a typo will not compile.
- It never throws, and it does nothing on the schools profile or on the server.

## What is stored

| Where | What | Never |
| --- | --- | --- |
| `localStorage["metapet:achievement-events:v1"]` (the ledger) | `{ version, counts: { "<event>": n }, reachedAt: { "<achievement id>": time } }`. In the browser test, the ledger was 701 bytes after all 12 achievements. | Captions, images, recipes, creation ids, genome, pet id, registration data |
| Pet record → `progress.achievements` (existing path) | `{ id, title, description, category, earnedAt }`, the same shape as every other achievement | Anything else. `recordEarnedAchievements` only accepts the 12 event ids and changes nothing else on the pet. |

- The ledger is read defensively: unknown keys, non-integer counts and foreign achievement ids are dropped.
- The Expressions creative workspace keeps its own storage. Achievements never read or write it, and "Clear local creative saves" does not touch achievements.

## How an unlock flows

1. A real action calls `recordAchievementEvent`. The ledger counter goes up. If a target is reached for the first time, the time is recorded and a toast is queued.
2. On pet routes, `AchievementUnlockWatcher` (mounted in `ClientBody`) waits for the registered pet to hydrate. It then copies reached ledger achievements into the store with `recordEarnedAchievements`, so the existing pet-record persistence saves them. The copy runs one task later, so the persistence subscription is already listening.
3. `/expressions` runs without loading the pet, so its unlocks wait in the ledger. The panel shows them as earned at once (it reads the ledger too), and they are copied into the pet record on the next pet route.
4. Care actions come from the store's own `feed` / `play` / `clean` / `sleep` actions. Each new `lastActionAt` value is one care event.

## The 12 achievements

| Id | Title | Real action that counts |
| --- | --- | --- |
| `care-first-feed` / `-play` / `-clean` / `-sleep` | First Snack, Playtime Pal, Squeaky Clean, Sweet Dreams | The first Feed / Play / Clean / Sleep care action |
| `playground-first-goal` | Gold Pad! | A finished playground shot that reached the gold pad |
| `playground-goals` | Physics Explorer | Five such shots. Misses do not count. |
| `expressions-first-sticker` | Sticker Maker | A finished sticker export: PNG/GIF/WebP in Stickers, a still PNG in Animation Lab, or a sticker pack or sheet from Export Vault |
| `expressions-first-animation` | Little Animator | Save recipe, or a GIF/WebP from Animation Lab, or saving or exporting a recorded performance |
| `expressions-first-meme` | Caption Crafter | Save template, or a finished export in Meme Machine |
| `expressions-first-comic` | Comic Creator | Save comic, Download comic, or Prepare print layout |
| `expressions-first-scene` | Scene Director | A finished export in Director |
| `expressions-first-export` | Saved to My Device | The first finished *download* (not a share sheet or print preview) |

- Exports count only after the file is produced. Cancelled, timed-out or failed exports count nothing.
- The copy is warm and effort-based. There are no streaks, timers, leaderboards, points to lose or "come back tomorrow" prompts.

## School and Field Mode

- `recordAchievementEvent` does nothing on the schools profile.
- `ClientBody` never mounts the watcher or the toast on school or Field Mode surfaces.
- On a schools build the panel hides the Care, Playground and Expressions categories, and `/app/activities`, `/expressions` and `/pet` stay unreachable because the route allowlists are unchanged.

## The toast

`AchievementToast` is a still toast, with no motion of any kind. That means it behaves the same with the device's reduced-motion setting or MetaPet's own Reduce Motion switch.

- It sits in an always-mounted `role="status"` / `aria-live="polite"` region and never steals focus.
- The "Nice!" button closes it from the keyboard.
- It closes on its own after 8 seconds unless the child is hovering over it or focused inside it.

## Verification

- `scripts/verify-achievements-events.mjs` drives every achievement from its real UI action in Chromium. It checks the announcement, the ledger contents, the save into the pet record (genome, registration proof, pet id and stage unchanged), reload and ledger-cleared restore, axe, no off-site requests and no page errors.
- `scripts/verify-achievements-schools.mjs` runs against a schools-profile build. With `SCHOOL_ROUTES_ONLY=1` it checks the school routes of a consumer build.

## Later steps (not in this PR)

1. **Behind the Picture set (teacher-marked).**
   - Up to five achievements, one per lesson: What Is Really in a Picture?, Ask Before You Share, Same Picture New Story, Credit and Remix, Patterns in Motion.
   - A teacher marks them off in the existing Field Mode classroom tools. It works per class or per alias and is stored in the classroom's existing local storage. It is never tied to online activity, the consumer pet or any account.
   - On the school side they would show in the classroom tools, not the consumer panel.
   - A consumer child could see them only if a teacher hands over a printed or exported certificate. They would not sync.
2. **Moss60 stars.**
   - A `moss60.pattern` event, reported through `recordAchievementEvent`, from the Moss60 lab and Living Mathematics when a child completes a pattern they identified.
   - It would feed a small star track like the mini-game mastery stars: derived from counters, with no streaks, and the geometry lock untouched.
3. **Unlock moment on the main stage.** Auralia plays a short celebration cue through the existing living director (`SceneCuePlayer`) when the toast shows on `/pet`. It would be skipped entirely when the device setting or the in-app Reduce Motion switch asks for stillness, and the toast stays the accessible record.
