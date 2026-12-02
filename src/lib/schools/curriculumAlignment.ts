/**
 * Australian Curriculum v9 alignment already published on the /schools page.
 * This module inverts that mapping so lesson cards can show the same codes
 * without inventing new ones.
 */

export interface LearningOutcome {
  statement: string;
  lessons: string;
  codes: string[];
}

export const learningOutcomes: LearningOutcome[] = [
  {
    statement:
      "Explain that a digital system responds to inputs and changes state over time.",
    lessons: "Sessions 1, 2 and 4",
    codes: ["AC9TDI4K01", "AC9TDI4P02", "AC9TDI6P02"],
  },
  {
    statement:
      "Read the signals a system shows and use them to make a reasoned choice.",
    lessons: "Sessions 1, 2 and 3",
    codes: ["AC9TDI4K03", "AC9TDI4P04", "AC9TDI6K03"],
  },
  {
    statement:
      "Describe simple if-then rules, cause and effect, and patterns in a system.",
    lessons: "Sessions 4 and 7",
    codes: ["AC9TDI4P02", "AC9TDI6P05", "AC9TDI6P06"],
  },
  {
    statement:
      "Use classroom wellbeing language to name a signal, a response and a settling strategy.",
    lessons: "Sessions 2 and 5",
    codes: ["AC9HP4P05", "AC9HP6P05", "AC9HP4P08"],
  },
  {
    statement:
      "Work with others to compare observations, justify a design choice and reflect on responsible digital use.",
    lessons: "Sessions 3, 5, 6 and 7",
    codes: ["AC9HP4P03", "AC9HP6P03", "AC9HP6P08"],
  },
];

/**
 * Lesson-specific codes for learning areas that the lessons name beyond the
 * five published outcomes above (English, Mathematics, Design and
 * Technologies, and extra Digital Technologies codes). Every code and its
 * wording was checked against ACARA's official Australian Curriculum v9
 * F–6 Word downloads (fetched 2 December 2026). The year levels follow the
 * convention above: Year 4 for Years 3–4 and Year 6 for Years 5–6.
 * Mathematics for lessons 3 and 7 is the loosest fit; a teacher should
 * confirm it for their class.
 */
export interface SupplementaryAlignment {
  session: number;
  area: string;
  codes: string[];
  /** Why the lesson touches this learning area, in one plain sentence. */
  rationale: string;
}

export const supplementaryAlignment: SupplementaryAlignment[] = [
  {
    session: 1,
    area: "English",
    codes: ["AC9E4LY02", "AC9E6LY02"],
    rationale:
      "Students listen, share what they notice and discuss what changed (oral language and interaction skills).",
  },
  {
    session: 3,
    area: "Mathematics",
    codes: ["AC9M4ST02", "AC9M6ST01"],
    rationale:
      "Students compare different displays of the same companion and judge what each one shows (comparing representations and displays of data).",
  },
  {
    session: 5,
    area: "Digital Technologies",
    codes: ["AC9TDI4P09", "AC9TDI6P10"],
    rationale:
      "Students decide what a system should keep, ask about or never keep, and give a reason (personal data, risks and privacy).",
  },
  {
    session: 6,
    area: "Digital Technologies",
    codes: ["AC9TDI4P03", "AC9TDI6P04"],
    rationale:
      "Students generate, communicate and compare a design change, then evaluate who it helps.",
  },
  {
    session: 6,
    area: "Design and Technologies",
    codes: ["AC9TDE4P02", "AC9TDE4P04", "AC9TDE6P02", "AC9TDE6P04"],
    rationale:
      "Students communicate one design decision and evaluate it against who it helps and who it might not (design ideas, decisions and criteria).",
  },
  {
    session: 7,
    area: "Mathematics",
    codes: ["AC9M4P02", "AC9M6A03"],
    rationale:
      "Students test an idea, look for something that happened more than once and explain the pattern (repeated trials and emerging patterns).",
  },
];

const CODE_LEARNING_AREAS: { prefix: string; area: string }[] = [
  { prefix: "AC9TDI", area: "Digital Technologies" },
  { prefix: "AC9TDE", area: "Design and Technologies" },
  { prefix: "AC9HP", area: "Health and Physical Education" },
  { prefix: "AC9E", area: "English" },
  { prefix: "AC9M", area: "Mathematics" },
];

export function sessionNumbersFromLessonsLabel(lessons: string): number[] {
  return [...lessons.matchAll(/\d+/g)].map((match) => Number(match[0]));
}

export function outcomesForSession(sessionNumber: number): LearningOutcome[] {
  return learningOutcomes.filter((outcome) =>
    sessionNumbersFromLessonsLabel(outcome.lessons).includes(sessionNumber),
  );
}

export function supplementaryForSession(
  sessionNumber: number,
): SupplementaryAlignment[] {
  return supplementaryAlignment.filter((item) => item.session === sessionNumber);
}

export function curriculumCodesForSession(sessionNumber: number): string[] {
  const codes = [
    ...outcomesForSession(sessionNumber).flatMap((outcome) => outcome.codes),
    ...supplementaryForSession(sessionNumber).flatMap((item) => item.codes),
  ];
  return [...new Set(codes)];
}

export function learningAreasFromCodes(codes: readonly string[]): string[] {
  const areas: string[] = [];
  for (const { prefix, area } of CODE_LEARNING_AREAS) {
    if (codes.some((code) => code.startsWith(prefix))) {
      areas.push(area);
    }
  }
  return areas;
}

export interface CurriculumAlignment {
  codes: string[];
  learningAreas: string[];
  outcomes: LearningOutcome[];
}

export function curriculumAlignmentForSession(sessionNumber: number): CurriculumAlignment {
  const outcomes = outcomesForSession(sessionNumber);
  const codes = curriculumCodesForSession(sessionNumber);
  return {
    codes,
    learningAreas: learningAreasFromCodes(codes),
    outcomes,
  };
}

export function mergeLearningAreas(
  authored: readonly string[],
  fromCodes: readonly string[],
): string[] {
  const merged: string[] = [];
  for (const area of [...fromCodes, ...authored]) {
    if (!merged.includes(area)) {
      merged.push(area);
    }
  }
  return merged;
}
