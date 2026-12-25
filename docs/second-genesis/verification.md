# Second Genesis verification · 25 December 2026

Preview review only. Use the [public release checklist](../deployment/metapet-public-release.md) before any separately authorised promotion.

## Same Auralia, two builds

These are real frames from a disposable Chromium profile at 390 × 844. The candidate loaded the baseline pet through IndexedDB and local storage. The ID, genome, proof and evolution stage matched. The frames show different instants of the existing animated renderer. The habits panel is a separate example after two successful inspections.

| Before | After | What the pet remembers |
| --- | --- | --- |
| ![Baseline stage](before.png) | ![Stage with seed](after.png) | ![Exploration preference](habits.png) |

## Replay and stress tests

Local production builds succeeded. Baseline passed 1,780 tests across 268 files. Candidate passed 1,787 across 269. The seven additional tests include a 100,000-turn simulation across 20 deterministic signatures with varying light, energy, interaction, garden and mode. It selected 25 valid catalogue cues and produced zero adjacent duplicates or rest-state mismatches. Maximum observed serialised preference size was 58 ASCII bytes in this simulation. Input is capped at 128 characters. This exercises the decision function, not 100,000 rendered frames.

### Controlled comparison

The test fixture uses the default strand signature, director seed 81 for the old policy, a fixed personality, noon in January, energy 70 and mood 65. Results are event counts over 1,200 decisions. The old policy repeated its previous expression 97 times. The new policy did so zero times because of the explicit duplicate check.

| New policy | Playful turns | Distinct cues | Same direction after 60 turns out of 1,140 |
| --- | ---: | ---: | ---: |
| Conventional seeded directions, equal strand weights | 393 | 16 | 571 |
| MOSS60 and neutral habits | 386 | 16 | 1,140 |
| Same signature after gentle contact | 285 | 16 | 1,140 |
| Same signature after play | 443 | 16 | 1,140 |

MOSS60 was retained for a visible repeating direction motif derived from the existing pet geometry. Repetition follows by construction. It did not increase catalogue coverage. The comparator holds the seeded sampler constant and replaces both the four strand weights and the direction signal. It cannot attribute a play-count difference to either change in isolation. There is no claim of better cognition, security or computational performance.

First eight cues in the old idle policy were explore, zoomies, shimmer, explore, zoomies, cheeky, cheeky, stretching. The new neutral sequence was lotus, spiral, mandala, peace, dance, shimmer, question, wink. Gentle training gave lotus, shimmer, mandala, peace, dance, shimmer, mandala, wink. Play training gave lotus, shimmer, question, peace, dance, shimmer, question, wink.

## Mobile and browser results

Playwright Chromium 158 with touch emulation, 390 × 844 at 1×, GPU compositing disabled. Five seconds of requestAnimationFrame intervals per page after settling. Two paired samples on a shared host with other tests running. These measure browser callback cadence, not physical display throughput.

| Run | Baseline fps / p95 interval | Candidate fps / p95 interval |
| --- | --- | --- |
| A | 20.9 / 100 ms | 21.3 / 100 ms |
| B | 35.3 / 50 ms | 27.2 / 83.3 ms |

Zero horizontal overflow. The variability and slower second candidate run warrant testing on a real mid-range handset. No speedup claim. A separate forced SwiftShader baseline managed only 0.5 fps and timed out taking a screenshot. It was unsuitable for comparison.

## Privacy, failure handling and release limits

- No habit entry after tapping with memory off. Enabling and two object taps produced zero observed requests. The replay traversed both loopback origins with no external origin, non-GET request or page error observed. This is a bounded browser check. It does not cover every route, a real hosting stack, extensions or all possible traffic.
- An explorer greeted with Discovery after reload. Two concurrent tabs advanced exploration from 6 to 12 and both reflected erase. Malformed JSON produced a recovery option. Simulated failed writes preserved the prior value. A queued update after deletion could not recreate it. Power loss and damaged device storage were not physically tested.
- Reduced motion disabled the new habitat animations. Offline touch and writes worked on the open page. A disconnected full reload of /pet failed. The preference and original pet survived reconnection. Existing offline navigation is scoped to Field Mode. Do not serve a stale consumer shell around the classroom boundary.
- No consumer director or habits panel appeared on /schools/field. School documentation, claims and Geometry sprite checks passed. No school lessons, pricing, access, accounts, crypto or offline cache policies changed. This is not a complete school deployment certification.
- A first browser pass found that help text matched a second performance-panel selector. Wording changed and the recorded interaction reopened and exported as GIF. The director now delays double-tap learning to avoid counting the beginning of a three-beat phrase twice. A rebuild interrupted the first Studio export run. GIF and animated WebP passed on the finished build.
- A full drawing run exceeded the gesture test timeout under contention. Check that flow again in isolation. The protected-preview Forge → Vimana → Forge mobile, desktop and older-save checks, hardware performance and offline navigation remain release gates. No production approval is implied.

## Reproduction

Run npm ci and npm run build in independent checkouts of c0188907 and the candidate. Start the former on loopback port 3209 and the latter on 3211. Use a Playwright Chromium install or set EXPRESSIONS_CHROMIUM and EXPRESSIONS_CHROMIUM_ARGS. The browser test creates disposable pets and copies only its own baseline profile into the candidate origin.

```sh
CI=1 npm test -- --run --maxWorkers=4
npm run lint
npm run check:geometry-sprite-lock
GENESIS_TRACE=1 npx vitest run src/pet/alive/genesis.test.ts --silent=false --reporter=verbose
GENESIS_SHOTS=/tmp/genesis node scripts/verify-genesis.mjs
node scripts/verify-alive.mjs
EXPRESSIONS_TEST_URL=http://127.0.0.1:3211 node scripts/verify-expressions.mjs
node scripts/verify-physics-playground.mjs
```
