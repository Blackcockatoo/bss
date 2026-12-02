import { describe, expect, it } from "vitest";

import {
  curriculumAlignmentForSession,
  supplementaryAlignment,
  curriculumCodesForSession,
  learningOutcomes,
  sessionNumbersFromLessonsLabel,
} from "@/lib/schools/curriculumAlignment";

describe("curriculum alignment (existing /schools mapping)", () => {
  it("parses the published session labels", () => {
    expect(sessionNumbersFromLessonsLabel("Sessions 1, 2 and 4")).toEqual([
      1, 2, 4,
    ]);
    expect(sessionNumbersFromLessonsLabel("Sessions 4 and 7")).toEqual([4, 7]);
  });

  it("assigns only codes already listed on /schools or in the verified lesson-specific set", () => {
    const published = new Set([
      ...learningOutcomes.flatMap((outcome) => outcome.codes),
      ...supplementaryAlignment.flatMap((item) => item.codes),
    ]);
    for (const sessionNumber of [1, 2, 3, 4, 5, 6, 7]) {
      for (const code of curriculumCodesForSession(sessionNumber)) {
        expect(published.has(code), code).toBe(true);
      }
    }
  });

  it("inverts the published session lists without adding codes", () => {
    const sessionOne = curriculumAlignmentForSession(1);
    expect(sessionOne.codes).toEqual([
      "AC9TDI4K01",
      "AC9TDI4P02",
      "AC9TDI6P02",
      "AC9TDI4K03",
      "AC9TDI4P04",
      "AC9TDI6K03",
      "AC9E4LY02",
      "AC9E6LY02",
    ]);
    expect(sessionOne.learningAreas).toEqual(["Digital Technologies", "English"]);

    const sessionFive = curriculumAlignmentForSession(5);
    expect(sessionFive.codes).toEqual([
      "AC9HP4P05",
      "AC9HP6P05",
      "AC9HP4P08",
      "AC9HP4P03",
      "AC9HP6P03",
      "AC9HP6P08",
      "AC9TDI4P09",
      "AC9TDI6P10",
    ]);
    expect(sessionFive.learningAreas).toEqual([
      "Digital Technologies",
      "Health and Physical Education",
    ]);
  });

  it("gives every learning area a lesson names at least one code", () => {
    // Areas a lesson lists must be backed by at least one code, so the screen
    // never claims a learning area it cannot point to a code for.
    const expected: Record<number, string[]> = {
      1: ["Digital Technologies", "English"],
      2: ["Digital Technologies", "Health and Physical Education"],
      3: ["Digital Technologies", "Health and Physical Education", "Mathematics"],
      4: ["Digital Technologies"],
      5: ["Digital Technologies", "Health and Physical Education"],
      6: [
        "Digital Technologies",
        "Design and Technologies",
        "Health and Physical Education",
      ],
      7: [
        "Digital Technologies",
        "Health and Physical Education",
        "Mathematics",
      ],
    };
    for (const [session, areas] of Object.entries(expected)) {
      expect(
        [...curriculumAlignmentForSession(Number(session)).learningAreas].sort(),
        `session ${session}`,
      ).toEqual([...areas].sort());
    }
  });

  it("only uses code shapes that ACARA v9 F–6 publishes for these areas", () => {
    for (const item of supplementaryAlignment) {
      for (const code of item.codes) {
        expect(code, code).toMatch(/^AC9(?:TDI|TDE|E|M)(?:4|6)[A-Z]{1,2}\d{2}$/);
      }
    }
  });
});
