import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  getChildSafePolicy,
  isPathnameAllowedByPolicy,
} from "@/lib/childSafeBaseline";
import { CANONICAL_SESSION_IDS, CANONICAL_SESSIONS } from "@/lib/schools/canonicalSequence";
import { FOUNDATION_SESSIONS } from "@/lib/schools/foundationSequence";
import { fieldPrintAliasTarget, FIELD_PRINT_PACK_SLUGS } from "@/lib/schools/printAliases";
import { TOPICAL_SESSIONS } from "@/lib/schools/topicalSequence";
import { YEARS_78_SESSIONS } from "@/lib/schools/years78Sequence";
import { FIELD_PACK_ROUTE_PATHS } from "@/lib/fieldMode/cachePolicy";
import {
  BEHIND_THE_PICTURE_CODES,
  BEHIND_THE_PICTURE_CURRICULUM_SOURCES,
  BEHIND_THE_PICTURE_GUIDANCE_LINKS,
  BEHIND_THE_PICTURE_SESSION_CODES,
  OFFICIAL_BEHIND_THE_PICTURE_DESCRIPTIONS,
  behindThePictureCurriculumFor,
  behindThePictureLearningAreas,
} from "@/lib/schools/behindThePictureCurriculum";
import {
  BEHIND_THE_PICTURE_PIXEL_GRID,
  BEHIND_THE_PICTURE_PIXEL_KEY,
  BEHIND_THE_PICTURE_PRINT_PATH,
  BEHIND_THE_PICTURE_SESSION_IDS,
  BEHIND_THE_PICTURE_SESSIONS,
  BEHIND_THE_PICTURE_SLUG,
  behindThePictureTimingTotal,
  frameRulePositions,
  getBehindThePictureSession,
  isBehindThePictureSessionId,
  pixelCodeCounts,
} from "@/lib/schools/behindThePicturePack";

const TASK_KINDS = new Set([
  "lines",
  "pixel-grid",
  "sort",
  "scenario-table",
  "caption-panels",
  "frames",
  "track-frames",
  "checklist",
  "box",
  "credit-line",
  "position-table",
]);

