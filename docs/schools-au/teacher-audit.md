# Teacher-facing audit (2 December 2026)

Scope: everything a Years 3–6 teacher sees or uses in MetaPet School: the `/schools` overview, Field Mode (`/schools/field/*`), the parents and safeguarding pages, the Behind the Picture pack, the teacher-pack documents, the achievements in school builds, and the brand, licence and privacy wording. This is an automated and read-through audit by the MetaPet agent. It is not a classroom trial and not a child-safety or legal review.

## What was checked, and how

| Area | Method | Result |
| --- | --- | --- |
| Curriculum codes | Extracted every `AC9…` code in `src`, `docs` and `public/docs` (53 distinct) and looked each one up in the official ACARA v9 F–6 and 7–10 Word downloads (fetched 2 December 2026). | All 53 exist. After the decisions below added codes, a second check found 65 distinct real codes in the repository, and all 65 exist in the official files. |
| Curriculum wording | Compared 138 quoted descriptions against the same ACARA files. | One mismatch ("codeveloped"). Fixed. |
| Field Pack smoke test | `npm run smoke:field-pack` against a schools-profile build and a default build. | Passes on both (113 routes, 7 lessons, 7 printable fallbacks). The "expects 7 pages but fails on main" problem did **not** reproduce on current main. |
| `/schools/field` in a school-only build | Browser load of the schools-profile build. | **Bug confirmed and fixed** (see below). |
| Achievements in school mode | `scripts/verify-achievements-schools.mjs` on both builds. | Passes: consumer achievement routes are unreachable on the schools build, no toast or ledger on school pages. |
| Expressions boundary | Fresh browser visit to `/expressions` on a schools build. | Redirects to `/schools`. |
| Accessibility (automated) | axe-core (WCAG 2.0/2.1 A and AA) on 14 teacher pages, desktop and phone viewports. | Found real problems; all fixed. Final run: clean on all 14. Automated checks find only part of what a person would. |
| Screenshots | Desktop and phone, in `/workspace/teacher-audit-shots/` (on the box, not committed). | Reviewed. |

## What was fixed

1. **`/schools/field` bounced to `/schools` in a school-only build.** The school policy allowed the prefix `/schools/field/` but not the bare `/schools/field`, so the client guard sent teachers away from the Field home. The bare path is now in the school policy. It is a narrow widening: consumer routes such as `/shop` and `/expressions` stay blocked, and a test covers both.
2. **`/schools`, `/schools/parents` and `/school-game` (the Classroom page) were unreadable in a school-only build.** They are written in light-on-dark colours, but the school-only root carries the light theme. The result was white text on a near-white page (contrast 1.04:1 on the main heading). The three pages now scope the dark tokens to themselves. The default build was already dark, so it does not change.
3. **Unlabelled buttons on the Classroom page** (the "add learner alias" plus button and the intro close button) now have accessible names.
4. **Low-contrast text** in the footer links, the Field header tagline, the Classroom page, the intro dialog and the "Empty" badges on the local-data page was raised to at least 4.5:1.
5. **The footer claimed MetaPet School "runs offline-first".** The Offline Pack page itself says offline use has not been verified on school hardware. The footer now says "local-first", which matches what has been verified.
6. **The Teacher Guide (in the app, the Markdown and the Word download) had no time, device, printing or evidence information.** It now opens with Quick facts: time per lesson (15 or 20 minutes for the core seven, about 50 for Behind the Picture), one whole-class screen, no accounts, what to print, light evidence only, and the offline caveat. The in-app guide also links to the Behind the Picture pack.
7. **Behind the Picture was missing from the teacher downloads** on `/schools` and the classroom-teacher reading path. It is now listed.
8. **Lesson cards were described as "20-minute"** in the downloads list; Lessons 1 and 2 are 15 minutes. Corrected to "15–20 minute".
9. **The student reflection sheet asked for "Name or alias".** Everywhere else says aliases only. It now says "Class alias" (Markdown and Word).
10. **The parent note Word download used the studio's logo abbreviation in running text.** The brand rule says plain "Blue Snake Studios". It was regenerated from the corrected source.
11. **One wording typo** in the curriculum text for AC9TDI6P01 ("codeveloped" is "co-developed" in ACARA).

