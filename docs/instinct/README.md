# Project Instinct · IN200

Blue Snake Studios · 26 December 2026 · Review only

## For Tom

Two pets can start with the same DNA. Give one gentle contact and play rhythm games with the other. Then leave both in the same room with exactly the same opportunities. In the example below the first chose play seven times, the second fifteen. Give both the gentle routine and the difference goes away. The pet keeps a few preferences if you let it. It never needs to remember a finger drawing, a name or how long you were away.

Try **Pet habits → Run twin experiment** under the consumer creature. Choose day 7 and compare the amber squares. Switch B to the gentle routine after day 30, then jump to day 90. The three patterns line up. The lab uses synthetic pets. You can leave remembering switched off and still try it.

The biggest limitation is how early the preferences settle. Repeating the same four encounters produced no further change after the first week at the measured checkpoints. We have evidence of reversible habits. We still need a blind recognition test to find out whether you can pick your pet out of a lineup just by watching it.

## Controlled twins

The [laboratory](../../src/pet/alive/twins.ts) generates a genome using seed 60 and decodes it once. A and C receive gentle, explore, gentle, gentle. B receives play, explore, rhythm, play. All three use the same clock, weather, garden visits, vitals, stage, seed and starting state. A day represents four encounters at 08, 12, 16 and 20 hours. The final encounter uses energy 35. The schedule is an accelerated fixture. It does not infer real player behaviour, simulate a full biological year or change the saved pet.

At each checkpoint a separate 120-turn test starts from rest-neutral drives, no recent input, playful mode, energy 75, mood 70 and January noon at home. Only the five learned values vary. Differences count mismatched choices at the same turn. Drift compares a pet with its own previous probe. C matches A on every probe including cues. Bytes measure the ASCII value of each serialised record, excluding its key, browser overhead, transient drives and the optional CSV.

| Day | A/B intent differences | A/C | A/B expression differences | Play A/B | Distinct cues A/B | Drift A/B | Bytes A/B |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 59 | 0 | 57 | 8 / 17 | 15 / 14 | — | 56 / 56 |
| 7 | 45 | 0 | 50 | 7 / 15 | 14 / 14 | 19 / 80 | 57 / 57 |
| 30 | 45 | 0 | 50 | 7 / 15 | 14 / 14 | 0 / 0 | 57 / 57 |
| 90 | 45 | 0 | 50 | 7 / 15 | 14 / 14 | 0 / 0 | 57 / 57 |
| 365 | 45 | 0 | 50 | 7 / 15 | 14 / 14 | 0 / 0 | 57 / 57 |

Day 1 favours gentle for A while B remains undecided. By day 7 gentle and play reach 12 respectively. The gap **shrinks** from day 1 and then stabilises. In the reversal run B adopts A’s schedule after day 30. Both action and cue differences fall to zero by the day 90 probe and stay there at day 365. The probe intentionally resets short-term state. Differences during training alone would confuse immediate responses with persistent preferences. A deterministic threshold crossing can alter later cooldowns, so the mismatch count is not a human recognition score.

**Save all simulated turns** exports 4,380 training and 1,800 probe events per run. Slots and probe indices are zero-based. The file name identifies seed, motif and reversal. No live history is exported. The replay test compares complete CSV strings.

## MOSS60 comparison

The [benchmark](../../src/pet/alive/instinct.test.ts) uses seeds 60–79 with both schedules at day 365. The inherited signature, seeded decision roll and training stay fixed. The candidate uses the existing 60 intersections to choose a side, add 0–216 ms to a cue and offset a pose variant. The alternative uses ordinary indexed seeded draws for side and a 0–9 offset. Investigation retains the approach side. Both versions use the same genetics and unmodified canonical structures.

| Measurement | MOSS60 | Seeded comparator |
| --- | ---: | ---: |
| Direction matches 60 turns apart, out of 2,400 | 2,192 | 1,194 |
| Mean distinct durations per 120-turn probe | 10 | 10 |
| Mean distinct catalogue cues per probe | 13.45 | 13.40 |
| A/B mismatches across 2,400 choices | 610 | 610 |
| A/C mismatches across 2,400 choices | 0 | 0 |

