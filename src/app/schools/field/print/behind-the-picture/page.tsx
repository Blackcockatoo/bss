import type { Metadata } from "next";

import {
  BehindThePictureTeacherPlan,
  BehindThePictureWorksheet,
  PixelCreature,
} from "@/components/field-mode/BehindThePictureDocuments";
import { PrintLessonButton } from "@/components/field-mode/PrintLessonButton";
import {
  FIELD_MODE_HOME_PATH,
  FIELD_MODE_LESSONS_PATH,
} from "@/lib/childSafeBaseline";
import { enforceChildSafeServerRoute } from "@/lib/childSafeRoute.server";
import {
  METAPET_SCHOOL_NAME,
  metaPetSchoolUrl,
} from "@/lib/fieldMode/identity";
import { getCanonicalSession } from "@/lib/schools/canonicalSequence";
import {
  BEHIND_THE_PICTURE_ALIGNMENT_CAVEAT,
  BEHIND_THE_PICTURE_CHECKED_AT,
  BEHIND_THE_PICTURE_CURRICULUM_SOURCES,
  BEHIND_THE_PICTURE_GUIDANCE_LINKS,
  BEHIND_THE_PICTURE_SESSION_CODES,
} from "@/lib/schools/behindThePictureCurriculum";
import {
  BEHIND_THE_PICTURE_CONDITIONS,
  BEHIND_THE_PICTURE_EXPRESSIONS_CASE_STUDY,
  BEHIND_THE_PICTURE_PERIOD_NOTE,
  BEHIND_THE_PICTURE_PRINT_PATH,
  BEHIND_THE_PICTURE_SCHOOL_BUILD_NOTE,
  BEHIND_THE_PICTURE_SEQUENCE_NOTE,
  BEHIND_THE_PICTURE_SESSIONS,
  BEHIND_THE_PICTURE_SUMMARY,
  BEHIND_THE_PICTURE_TITLE,
} from "@/lib/schools/behindThePicturePack";

const TITLE = `Print the ${BEHIND_THE_PICTURE_TITLE} pack (Years 3–6)`;
const DESCRIPTION =
  "Five printable Years 3–6 digital-literacy lessons about pictures: pixels and hidden details, asking before sharing, how captions and framing change meaning, credit and remix, and frame-by-frame patterns. Teacher plans, scripts, rubrics and student worksheets. Unplugged; no student accounts.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: metaPetSchoolUrl(BEHIND_THE_PICTURE_PRINT_PATH) },
  openGraph: {
    type: "website",
    siteName: METAPET_SCHOOL_NAME,
    title: TITLE,
    description: DESCRIPTION,
    url: metaPetSchoolUrl(BEHIND_THE_PICTURE_PRINT_PATH),
    locale: "en_AU",
  },
};

const ARTICLE =
  "behind-picture-page mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none md:p-8";

