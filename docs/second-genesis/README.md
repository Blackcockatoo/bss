# Second Genesis · Blue Snake Studios CV100

## For Tom

Try this with the same creature in two fresh browser profiles. On the consumer pet page open **Pet habits** and choose **Remember pet habits**. In one profile let the pet investigate the floating light a few times. In the other, use slow strokes or holds. Reload with a rested, healthy pet in Playful mode. The explorer can greet you with Discovery. The gentler pet can greet you with Shimmer. Switch forms and it is still the same pet.

Try the moonlit garden. The light changes, and in clear weather there is a firefly to follow. Sometimes the little object is a raindrop. Offer it to the pet. Watch the first quiet moment afterwards. Tap three beats and let it answer. The pet has its own pace and will settle after play.

Leave for as long as you like. These preferences do not fade with time. Open the panel to see the four activity meters, place preference and last quiet moment. **Erase and switch off habits** removes all five values together. The older greeting-side preference has a separate switch in Living interactions. The simulation uses a few simple rules. It has no awareness and makes no judgement about its owner.

[Evidence, demonstrations and limits](verification.md)

## Baseline and scope

The starting point for both domains was Blackcockatoo/bss at c01889075b05f69ca8454f2d3fbdf28fdc91dd79. The consumer deployment was dpl_7fgU6o51Pe1mQdpLB96gW6KGydcY and School was dpl_JA1AjJ8mb7ibjDrYDG3zSq9LE7Vz. Both were READY. Main already contained Expressions Studio (#201), Project Alive, the three renderer paths, care and evolution gates, a local greeting-side habit, rhythm replies, moonlit garden, interactive physics and genome-derived movement. The baseline built and passed 1,780 tests in 268 files.

The branch inventory covered 267 refs. Relevant lines included feature/bss-expression-studio, fix/project-alive-stage-gestures, feature/expressions-phase6-polish, feature/project-forge-first-slice-20261025, salvage/moss60-observatory and feature/project-symbiosis. The 12 open pull requests at inspection concerned dependencies or CI. Baseline functionality was checked in main. A branch name alone does not establish that its work is outstanding. No historical branch was incorporated wholesale. COOEE, Symbiosis and experimental cryptography remain outside the learning loop.

## How one turn works

1. PetRuntimeStage restricts the interactive director to the consumer pet route and excludes the School host and child-safe build. The existing registry remains the authority for pet identity, genome, traits, evolution and form. The new feature has no save migration.
2. AliveProvider supplies the existing genome-derived signature and personality, current vitals, cocoon flag, maturity, mode and local habitat. The pet has a transient most recent activity. A completed three-beat reply takes priority over its two-tap prefix. Directed cues, passive animation and recording do not teach new preferences.
3. genesis.ts chooses among gentle contact, rhythm, exploration and play. Genes and learned weights share the decision. A recent interaction can guide the next quiet response. Low energy or a cocoon wins over dance. After rest comes waking. Unprompted play settles unless dance is selected. Affection softens movement, energy affects amplitude and timing, and the four evolution stages add up to 270 ms of deliberation. Each decision selects a Studio expression. An adjacent duplicate is advanced within its pool.
4. The existing director arbitrates gestures, care, recording and ambient motion. Only an accepted ambient cue advances the turn index. The renderer continues to interpret the same expression and movement frame. No separate rendering loop was introduced. The previous moment and index are session state. Changing form or reloading starts a fresh performance with the saved preferences.
5. Habitat uses local hour, month, the garden switch and the pet seed. It simulates southern seasons and rain without GPS or a weather service. Eight CSS particles and a 48 px keyboard-accessible object use the same direction as the pet. The atmosphere stops animating when paused, offstage or reduced. Existing physics outcomes can prompt curiosity. The home and garden affinity affects settling and rest. There is no new world map or physical simulation.

## Memory contract

One localStorage entry per pet and origin, keyed by metapet:genesis:v1: plus the existing pet ID. Absence means off. Four integer affinities start at zero. Each accepted experience adds three to one and subtracts one from the others, bounded to 0–12. Home or garden shifts a signed fifth value by one within −6 to 6. A unique leader at six earns a greeting and a matching alternate gesture reply. A tie clears the favourite. No dates, gesture paths, tap timing, histories, identifiers beyond the existing pet key, names or psychological scores are stored.

Read, validate and update under a per-pet Web Lock. Each change writes one complete value. Re-read inside the lock so queued activity cannot recreate an erased value. Storage and pageshow listeners refresh the other tab. Missing Web Locks prevent enabling or updating memory, while erase remains available. Invalid, oversized and inaccessible records fail closed. If writing fails the panel explains that the prior record may remain. Browser clearing or switching origins loses these preferences. They are outside registry backup, registration proof and genome export. Local storage is accessible to other scripts on the same origin.

No new remote model, account, telemetry, student profiling, money, notifications, streak, absence penalty or classroom feature. Existing care simulation and school policy are separate. The consumer tutorial remains available through Replay tutorial.