describe("Behind the Picture lesson data", () => {
  it("has five numbered Years 3–6 lessons with unique kebab-case ids", () => {
    expect(BEHIND_THE_PICTURE_SESSIONS).toHaveLength(5);
    expect(BEHIND_THE_PICTURE_SESSIONS.map((s) => s.number)).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(BEHIND_THE_PICTURE_SESSION_IDS).size).toBe(5);
    for (const session of BEHIND_THE_PICTURE_SESSIONS) {
      expect(session.id).toMatch(/^[a-z]+(?:-[a-z]+)*$/);
      expect(session.slug).toBe(session.id);
      expect(session.yearBand).toBe("years-3-6");
      expect(isBehindThePictureSessionId(session.id)).toBe(true);
      expect(getBehindThePictureSession(session.id)).toBe(session);
    }
    expect(isBehindThePictureSessionId("expressions")).toBe(false);
    expect(getBehindThePictureSession(undefined)).toBeUndefined();
  });

  it("does not reuse any existing lesson slug or print pack slug", () => {
    const existing = new Set([
      ...CANONICAL_SESSIONS,
      ...FOUNDATION_SESSIONS,
      ...YEARS_78_SESSIONS,
      ...TOPICAL_SESSIONS,
    ].map((session) => session.slug));
    for (const session of BEHIND_THE_PICTURE_SESSIONS) {
      expect(existing.has(session.slug)).toBe(false);
      expect(FIELD_PRINT_PACK_SLUGS as readonly string[]).not.toContain(session.slug);
    }
  });

  it("extends a real core Years 3–6 session", () => {
    for (const session of BEHIND_THE_PICTURE_SESSIONS) {
      expect(CANONICAL_SESSION_IDS).toContain(session.buildsOn);
    }
  });

  it("gives every lesson the full planning set", () => {
    for (const session of BEHIND_THE_PICTURE_SESSIONS) {
      expect(session.learningIntention.length).toBeGreaterThan(40);
      expect(session.summary.length).toBeGreaterThan(40);
      expect(session.keyIdea.length).toBeGreaterThan(80);
      expect(session.successCriteria.length).toBeGreaterThanOrEqual(3);
      for (const criterion of session.successCriteria) {
        expect(criterion).toMatch(/^I can /);
      }
      expect(session.materials.length).toBeGreaterThanOrEqual(3);
      expect(session.teacherScript.length).toBeGreaterThanOrEqual(4);
      expect(session.differentiation.support.length).toBeGreaterThanOrEqual(2);
      expect(session.differentiation.extension.length).toBeGreaterThanOrEqual(2);
      expect(session.differentiation.eald.preteach.length).toBeGreaterThanOrEqual(4);
      expect(session.differentiation.eald.sentenceStarters.length).toBeGreaterThanOrEqual(3);
      expect(session.vocab.length).toBeGreaterThanOrEqual(5);
      expect(session.discussionQuestions.length).toBeGreaterThanOrEqual(5);
      expect(session.stoppingPoint.length).toBeGreaterThan(30);
      expect(session.safetyNote.length).toBeGreaterThan(30);
    }
  });

  it("plans each lesson for 45–60 minutes, and the step timings add up", () => {
    for (const session of BEHIND_THE_PICTURE_SESSIONS) {
      const total = behindThePictureTimingTotal(session);
      expect(total).toBe(session.minutes);
      expect(total).toBeGreaterThanOrEqual(45);
      expect(total).toBeLessThanOrEqual(60);
      expect(new Set(session.timings.map((t) => t.id)).size).toBe(session.timings.length);
      for (const step of session.timings) {
        expect(step.minutes).toBeGreaterThan(0);
        expect(step.teacherDoes.length).toBeGreaterThan(20);
        expect(step.studentsDo.length).toBeGreaterThan(10);
      }
    }
  });

  it("has a three-level rubric for at least three criteria", () => {
    for (const session of BEHIND_THE_PICTURE_SESSIONS) {
      expect(session.rubric.length).toBeGreaterThanOrEqual(3);
      for (const row of session.rubric) {
        expect(row.criterion).not.toBe("");
        expect(row.workingTowards).not.toBe("");
        expect(row.at).not.toBe("");
        expect(row.above).not.toBe("");
      }
    }
  });

  it("has a printable worksheet built from known task kinds, ending in an exit ticket", () => {
    for (const session of BEHIND_THE_PICTURE_SESSIONS) {
      const { tasks } = session.worksheet;
      expect(tasks.length).toBeGreaterThanOrEqual(3);
      for (const task of tasks) {
        expect(TASK_KINDS.has(task.kind)).toBe(true);
        expect(task.prompt.length).toBeGreaterThan(10);
      }
      expect(tasks[tasks.length - 1].prompt).toMatch(/^Exit ticket:/);
    }
  });

  it("supplies the teacher materials each worksheet depends on", () => {
    const byId = Object.fromEntries(BEHIND_THE_PICTURE_SESSIONS.map((s) => [s.id, s]));
    expect(byId["what-is-in-a-picture"].labelCard?.rows.length).toBeGreaterThanOrEqual(4);
    const sortTask = byId["what-is-in-a-picture"].worksheet.tasks.find((t) => t.kind === "sort");
    expect(sortTask && "items" in sortTask ? sortTask.items : []).toEqual(
      byId["what-is-in-a-picture"].labelCard?.rows.map((row) => row.field),
    );
    expect(byId["ask-before-you-share"].scenarios?.length).toBeGreaterThanOrEqual(5);
    expect(byId["same-picture-new-story"].captionPairs?.length).toBeGreaterThanOrEqual(2);
    expect(byId["same-picture-new-story"].detectiveQuestions).toHaveLength(4);
    expect(byId["credit-and-remix"].creditExample?.line).toMatch(/permission/);
    expect(byId["patterns-in-motion"].frameRule).toBeDefined();
  });

  it("keeps the frame rule inside its track", () => {
    const rule = getBehindThePictureSession("patterns-in-motion")!.frameRule!;
    const positions = frameRulePositions(rule);
    expect(positions).toEqual([1, 3, 5, 7, 9, 11]);
    expect(Math.max(...positions)).toBeLessThanOrEqual(rule.trackLength);
  });

  it("draws a 12 × 12 mirror-symmetric creature from known colour codes", () => {
    expect(BEHIND_THE_PICTURE_PIXEL_GRID).toHaveLength(12);
    const codes = new Set(BEHIND_THE_PICTURE_PIXEL_KEY.map((entry) => entry.code));
    for (const row of BEHIND_THE_PICTURE_PIXEL_GRID) {
      expect(row).toHaveLength(12);
      expect([...row].reverse()).toEqual([...row]);
      for (const code of row) expect(codes.has(code)).toBe(true);
    }
    const counts = pixelCodeCounts();
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(144);
    for (const code of codes) expect(counts[code]).toBeGreaterThan(0);
  });

  it("asks for a class alias only, never a name or a real photo", () => {
    const text = JSON.stringify(BEHIND_THE_PICTURE_SESSIONS);
    expect(text).toMatch(/class alias/);
    expect(text).not.toMatch(/first name/i);
    expect(text).not.toMatch(/full name:/i);
    expect(text).not.toMatch(/\b(?:log|sign) in to\b/i);
    expect(text).not.toMatch(/\bupload (?:your|a|the)\b/i);
    expect(text).not.toMatch(/\bbring (?:in )?a (?:real )?photo\b/i);
  });
});