export default function PrintBehindThePicturePage() {
  enforceChildSafeServerRoute(BEHIND_THE_PICTURE_PRINT_PATH, "field");

  return (
    <main className="field-print-document min-h-screen bg-slate-100 px-4 py-8 text-slate-950 print:bg-white print:p-0">
      <div className="field-print-hide mx-auto mb-8 flex max-w-4xl flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-800">
            Printable Years 3–6 pack
          </p>
          <p className="text-sm text-slate-700">
            Teacher plans and student worksheets. Use your browser’s print
            dialog and choose “Save as PDF” if you need a file. Each plan and
            worksheet starts on a new page.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href={FIELD_MODE_HOME_PATH}
            className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800"
          >
            Back to home
          </a>
          <a
            href={FIELD_MODE_LESSONS_PATH}
            className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800"
          >
            Lesson list
          </a>
          <PrintLessonButton />
        </div>
      </div>
      <div className="space-y-10">
        <article className={ARTICLE} aria-labelledby="behind-picture-heading">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-800">
                {METAPET_SCHOOL_NAME} · Years 3–6 · Digital literacy
              </p>
              <h1
                id="behind-picture-heading"
                className="mt-2 text-3xl font-semibold tracking-tight"
              >
                {BEHIND_THE_PICTURE_TITLE}
              </h1>
              <p className="mt-1 text-base text-slate-700">
                Five lessons about what pictures contain, who gets a say, and
                how pictures tell stories.
              </p>
            </div>
            <PixelCreature size={88} label="The pack’s pixel creature" />
          </div>
          <p className="mt-4 text-base leading-7 text-slate-700">
            {BEHIND_THE_PICTURE_SUMMARY}
          </p>
          <p className="mt-3 text-base leading-7 text-slate-700">
            {BEHIND_THE_PICTURE_PERIOD_NOTE} {BEHIND_THE_PICTURE_SEQUENCE_NOTE}
          </p>
          <h2 className="mt-6 text-xl font-semibold">
            Where this pack comes from
          </h2>
          <p className="mt-2 text-base leading-7 text-slate-700">
            {BEHIND_THE_PICTURE_SCHOOL_BUILD_NOTE}
          </p>
          <p className="mt-2 rounded-xl bg-emerald-50 p-3 text-sm leading-6 text-slate-800">
            <span className="font-semibold">Case study for Lesson 1: </span>
            {BEHIND_THE_PICTURE_EXPRESSIONS_CASE_STUDY}
          </p>
          <h2 className="mt-6 text-xl font-semibold">Conditions</h2>
          <p className="mt-2 text-base leading-7 text-slate-700">
            {BEHIND_THE_PICTURE_CONDITIONS}
          </p>
          <h2 className="mt-6 text-xl font-semibold">The lessons</h2>
          <div
            className="max-w-full overflow-x-auto print:overflow-visible"
            role="region"
            aria-label="Table (scrolls sideways on small screens)"
            tabIndex={0}
          >
            <table className="mt-2 w-full border-collapse text-left text-sm">
              <thead>
                <tr>
                  <th className="border border-slate-300 p-2">#</th>
                  <th className="border border-slate-300 p-2">Lesson</th>
                  <th className="border border-slate-300 p-2">
                    Extends core lesson
                  </th>
                  <th className="border border-slate-300 p-2">AC v9 codes</th>
                </tr>
              </thead>
              <tbody>
                {BEHIND_THE_PICTURE_SESSIONS.map((session) => {
                  const core = getCanonicalSession(session.buildsOn);
                  return (
                    <tr key={session.id} className="align-top">
                      <td className="border border-slate-300 p-2 font-semibold">
                        {session.number}
                      </td>
                      <td className="border border-slate-300 p-2">
                        <a
                          href={`#${session.slug}`}
                          className="font-semibold underline"
                        >
                          {session.title}
                        </a>
                        <p className="mt-1 text-slate-700">{session.summary}</p>
                      </td>
                      <td className="border border-slate-300 p-2">
                        {core ? `${core.number}. ${core.title}` : "—"}
                      </td>
                      <td className="border border-slate-300 p-2 font-mono text-xs">
                        {BEHIND_THE_PICTURE_SESSION_CODES[session.id].join(
                          ", ",
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {BEHIND_THE_PICTURE_ALIGNMENT_CAVEAT}
          </p>
        </article>

        {BEHIND_THE_PICTURE_SESSIONS.flatMap((session) => [
          <BehindThePictureTeacherPlan
            key={`${session.id}-plan`}
            session={session}
          />,
          <BehindThePictureWorksheet
            key={`${session.id}-sheet`}
            session={session}
          />,
        ])}

        <article
          className={ARTICLE}
          aria-labelledby="behind-picture-sources-heading"
        >
          <h2
            id="behind-picture-sources-heading"
            className="text-2xl font-semibold"
          >
            Sources checked for this pack
          </h2>
          <p className="mt-3 text-base leading-7 text-slate-700">
            Each page below was opened and read on{" "}
            {BEHIND_THE_PICTURE_CHECKED_AT}. Curriculum codes and wording are
            copied from the ACARA documents. None of these organisations has
            endorsed MetaPet School.
          </p>
          <h3 className="mt-4 text-lg font-semibold">
            Australian Curriculum v9 (ACARA)
          </h3>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
            {BEHIND_THE_PICTURE_CURRICULUM_SOURCES.map((source) => (
              <li key={source.href}>
                <a href={source.href} className="font-semibold underline">
                  {source.title}
                </a>
                <span> — {source.note}</span>
              </li>
            ))}
          </ul>
          <h3 className="mt-4 text-lg font-semibold">
            eSafety Commissioner and Smartcopying
          </h3>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
            {BEHIND_THE_PICTURE_GUIDANCE_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="font-semibold underline">
                  {link.title}
                </a>
                <span> — {link.note}</span>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </main>
  );
}
