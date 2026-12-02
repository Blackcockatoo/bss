import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  FIELD_MODE_CLASSROOM_PATH,
  FIELD_MODE_EXIT_PATH,
  FIELD_MODE_GUIDE_PATH,
  FIELD_MODE_HOME_PATH,
  FIELD_MODE_LESSONS_PATH,
  FIELD_MODE_NAV_ITEMS,
  FIELD_MODE_OFFLINE_PATH,
  FIELD_MODE_PASSPORT_PATH,
  FIELD_MODE_REVIEW_PATH,
  FIELD_MODE_SAFETY_PATH,
  FIELD_MODE_START_PATH,
  getChildSafePolicy,
  isPathnameAllowedByPolicy,
} from "@/lib/childSafeBaseline";
import {
  CANONICAL_SESSION_COUNT,
  CANONICAL_SESSION_IDS,
  CANONICAL_SESSION_TITLES,
} from "@/lib/schools/canonicalSequence";
import {
  ALL_LESSON_DEFINITIONS,
  LESSON_DEFINITIONS,
} from "@/lib/teacher-lessons/lessonDefinitions";

/**
 * Release-contract guard: Field Mode and the shared lesson engine must
 * coexist. A future edit that re-opens a consumer leak, drops the canonical
 * Years 3–6 sequence, demotes lessons behind /school-game, or dismantles the
 * Field proxy policy should fail here instead of shipping.
 *
 * Ownership stays separate:
 *   - Field boundary → childSafeBaseline.ts + src/proxy.ts + field routes
 *   - Lesson engine  → teacher-lessons definitions, runner, activities, stores
 */

const CWD = process.cwd();

function readSource(relativePath: string): string {
  return readFileSync(join(CWD, relativePath), "utf8");
}

const CONSUMER_ROUTES = [
  "/shop",
  "/wallet",
  "/marketplace",
  "/breeding",
  "/identity",
  "/digital-dna",
  "/alchemist",
  "/qr",
  "/pet",
  "/expressions",
  "/project-forge",
  "/app/moss60",
  "/teachers",
  "/teach",
] as const;

const CANONICAL_IDS = [
  "meet-the-system",
  "read-the-signals",
  "one-identity-many-representations",
  "choices-and-algorithms",
  "privacy-and-responsible-design",
  "design-a-better-feature",
  "test-reflect-and-improve",
] as const;