describe("Behind the Picture curriculum alignment", () => {
  it("uses only codes copied into the official wording map", () => {
    for (const id of BEHIND_THE_PICTURE_SESSION_IDS) {
      const codes = BEHIND_THE_PICTURE_SESSION_CODES[id];
      expect(codes.length).toBeGreaterThanOrEqual(3);
      for (const code of codes) {
        expect(OFFICIAL_BEHIND_THE_PICTURE_DESCRIPTIONS[code]).toBeDefined();
      }
      expect(behindThePictureCurriculumFor(id).map((item) => item.code)).toEqual([...codes]);
    }
  });

  it("maps every listed official code to at least one lesson", () => {
    const used = new Set(Object.values(BEHIND_THE_PICTURE_SESSION_CODES).flat());
    for (const code of BEHIND_THE_PICTURE_CODES) expect(used.has(code)).toBe(true);
  });

  it("keeps codes in AC v9 format for Years 3–6 learning areas", () => {
    for (const [key, entry] of Object.entries(OFFICIAL_BEHIND_THE_PICTURE_DESCRIPTIONS)) {
      expect(entry.code).toBe(key);
      expect(key).toMatch(/^AC9(?:TDI[46][KP]|E[3-6]L[AEY]|HP[46]P|M[3-6](?:N|A|SP))\d{2}$/);
      expect(entry.wording).toMatch(/^[a-z]/);
      expect(entry.wording.length).toBeGreaterThan(20);
    }
  });

  it("names learning areas from code prefixes", () => {
    expect(behindThePictureLearningAreas(["AC9TDI4P02", "AC9M4N09"])).toEqual([
      "Digital Technologies",
      "Mathematics",
    ]);
    expect(behindThePictureLearningAreas(["AC9E4LA10", "AC9HP4P07"])).toEqual([
      "English",
      "Health and Physical Education",
    ]);
  });

  it("cites official ACARA, eSafety and Smartcopying pages over HTTPS", () => {
    for (const source of BEHIND_THE_PICTURE_CURRICULUM_SOURCES) {
      expect(source.href).toMatch(/^https:\/\/www\.australiancurriculum\.edu\.au\/.+-v9\.docx$/);
    }
    for (const link of BEHIND_THE_PICTURE_GUIDANCE_LINKS) {
      expect(link.href).toMatch(/^https:\/\/(?:www\.esafety\.gov\.au|smartcopying\.edu\.au)\//);
      expect(link.note).toMatch(/Checked 29 November 2026/);
    }
  });
});

describe("Behind the Picture routing and school-build boundaries", () => {
  it("lives under the existing Field print prefix, with a short alias and offline caching", () => {
    expect(BEHIND_THE_PICTURE_PRINT_PATH).toBe(`/schools/field/print/${BEHIND_THE_PICTURE_SLUG}`);
    expect(isPathnameAllowedByPolicy(BEHIND_THE_PICTURE_PRINT_PATH, "field")).toBe(true);
    expect(isPathnameAllowedByPolicy(BEHIND_THE_PICTURE_PRINT_PATH, "schools")).toBe(true);
    expect(fieldPrintAliasTarget("/print/behind-the-picture")).toBe(BEHIND_THE_PICTURE_PRINT_PATH);
    expect(FIELD_PACK_ROUTE_PATHS).toContain(BEHIND_THE_PICTURE_PRINT_PATH);
  });

  it("does not make the Expressions studio reachable from school or Field policies", () => {
    expect(isPathnameAllowedByPolicy("/expressions", "schools")).toBe(false);
    expect(isPathnameAllowedByPolicy("/expressions", "field")).toBe(false);
    expect(getChildSafePolicy("field").allowedExact.has("/expressions")).toBe(false);
  });

  it("does not link to the Expressions route from the pack data or print page", () => {
    const root = path.resolve(__dirname, "../../..");
    for (const file of [
      "src/lib/schools/behindThePicture.data.json",
      "src/lib/schools/behindThePicturePack.ts",
      "src/components/field-mode/BehindThePictureDocuments.tsx",
      "src/app/schools/field/print/behind-the-picture/page.tsx",
    ]) {
      const source = readFileSync(path.join(root, file), "utf8");
      expect(source).not.toMatch(/["'`(]\/expressions\b/);
      expect(source).not.toMatch(/bluesnakestudios\.com/);
    }
  });
});
