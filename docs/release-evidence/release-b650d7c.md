# MetaPet public release evidence — `b650d7c`

- **Date:** 29 December 2026 (Australia/Melbourne, UTC+11)
- **Candidate commit:** `b650d7ce79c8eb95892ed0144756064ed4b8b4a0` (`origin/main`)
  - Includes Second Genesis (`4506f3e` / `3e24c03`), Project Instinct (`ed7d27a` / `dcd89a8`), and Bedrock (`0576484` / `b650d7c`).
- **Release checklist:** [`docs/deployment/metapet-public-release.md`](../deployment/metapet-public-release.md)
- **Production promotion action:** **Not promoted / not redeployed.** GitHub Deployments and live production bundle verification confirm `bss` and `bss-l8cw` already auto-deployed `b650d7c` to production on 27 December 2026 (AEDT). Additionally, Vercel MCP access to team `tom-s-projects-6a215d3d` (`team_jkDuhIgRfYxSQGbbwA9oRXdw`) returned `403: forbidden` pending owner team-access re-authorization, so no Vercel API promotion or settings calls were made.

## Deployment & rollback record

| Project / Target | Status at check | Commit SHA | GitHub Deployment ID / URL | Baseline rollback ref (from `docs/instinct/README.md`) |
| --- | --- | --- | --- | --- |
| `bss` (Production) | Live (`success`, 27 Dec 2026 09:57 AEDT) | `b650d7c` | `8870723409` — `https://bss-6wafyq2sr-tom-s-projects-6a215d3d.vercel.app` (protected) | `c018890` / `dpl_7fgU6o51Pe1mQdpLB96gW6KGydcY` (GH `8599207586`) |
| `bss-l8cw` (Production) | Live (`success`, 27 Dec 2026 10:00 AEDT) | `b650d7c` | `8870756337` — `https://bss-l8cw-l55omo7yh-tom-s-projects-6a215d3d.vercel.app` (protected) | `c018890` / `dpl_JA1AjJ8mb7ibjDrYDG3zSq9LE7Vz` (GH `8599369218`) |
| `bluesnakestudios` | Unverified (Vercel MCP `403`) | Unknown via API | Not listed in GitHub Deployments for `b650d7c` | Pending Vercel team authorization |
| `bss` (Preview) | `success` (26 Dec 2026 22:46 AEDT) | `b650d7c` | `8861324306` — `https://bss-pmbgy9j6q-tom-s-projects-6a215d3d.vercel.app` (protected) | — |
| `bss-l8cw` (Preview) | `success` (26 Dec 2026 22:43 AEDT) | `b650d7c` | `8861291278` — `https://bss-l8cw-2t71a7rcd-tom-s-projects-6a215d3d.vercel.app` (protected) | — |
| Public consumer alias | Live (`200`) | `b650d7c` (verified via live JS chunks) | `https://www.bluesnakestudios.com/pet` | — |
| Public school alias | Live (`200`, redirects to `/schools/field`) | `b650d7c` (verified via live JS chunks) | `https://www.metapet.school` | — |

Live bundle confirmation:
- `https://www.bluesnakestudios.com` serves Project Instinct (`"Run twin experiment"`, `"Pet habits"` in `/_next/static/chunks/631-a2e710a25563de06.js`) and Bedrock `0576484` (`"Check your downloads for the backup"` in `/_next/static/chunks/app/schools/field/offline/page-5eca8a3420151a8b.js`).
- `https://www.metapet.school` serves Bedrock `0576484` (`"Check your downloads for the backup"` in `/_next/static/chunks/app/schools/field/offline/page-5eca8a3420151a8b.js`).

## Release evidence table

