# Teacher-facing audit (2 December 2026)

Scope: everything a Years 3–6 teacher sees or uses in MetaPet School: the `/schools` overview, Field Mode (`/schools/field/*`), the parents and safeguarding pages, the Behind the Picture pack, the teacher-pack documents, the achievements in school builds, and the brand, licence and privacy wording. This is an automated and read-through audit by the MetaPet agent. It is not a classroom trial and not a child-safety or legal review.

## What was checked, and how

| Area | Method | Result |
| --- | --- | --- |
| Curriculum codes | Extracted every `AC9…` code in `src`, `docs` and `public/docs` (53 distinct) and looked each one up in the official ACARA v9 F–6 and 7–10 Word downloads (fetched 2 December 2026). | All 53 exist. |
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

## What remains, and needs Tom's decision

These are judgement calls. They were listed, not changed.

1. **"MetaPet School" or "MetaPet Schools".** The app pages and the footer say "School". The shell header, the parents page, 98 places in the docs and the Word downloads say "Schools". Three documents are titled "MetaPet for Schools". Pick one, then it is a single sweep.
2. **"Meta-Pet" with a hyphen** still appears in the lesson activity text students see ("Look closely at the Meta-Pet…") and on the older `/teachers` hub. It is the same brand question.
3. **"Pilot" or "free, permanent, not a trial".** The site says "Not a trial. No expiry." The parent note, staff brief and many governance and pilot documents describe a pilot. Teachers may read these as contradictory.
4. **Real names on paper.** Behind the Picture tells students to sign worksheets with "a first name or class alias". Field Mode says aliases only. The worksheets stay on paper, but the messages differ.
5. **Learning areas listed without matching codes.** Lessons list Mathematics, Oral language, Design and Technologies and Personal and Social capability, but the codes shown are only Digital Technologies and Health and Physical Education. Lesson 6 ("Design a Better Feature") shows Health and Physical Education codes only. A HASS mapping was never verified.
6. **Year band on the lesson screen.** Lesson 1's runner header says "Years 3–4"; everything else says Years 3–6.
7. **The older `/teachers` hub** (Teacher Hub, Learning Passport) is still on the school allowlist alongside Field Mode. It is a second teacher route with different wording. Decide whether to keep it.
8. **Duplicate sources.** The Word downloads are generated separately from the Markdown, so they can drift (this audit found one). Consider generating both from one source.
9. **The enquiry email** `bluesssnakestudio@gmail.com` was not touched (still awaiting confirmation that it is a typo).

## What was not verified

- **Real devices and real classrooms.** Nothing here was run on school hardware, a school network or a teacher's own device. Offline operation remains unverified, as the product already says.
- **A screen-reader and keyboard-only pass.** Only automated axe checks ran. Reduced-motion behaviour was not tested.
- **Full proofreading.** I read the overview, Field home, guide, safety, offline, parents pages and the first Behind the Picture lesson in full, and checked the curriculum codes and wording programmatically. I did not proofread all seven lesson scripts, the F–2, Years 7–8 and topical sets, or every pilot and governance document.
- **Whether a teacher can follow the start path unaided.** The path is short (overview → Start teaching → Lesson 1 in 15 minutes) but has not been watched with a real teacher.