Keep the repeating movement motif for its rhythm. The timing range ties, the observed difference in cue variety is tiny and the entire intent sequence stays identical. These are descriptive results for a combined presentation change. No isolated timing speedup or cognitive advantage follows. Ordinary category comparison handles mimicry and the existing habitat clock handles weather. Additional MOSS60 pattern classifiers, weather models and new geometric renderers were deferred. No change to COOEE or cryptography. Procedural variation gives no evidence of consciousness, intelligence or security.

## Architecture and limits

- [Instinct](../../src/pet/alive/instinct.ts) is a pure step above Second Genesis. The genome signature fixes stride, caution threshold, beat accent, resting pose and object affinity. They can coincide between pets. No global uniqueness is promised.
- The eight 0–100 drives combine previous values with genetics, mood, energy, habitat and experience. Stimulation retains 67% of its prior value. The other drives blend 55% old with 45% target. Rest and waking precede active choices. Excess stimulation, low comfort or high rest pressure favour withdrawal. A play or ritual imposes a quiet turn. Calm mode limits active choices.
- The [stage](../../src/pet/alive/AliveContext.tsx) proposes one cue per idle opportunity. Only a cue accepted by the existing Alive director commits an ambient turn. Directed actions, blocked states and recording keep their existing priority. The director adds a bounded reach and gaze to the current pose, returning to centre. The existing Auralia, Evolved and Geometry renderers remain in charge of drawing.
- Seed, firefly and raindrop reuse the habitat clock. A familiar object biases approach. Investigation follows an approach when conditions permit, then the creature withdraws. A rain ripple, light and halo signal changes. This is stage movement and simple animation. The independent physics playground remains intact.
- The last three accepted activity categories can produce a repeated or alternating response on the next eligible ambient turn. A repeated action uses its established ritual. An alternating pattern uses the inherited accent. Figure eights and beat spacing use the existing local recognisers. The temporary stroke accepts up to 20 seconds with a 1,024-sample movement cap. No additional drawing classifier or biometric model is used.
- [Habit storage](../../src/pet/alive/habits.ts) keeps the original per-pet v1 record. No genome or saved-body migration. An accepted activity gains three, other activity scores lose one within 0–12 and garden preference moves one step within ±6. A unique leader at six becomes a favourite. No elapsed absence enters this calculation. The Lab’s events are synthetic and separate.

## Second Genesis verification

