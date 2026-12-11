# MetaPet public release checklist

Use this checklist when a release touches Body Forge, Vimana, or their shared pet runtime. The public entry point is [MetaPet](https://bluesnakestudios.com/pet). Run both feature flows on the **same preview deployment and browser profile** before promotion.

## 1. Identify the candidate and run the existing tests

- [ ] Record the candidate commit SHA and preview URL. Confirm the deployment serves that SHA. Record the current production deployment ID as the rollback target.
- [ ] Run the focused tests below from the repo root after installing dependencies with `npm ci`. Confirm the normal CI checks also pass for the candidate.

```sh
npm test -- --run \
  src/lib/releaseCoexistence.test.ts \
  src/app/pet/page.test.tsx \
  src/app/app/activities/page.test.tsx \
  src/components/body-forge/BodyForge.test.tsx \
  src/visual-dna/bodyForgeAdapter.test.ts \
  src/components/VimanaMap.test.tsx \
  src/lib/minigames/vimanaFlight.test.ts
```

## 2. Play through both features on the preview

Run the sequence at a phone width (390 px) and a desktop width. Use a test pet and keep the same browser profile throughout each run so reloads exercise saved state.

1. From `/pet`, choose **Evolved / Body Forge**, then **Open Body Forge**. Confirm the full workshop is present, including the body preview and **Aura lab**. Create a recognisable body by changing its silhouette, wings or colours. Click **Set inherited body** and verify that `/pet` displays the customised Evolved pet. Reload and check that the same body and form persist.
2. Use the exploration link on `/pet` to open `/app/activities?tab=vimana`. Under **Explore**, confirm **Vimana Field Atlas** opens with a connected map, selectable destinations and field details. Choose an unfinished destination, scan it and verify that the scan advances the field or updates the scan count. Click **Fly the route**, exercise steering and finish the flight. Check that the flight result is reported and the atlas remains interactive. Reload the activities route and verify the scan progress persists.
3. Return to `/pet` and confirm the forged body still matches the one saved in step 1. Reopen the workshop, make a second distinct change and save it. Reopen Explore and confirm that the atlas, flight controls and recorded progress are still there. Check for clipped controls, horizontal overflow and runtime errors across both screens.
4. Repeat the round trip in a separate profile preloaded with a known older test save. Use a previous-release save or a synthetic legacy Body Forge packet covered by the adapter test. Verify the old body appears correctly, can be updated, and remains after reload. Record the fixture version and whether existing Vimana progress was present and retained. The [consolidation evidence](../release-evidence/meta-pet-consolidation/validation.md) shows the expected Forge round trip and legacy-body behaviour.

## 3. Record the decision and check production

Put this record in the release PR or deployment notes, with screenshots or a short recording of the same-preview round trip.

| Evidence | Result |
| --- | --- |
| Candidate SHA, preview URL and rollback deployment ID | |
| Focused tests and CI | |
| 390 px round trip | |
| Desktop round trip | |
| Older save and fixture version | |
| Verdict, reviewer and date | |

Use **Pass**, **Fail** or **Blocked** for each check. Promote only when the candidate passes. If the workshop falls back to the minimal view, the Evolved body disappears after saving, or Explore shows the legacy launcher cards, capture the failure and retest both flows on the next candidate.

After promotion, confirm the public alias serves the tested SHA and run the same round trip on production with a disposable test profile. Record the production deployment and outcome. If production fails, use the recorded known-good deployment and recheck both features.

## Source map

| Area | Code |
| --- | --- |
| Public pet view and renderer selection | [Pet page](../../src/app/pet/page.tsx), [Pet runtime stage](../../src/components/PetRuntimeStage.tsx) |
| Forge workshop and saved anatomy | [Body Forge](../../src/components/body-forge/BodyForge.tsx), [Body Forge adapter](../../src/visual-dna/bodyForgeAdapter.ts) |
| Vimana entry point, map and flight | [Activities](../../src/app/app/activities/page.tsx), [Vimana map](../../src/components/VimanaMap.tsx), [Flight sequence](../../src/components/VimanaFlightSequence.tsx) |