describe("MetaPet Field Mode ↔ teacher-lesson coexistence contract", () => {
  describe("the Field boundary is enforced by the Next 16 proxy", () => {
    it("keeps src/proxy.ts as the enforcement point and never resurrects a root middleware.ts", () => {
      expect(existsSync(join(CWD, "src/proxy.ts"))).toBe(true);
      expect(existsSync(join(CWD, "middleware.ts"))).toBe(false);

      const proxy = readSource("src/proxy.ts");
      expect(proxy).toContain("export function proxy");
      expect(proxy).toContain("ENFORCE_CHILD_SAFE_BOUNDARY");
      expect(proxy).toContain("FIELD_MODE_COOKIE");
      expect(proxy).toContain('"not_found"');
      expect(proxy).toContain("404");
    });

    it("declares a dedicated Field route policy with the Field home as fallback", () => {
      const policy = getChildSafePolicy("field");
      expect(policy).toBeTruthy();
      expect(policy.fallbackPathname).toBe(FIELD_MODE_HOME_PATH);
    });
  });

  describe("the Field policy allows the Field surface and blocks consumer routes", () => {
    it("allows every approved Field route used by the current classroom product", () => {
      for (const pathname of [
        FIELD_MODE_HOME_PATH,
        FIELD_MODE_START_PATH,
        FIELD_MODE_LESSONS_PATH,
        `${FIELD_MODE_LESSONS_PATH}/meet-the-system`,
        FIELD_MODE_CLASSROOM_PATH,
        FIELD_MODE_PASSPORT_PATH,
        FIELD_MODE_REVIEW_PATH,
        FIELD_MODE_OFFLINE_PATH,
        FIELD_MODE_GUIDE_PATH,
        FIELD_MODE_SAFETY_PATH,
        FIELD_MODE_EXIT_PATH,
        "/school-game",
        "/legal",
        "/legal/privacy",
        "/legal/terms",
        "/legal/safety",
        "/legal/boundaries",
      ]) {
        expect(isPathnameAllowedByPolicy(pathname, "field")).toBe(true);
      }
    });

    it("blocks consumer and teacher-workspace routes while Field Mode is active", () => {
      for (const pathname of CONSUMER_ROUTES) {
        expect(isPathnameAllowedByPolicy(pathname, "field")).toBe(false);
      }
    });
  });

  describe("Start Field Mode enters the shared lessons surface, never the legacy pack", () => {
    it("routes the Field start into /schools/field/lessons", () => {
      expect(FIELD_MODE_LESSONS_PATH).toBe("/schools/field/lessons");

      const startRoute = readSource("src/app/schools/field/start/route.ts");
      expect(startRoute).toContain("FIELD_MODE_LESSONS_PATH");
      expect(startRoute).toContain("FIELD_MODE_COOKIE");
      expect(startRoute).not.toContain("school-game");
    });
  });

  describe("the canonical Years 3–6 sequence stays the Field core, via the shared engine", () => {
    it("keeps the seven canonical session ids and titles in both sources of truth", () => {
      expect(CANONICAL_SESSION_COUNT).toBe(7);
      expect(CANONICAL_SESSION_IDS).toEqual(CANONICAL_IDS);
      expect(CANONICAL_SESSION_TITLES).toEqual([
        "Meet the System",
        "Read the Signals",
        "One Identity, Many Representations",
        "Choices and Algorithms",
        "Privacy and Responsible Design",
        "Design a Better Feature",
        "Test, Reflect and Improve",
      ]);

      expect(LESSON_DEFINITIONS).toHaveLength(7);
      expect(LESSON_DEFINITIONS.map((lesson) => lesson.id)).toEqual([
        ...CANONICAL_IDS,
      ]);
      expect(ALL_LESSON_DEFINITIONS.length).toBeGreaterThan(7);
      for (const id of CANONICAL_IDS) {
        expect(ALL_LESSON_DEFINITIONS.some((lesson) => lesson.id === id)).toBe(
          true,
        );
      }
    });

    it("renders /schools/field/lessons from the shared launchpad, not the old pack", () => {
      const lessonsPage = readSource("src/app/schools/field/lessons/page.tsx");
      expect(lessonsPage).toContain("FieldLessonLaunchpad");
      expect(lessonsPage).not.toContain("school-game");

      const launchpad = readSource(
        "src/components/field-mode/FieldLessonLaunchpad.tsx",
      );
      expect(launchpad).toContain("ALL_LESSON_DEFINITIONS");
      expect(launchpad).not.toContain("school-game");
      expect(launchpad).not.toContain('"/teachers"');
      expect(launchpad).not.toContain('"/pet"');
    });

    it("drives Field lessons through the same LessonRunner as the teacher workspace", () => {
      const fieldSlug = readSource(
        "src/app/schools/field/lessons/[slug]/page.tsx",
      );
      const teacherSlug = readSource(
        "src/app/teachers/lessons/[slug]/page.tsx",
      );
      const teachAlias = readSource("src/app/teach/lessons/[slug]/page.tsx");

      expect(fieldSlug).toContain("@/components/teacher-lessons");
      expect(fieldSlug).toContain("LessonRunner");
      expect(teacherSlug).toContain("LessonRunner");
      expect(teachAlias).toContain(
        'from "@/app/teachers/lessons/[slug]/page"',
      );

      expect(fieldSlug).toContain("fieldMode");
      expect(teacherSlug).not.toContain("fieldMode");
    });
  });

  describe("Field lessons suppress consumer pet-update controls", () => {
    it("forces the demonstration pet and disables real-pet updates in Field Mode only", () => {
      const runner = readSource(
        "src/components/teacher-lessons/LessonRunner.tsx",
      );
      expect(runner).toContain("forceDemonstration: fieldMode");
      expect(runner).toContain("allowPetUpdates: !fieldMode");
    });
  });

  describe("Field navigation never leaks consumer or teacher-workspace links", () => {
    it("exposes only the approved Field destinations", () => {
      const hrefs = FIELD_MODE_NAV_ITEMS.map((item) => item.href);
      expect(hrefs).toEqual([
        FIELD_MODE_HOME_PATH,
        FIELD_MODE_LESSONS_PATH,
        FIELD_MODE_CLASSROOM_PATH,
        FIELD_MODE_OFFLINE_PATH,
        FIELD_MODE_GUIDE_PATH,
        FIELD_MODE_SAFETY_PATH,
        FIELD_MODE_EXIT_PATH,
      ]);

      for (const href of hrefs) {
        for (const consumer of CONSUMER_ROUTES) {
          expect(href === consumer || href.startsWith(`${consumer}/`)).toBe(
            false,
          );
        }
      }
    });

    it("keeps the Field nav component free of consumer and teacher-workspace links", () => {
      const nav = readSource("src/components/field-mode/FieldModeNav.tsx");
      expect(nav).not.toContain("/teachers");
      expect(nav).not.toContain("/teach");
      expect(nav).not.toContain('"/pet"');
      expect(nav).not.toContain("/shop");
      expect(nav).not.toContain("/wallet");
      expect(nav).not.toContain("/expressions");
    });
  });

  describe("QuickNav is removed from the DOM during an active lesson", () => {
    it("returns null under classroom focus rather than overlaying the lesson", () => {
      const quickNav = readSource("src/components/QuickNav.tsx");
      expect(quickNav).toContain("useClassroomFocusActive");
      expect(quickNav).toContain("classroomFocusActive");
      expect(quickNav).toContain("return null");
    });
  });

  describe("Exit Field Mode restores the school overview", () => {
    it("clears the Field session cookie and leaves the schools surface", () => {
      const exitRoute = readSource("src/app/schools/field/exit/route.ts");
      expect(exitRoute).toContain("maxAge: 0");
      expect(exitRoute).toContain("/schools");
    });
  });

  describe("both subsystems remain present on disk", () => {
    it("ships the Field boundary, the lesson engine, and the consumer runtime together", () => {
      const required = [
        "src/proxy.ts",
        "src/lib/fieldMode/session.ts",
        "src/app/schools/field/page.tsx",
        "src/app/schools/field/start/route.ts",
        "src/app/schools/field/exit/route.ts",
        "src/app/schools/field/lessons/page.tsx",
        "src/app/schools/field/lessons/[slug]/page.tsx",
        "src/app/schools/field/classroom/page.tsx",
        "src/app/schools/field/passport/page.tsx",
        "src/app/schools/field/review/page.tsx",
        "src/components/field-mode/FieldModeNav.tsx",
        "src/components/field-mode/FieldLessonLaunchpad.tsx",
        "src/lib/teacher-lessons/lessonDefinitions.ts",
        "src/lib/schools/canonicalSequence.ts",
        "src/lib/schools/canonicalSequence.data.json",
        "src/components/teacher-lessons/LessonRunner.tsx",
        "src/components/teacher-lessons/activities/registry.tsx",
        "src/components/teacher-lessons/ClassroomFocusMode.tsx",
        "src/components/teacher-lessons/LessonGuideBar.tsx",
        "src/components/teacher-lessons/LearningPassport.tsx",
        "src/components/teacher-lessons/TeacherReview.tsx",
        "src/lib/teacher-lessons/passport.ts",
        "src/components/QuickNav.tsx",
        "src/app/teachers/lessons/[slug]/page.tsx",
        "src/app/teach/lessons/[slug]/page.tsx",
        "src/app/pet/page.tsx",
      ];
      const missing = required.filter((path) => !existsSync(join(CWD, path)));
      expect(missing).toEqual([]);
    });
  });
});