## Decisions from Tom (resolved 2 December 2026)

Tom answered the open questions on 2 December 2026. Each one is now applied on this branch.

1. **Name: "MetaPet School" everywhere.** The site, the Markdown docs and the Word downloads now say "MetaPet School" (singular). Documents once titled with the plural or "for Schools" form were renamed. The hyphenated "Meta-Pet" was replaced with "MetaPet" in the student lesson text and in the school pages. The claims audit now fails the build if the plural, the "for Schools" form or the hyphenated form comes back. The CI job named "Smoke Gate" keeps its existing name, because renaming it would change a required check. **Not changed:** the consumer app's own "Meta-Pet" strings (translations, share text, and the tests that assert them). They are outside the school surfaces.
2. **"Pilot" versus "free, permanent, not a trial".** The parent note and staff brief now say MetaPet School is free for every school, permanently, and is not a trial. Visible "pilot" wording on school pages was reworded (parents, safeguarding, Classroom, the loading screen, the Classroom Manager, privacy text and the home-page school button in English, Japanese and Hindi). The Word downloads were regenerated. In the "pilot" document set (prospectus, runbook, interview guide and the rest), "pilot" is kept where it means a short, structured evaluation a school or researcher may choose to run, and each of those documents now opens with a note saying so. The prospectus Word file carries the same note. The file names and web addresses were not changed, so existing links still work.
3. **Behind the Picture: "class alias only".** The pack, the printable worksheets, the Markdown and the checks now say "class alias only", matching Field Mode. A test fails if "first name" returns to the sessions.
4. **Curriculum codes for every learning area a lesson names.** Added codes were looked up in ACARA's official v9 F–6 Word downloads, and the wording is quoted from them (see "Lesson-specific links to other learning areas" in the curriculum overview). Lesson 1 gained English (`AC9E4LY02`, `AC9E6LY02`). Lesson 3 gained Mathematics (`AC9M4ST02`, `AC9M6ST01`). Lesson 5 gained Digital Technologies (`AC9TDI4P09`, `AC9TDI6P10`). Lesson 6 gained Digital Technologies (`AC9TDI4P03`, `AC9TDI6P04`) and Design and Technologies (`AC9TDE4P02`, `AC9TDE4P04`, `AC9TDE6P02`, `AC9TDE6P04`). Lesson 7 gained Mathematics (`AC9M4P02`, `AC9M6A03`). Personal and Social capability is a General Capability and has no content-description codes, so it was removed from the lesson "learning areas" lists and is described in words only. The Mathematics links for Lessons 3 and 7 are the loosest fit and should be confirmed by a teacher. The Lesson 1 header and the classroom settings now default to Years 3–6 (Years 3–4 and Years 5–6 remain selectable).
5. **The older `/teachers` and `/teach` hub is off the school allowlist.** In a school-only build and under Field Mode, any `/teachers…` or `/teach…` address now redirects to `/schools`. The Field Mode exit button always returns to `/schools`. Tests cover the policy and the redirect. The consumer build still serves the hub, and the analytics exclusion for it is unchanged.
6. **No change was needed** to the enquiry email address on the school pages and documents.

## What remains open

- **Duplicate sources.** The Word downloads are generated separately from the Markdown, so they can drift (this audit found one case). Consider generating both from one source.
- **Consumer "Meta-Pet" strings** outside the school surfaces are untouched (see decision 1).
- **A Humanities and Social Sciences mapping** was never verified. No lesson lists that learning area, so none was added.

## What was not verified

- **Real devices and real classrooms.** Nothing here was run on school hardware, a school network or a teacher's own device. Offline operation remains unverified, as the product already says.
- **A screen-reader and keyboard-only pass.** Only automated axe checks ran. Reduced-motion behaviour was not tested.
- **Full proofreading.** I read the overview, Field home, guide, safety, offline, parents pages and the first Behind the Picture lesson in full, and checked the curriculum codes and wording programmatically. I did not proofread all seven lesson scripts, the F–2, Years 7–8 and topical sets, or every pilot and governance document.
- **Whether a teacher can follow the start path unaided.** The path is short (overview → Start teaching → Lesson 1 in 15 minutes) but has not been watched with a real teacher.