Starting point [3e24c03](https://github.com/Blackcockatoo/bss/commit/3e24c03ecf54be88e064f4af2d902104d6fae555). See [previous findings](../second-genesis/verification.md) and the [release checklist](../deployment/metapet-public-release.md). Three local builds separate the starting point, the reload fix alone and the Instinct candidate.

| Finding | Correction and retest |
| --- | --- |
| Consumer navigation failed when disconnected | The previous worker only handled Field navigation. A separate consumer cache now warms the exact /pet document and same-origin build assets after a server-approved visit. Reload returned 200 in both the intermediate and Instinct builds. |
| A consumer cache could outlive entry to a classroom | Field paths invalidate the consumer cache, including a generation guard for in-flight writes. The proxy clears the positive cookie on Field entry. The worker checks both the Field UI marker and a short-lived consumer marker before returning a new CSP nonce and HTML. The School host is excluded. The original Field Pack remains independent. |
| Initial Vimana result read zero immediately on reload | Saved progress appeared after IndexedDB hydration. The test waits for the actual saved count. No game progress code changed. At the starting revision all four combinations of 390 and 1280 px, fresh and synthetic v1 body, completed two shape saves and a steered flight with scans going from 0 to 2 and persisting. |
| Unreadable habit records and storage failures | Existing bounds reject bad JSON, missing or extra keys, oversized and invalid values. Tests simulate a failed write and verify the previous value survives. A real two-tab browser run combined simultaneous taps and propagated erase. A stale write cannot recreate an erased record. Hardware power loss was not simulated. |
| Existing creature identity | A disposable pet loaded from the starting build retained its ID, genome, proof and evolution stage. The learned exploration greeting returned on reload. Reduced motion yielded zero habitat animations and offline touch still worked. |

Offline support requires a completed warm-up, Cookie Store support, available cache space and the one-hour approval window. The fallback covers the exact /pet navigation. Other consumer routes, query variants and all optional dynamically loaded resources are outside this guarantee. The worker does not cache API responses for the consumer. Expired or missing permission fails closed. School host and Field-cookie tests run in the proxy suite. A local browser result alone cannot certify every browser, deployment profile or offline transition.

## Privacy and safety

The consumer stage is the only integration point. No new accounts, notifications, analytics, rewards, penalties for absence, data collection service, payments, classroom flows, psychological inference or AI provider. Play, rest and affection describe simulated state. There is no claim about the person using the device. Timing and weather use the local clock without location. The independent greeting-side option remains under Living interactions. Pause motion stops new ambient decisions and the director's activity updates. Erase and switch off habits clears the five learned values and the current episode. Turn off greeting-side memory separately.

The two-build browser check observed no external origins, no non-GET requests and no requests during the sampled habit interaction. Loading and warming a page does make ordinary same-origin document and asset requests. No raw stroke or tap history enters the five-value record. These observations cover the exercised local flows. They cannot rule out hosting logs, unrelated integrations, browser extensions or a compromised device. No change to access terms, lesson materials, teacher controls or student data handling was requested or made.

## Creative comparison

| Second Genesis | Instinct |
| --- | --- |
| ![Same Auralia at the starting revision](before.png) | ![Same Auralia on the candidate](after.png) |

Frames from one saved Auralia at different instants. The existing creature artwork is unchanged. To see the new behaviour, leave the stage visible in playful mode. Watch for a glance, a lean towards the object, an investigation and a withdrawal. Change to calm mode or pause to see the difference. The screenshots alone cannot establish that an action was learned.

![Seed 60 twin comparison](twins.png)

Repeat the paired routine test above to compare the choices independently of the illustration. The colour rows read left to right. Each square is one decision.

## Reproduction

Use two independent checkouts, the pinned starting point and the candidate. In each, run npm ci and npm run build. Serve the starting point on loopback port 3209 and the candidate on 3211. Use Playwright Chromium, optionally setting EXPRESSIONS_CHROMIUM and EXPRESSIONS_CHROMIUM_ARGS. The browser checks use disposable profiles. Keep these scripts away from real player and classroom data.

```sh
npm test -- --run --maxWorkers=4
npm run lint
npm run check:geometry-sprite-lock
INSTINCT_TRACE=1 npx vitest run src/pet/alive/instinct.test.ts --silent=false --reporter=verbose
GENESIS_SHOTS=/tmp/genesis node scripts/verify-genesis.mjs
node scripts/instinct-lab.mjs
node scripts/instinct-profile.mjs
BASELINE=1 INSTINCT_URL=http://127.0.0.1:3209 INSTINCT_SHOTS=/tmp/prior node scripts/instinct-profile.mjs
node scripts/verify-instinct.mjs
node scripts/verify-alive.mjs
```

### Forge, Vimana and older saves

The local Instinct build completed 390 px and 1280 px round trips with both blank and older synthetic saves. The v1 fixture named Legacy Save used body width 101 and bean shape. Each profile started with zero scans. A manta save, reload, unfinished destination, scan, flight with left-lane input, completion and reload left two scans. A second save changed the shape to crystal and the atlas retained both scans. The script checked the workshop, Aura lab, post-reload stored shape, flight controls, page errors and horizontal overflow. The fixture did not start with pre-existing Vimana progress.

![390 px older-save workshop, pet, atlas, workshop and changed pet](mobile.png)

![1280 px older-save pet, atlas and changed pet](desktop.png)

Reduced-size local screenshots show the atlas before flight completion. The final scan count comes from the automated reload assertion. These are disposable test pets.

## Release decision

Review only. Both production projects were on c01889075b05f69ca8454f2d3fbdf28fdc91dd79 at baseline. Consumer rollback reference is dpl_7fgU6o51Pe1mQdpLB96gW6KGydcY and School is dpl_JA1AjJ8mb7ibjDrYDG3zSq9LE7Vz. Neither project was promoted. The authenticated same-preview checklist, physical handset profile and owner decision remain open. No deployment protection or domain settings have been changed.

## Deliverable register

| # | Result | Evidence and limits |
| ---: | --- | --- |
| 1 | PARTIAL | Second Genesis verification above. The local browser checks do not replace an authenticated preview run or physical device. |
| 2 | PASS | feature/project-instinct descends from the pinned base. First implementation commit ed7d27a. |
| 3 | PASS | Eight bounded drives and one director. The 100,000-turn test saw 27 valid cues with no adjacent duplicates or rest conflicts. |
| 4 | PARTIAL | Inherited traits and bounded learned differences measured. Recognition by people remains untested. |
| 5 | PASS | Existing seed, firefly and rainfall interact with intent, gaze, approach, withdrawal and ripple. |
| 6 | PASS | Stage taps, local figure eight and category tests. The optional gesture vocabulary remains deliberately small. |
| 7 | PARTIAL | Direction, timing and pose comparison above. Further pattern, environmental and geometric studies are deferred. |
| 8 | PASS | Five horizons, neutral probes, identical control, reversal, deterministic replay and local CSV. |
| 9 | PASS | First implementation passed 1,792 tests in 270 files. Additional worker isolation test passed separately. Geometry sprite lock passed. |
| 10 | PASS | Privacy and safety report above, scoped to reviewed changes and observed local traffic. |
| 11 | PARTIAL | Emulation measurements below. Physical handset measurements are blocked. |
| 12 | PASS | Paired same-pet captures, twin visualisation and Forge walkthrough images. |
| 13 | PASS | Architecture, limits, source links and reproduction above. |
| 14 | PASS | Plain-English explanation and trial for Tom above. |
| 15 | PASS | Both protected previews reached READY for ed7d27a. Verify latest SHA and deployment status in the accompanying handover. Signed-in hosted gameplay is still a release gate. |

## Mobile performance and interaction

Chromium 158 via Playwright, 390 × 844 at 1×, touch enabled, GPU compositing disabled. Each profile samples eight seconds of animation callbacks after settling. The heap is Chromium’s coarse used JS heap estimate in decimal MB. Latency is pointer release to a DOM status update for one object tap per form. It excludes display latency. Write counts instrument only the Genesis localStorage key. They do not include ordinary registry, cache or IndexedDB writes.

The first comparison under contention measured 7.9 fps with a 283.3 ms p95 interval for the previous saved Auralia and 6.3 fps with 350.1 ms for Instinct over five seconds. In a separate eight-second pass under load, Auralia, Evolved and Geometry measured 5.2, 9.6 and 5.9 fps. Their p95 intervals were 350, 200 and 316.5 ms. This host was also running tests. These low rates are a reason to keep physical profiling open.

The first stage rhythm check timed out during page setup. Waiting for the touch surface to settle and checking its hit target before tapping yielded a three-beat reply. Two drawn eights in one stroke produced a mirrored response. The first lab screenshot revealed a single long column of 120 rows per pet on mobile. The comparison now uses a 20 × 6 vector grid per pet with a layout regression assertion.

After the layout correction the browser verified all 360 squares and exported a 6,180-row CSV without the header count. A separate run of the broad Alive script under load timed out waiting for an Auralia recording reaction. This is distinct from the passing direct-stage gesture checks. See the handover for the isolated rerun outcome.

### Candidate repeat after the build finished

| Renderer | fps | p95 interval, ms | Heap before / after, MB | Tap to status, ms | Idle / enable + tap writes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Auralia | 22.6 | 83.3 | 21.7 / 21.7 | 12 | 0 / 2 |
| Evolved | 25.7 | 83.3 | 18.2 / 18.2 | 39 | 0 / 2 |
| Geometry | 16.9 | 100 | 17.1 / 17.1 | 51 | 0 / 2 |

No observed page errors, external origins, non-GETs or horizontal overflow in this repeat. The Auralia stage remained interactive after an offline 200. After visiting Field, the same disconnected navigation returned 503 with no consumer stage. Heap values are bucketed and the sample is short. No leak or handset performance conclusion follows. Prioritise measuring Geometry on a real device before promotion.