| Evidence | Result | Notes |
| --- | --- | --- |
| Candidate SHA, preview URL and rollback deployment ID | **Blocked** (partial) | Candidate `b650d7c` and GitHub Deployment URLs/IDs recorded above, and both public production aliases confirmed serving `b650d7c`. Exact Vercel `dpl_...` IDs, `bluesnakestudios` project state, and authenticated access to the protected `*.vercel.app` preview URLs are blocked by Vercel MCP `403` on team `tom-s-projects-6a215d3d` (`team_jkDuhIgRfYxSQGbbwA9oRXdw`). |
| Focused tests and CI | **Pass** | `npm ci` exit 0; focused Vitest suite (7 files, 55/55 tests) passed; `npm run lint` (`check:school-docs`, `tsc --noEmit`, `eslint src`, `check:school-claims`) exit 0; `npm run check:geometry-sprite-lock` passed; `npm run check:school-claims` passed. GitHub CI on `b650d7c` (Build, Unit tests, Lint) all `success`. |
| 390 px round trip | **Pass** (on live `b650d7c` production) | Playwright Chromium (disposable profile, 390×844) on `https://www.bluesnakestudios.com`: Evolved / Body Forge opened full workshop with Aura lab & SVG preview; forged `manta` + `moth` saved to `v3`, mounted `visual-dna-pet-runtime` on `/pet`, persisted across hard reload. Explore (`/app/activities?tab=vimana`) showed Vimana Field Atlas (8 routes); scanned Harmonic Springs (`0 → 1`); completed **Fly the route** with steering (`Passed 1 of 3 gates. Flight complete.`, scans `1 → 2`, atlas remained interactive); persisted across reload (`2`). Returned to `/pet` (body matched), forged second change (`hourglass` + `blade`), saved, reopened Explore (atlas, flight controls & 2 scans retained). Zero page/console errors, zero horizontal overflow (`390/390`), zero clipped controls. |
| Desktop round trip | **Pass** (on live `b650d7c` production) | Playwright Chromium (separate disposable profile, 1280×800) on `https://www.bluesnakestudios.com`: identical full round trip passed end-to-end (`manta` + `moth` → reload → Harmonic Springs scan `0 → 1` → flight `1 → 2` → reload `2` → `/pet` match → `hourglass` + `blade` → Explore retained). Zero page/console errors, zero horizontal overflow (`1280/1280`), zero clipped controls. |
| Older save and fixture version | **Pass** (on live `b650d7c` production) | Separate disposable profile (1280×800) preloaded with existing Vimana progress (1 scan) and legacy pre-version fixture `bss:meta-pet:body-spec:v1` (`"Legacy Save"`, `shape: "toroid"`, `bodyWidth: 101` from `src/visual-dna/bodyForgeAdapter.test.ts`). Loading `/pet` migrated `v1 → v3` with `migratedFrom: "v1"` and removed the `v1` key; updating to `manta` in Body Forge and reloading persisted `manta`; Vimana scan count (`1`) was retained. Zero page errors. |
| School isolation (`metapet.school`) | **Pass** | Separate disposable profile (1280×800) on `https://www.metapet.school`: `/pet` and `/expressions` both redirected to `https://www.metapet.school/schools/field`. Zero consumer stages (`visual-dna-pet-runtime`, `auralia-pet-runtime`, Body Forge) served. Zero page errors, zero horizontal overflow (`1280/1280`), zero clipped controls. |
| Physical handset test | **Not tested** | Automated headless Chromium only; no physical phone or screen-reader pass was run. |
| Verdict, reviewer and date | **Blocked (Vercel team auth) / Live production verified** | Automated checks and live `b650d7c` production verification passed on 29 December 2026 (Grok Bot). No promotion or redeploy performed; Vercel team access re-authorization needed if exact Vercel API deployment IDs or protected preview URL testing are required. |

## Verification captures

Key captures from the live `b650d7c` verification run (full set also saved locally in `/workspace/release-b650d7c-shots/`):

- `release-b650d7c/390px-1-forge.png` — Full Body Forge workshop at 390 px
- `release-b650d7c/390px-3-pet-reloaded.png` — Forged `manta` + `moth` Evolved pet persisted after reload at 390 px
- `release-b650d7c/390px-6-vimana-after-flight.png` — Vimana Field Atlas after scan and completed flight at 390 px
- `release-b650d7c/school-isolation.png` — `metapet.school` isolation redirect to `/schools/field`
