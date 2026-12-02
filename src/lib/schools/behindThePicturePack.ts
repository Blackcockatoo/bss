import behindThePictureData from "./behindThePicture.data.json";

/**
 * Behind the Picture — an optional Years 3–6 digital-literacy pack.
 *
 * Five unplugged lessons about what a digital picture is, consent before
 * sharing, how framing and captions change meaning, creators' rights and
 * remixing, and frame-by-frame patterns. The ideas come from MetaPet's
 * Expressions studio (stickers, memes, comics, animation and pixels-only
 * export), but the Expressions route is a family-site feature that the
 * MetaPet School and Field Mode policies exclude. So every lesson here runs
 * on paper, and nothing in this pack links to, embeds or enables that route.
 *
 * Session content lives in `behindThePicture.data.json`.
 */

export const BEHIND_THE_PICTURE_TITLE = "Behind the Picture";
export const BEHIND_THE_PICTURE_SLUG = "behind-the-picture";
export const BEHIND_THE_PICTURE_PRINT_PATH =
  "/schools/field/print/behind-the-picture";
export const BEHIND_THE_PICTURE_YEAR_BAND = "years-3-6" as const;

export type BehindThePictureSessionId =
  | "what-is-in-a-picture"
  | "ask-before-you-share"
  | "same-picture-new-story"
  | "credit-and-remix"
  | "patterns-in-motion";

/** IDs of the canonical Years 3–6 sessions a lesson can build on. */
export type CanonicalBuildsOnId =
  | "meet-the-system"
  | "read-the-signals"
  | "one-identity-many-representations"
  | "choices-and-algorithms"
  | "privacy-and-responsible-design"
  | "design-a-better-feature"
  | "test-reflect-and-improve";

export interface BehindThePictureTiming {
  id: string;
  minutes: number;
  title: string;
  teacherDoes: string;
  studentsDo: string;
}

export interface BehindThePictureScriptLine {
  cue: string;
  say: string;
}

export interface BehindThePictureRubricRow {
  criterion: string;
  workingTowards: string;
  at: string;
  above: string;
}

export type BehindThePictureWorksheetTask =
  | { kind: "lines"; prompt: string; lines: number }
  | { kind: "pixel-grid"; prompt: string }
  | { kind: "sort"; prompt: string; columns: string[]; items: string[] }
  | { kind: "scenario-table"; prompt: string; columns: string[] }
  | { kind: "caption-panels"; prompt: string; count: number }
  | { kind: "frames"; prompt: string; count: number }
  | { kind: "track-frames"; prompt: string; count: number }
  | { kind: "checklist"; prompt: string; items: string[] }
  | { kind: "box"; prompt: string; height: number }
  | { kind: "credit-line"; prompt: string }
  | { kind: "position-table"; prompt: string };

export type BehindThePictureTaskKind = BehindThePictureWorksheetTask["kind"];

export interface BehindThePictureSession {
  number: number;
  id: BehindThePictureSessionId;
  slug: string;
  title: string;
  minutes: number;
  yearBand: typeof BEHIND_THE_PICTURE_YEAR_BAND;
  buildsOn: CanonicalBuildsOnId;
  summary: string;
  learningIntention: string;
  successCriteria: string[];
  keyIdea: string;
  materials: string[];
  timings: BehindThePictureTiming[];
  teacherScript: BehindThePictureScriptLine[];
  differentiation: {
    support: string[];
    extension: string[];
    eald: { preteach: string[]; sentenceStarters: string[] };
  };
  vocab: { word: string; meaning: string }[];
  worksheet: {
    title: string;
    instructions: string;
    tasks: BehindThePictureWorksheetTask[];
  };
  discussionQuestions: string[];
  rubric: BehindThePictureRubricRow[];
  stoppingPoint: string;
  safetyNote: string;
  labelCard?: {
    title: string;
    rows: { field: string; value: string; teacherNote: string }[];
  };
  scenarios?: { card: string; teacherNote: string }[];
  captionPairs?: { a: string; b: string }[];
  detectiveQuestions?: string[];
  creditExample?: {
    title: string;
    author: string;
    source: string;
    licence: string;
    line: string;
  };
  frameRule?: {
    description: string;
    start: number;
    step: number;
    frames: number;
    trackLength: number;
  };
}

export const BEHIND_THE_PICTURE_SESSIONS: readonly BehindThePictureSession[] =
  behindThePictureData as BehindThePictureSession[];

export const BEHIND_THE_PICTURE_SESSION_IDS: readonly BehindThePictureSessionId[] =
  BEHIND_THE_PICTURE_SESSIONS.map((session) => session.id);

const SESSION_BY_ID = new Map<BehindThePictureSessionId, BehindThePictureSession>(
  BEHIND_THE_PICTURE_SESSIONS.map((session) => [session.id, session]),
);

export function isBehindThePictureSessionId(
  value: string | null | undefined,
): value is BehindThePictureSessionId {
  if (!value) return false;
  return SESSION_BY_ID.has(value as BehindThePictureSessionId);
}

export function getBehindThePictureSession(
  id: string | null | undefined,
): BehindThePictureSession | undefined {
  if (!id) return undefined;
  return SESSION_BY_ID.get(id as BehindThePictureSessionId);
}

export function behindThePictureTimingTotal(
  session: BehindThePictureSession,
): number {
  return session.timings.reduce((sum, step) => sum + step.minutes, 0);
}

/** Frame positions produced by a lesson's frame rule (square numbers). */
export function frameRulePositions(rule: {
  start: number;
  step: number;
  frames: number;
}): number[] {
  return Array.from({ length: rule.frames }, (_, index) => rule.start + index * rule.step);
}

/**
 * The mystery creature for Lesson 1, as a 12 × 12 grid of colour codes.
 * 0 = blank, 1 = dark, 2 = body colour, 3 = cheek colour. It is mirror
 * symmetric left to right so the symmetry task has a single clear answer.
 */
export const BEHIND_THE_PICTURE_PIXEL_GRID: readonly (readonly number[])[] = [
  [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0],
  [0, 0, 0, 1, 2, 2, 2, 2, 1, 0, 0, 0],
  [0, 0, 1, 2, 2, 2, 2, 2, 2, 1, 0, 0],
  [0, 1, 2, 2, 1, 2, 2, 1, 2, 2, 1, 0],
  [0, 1, 2, 2, 1, 2, 2, 1, 2, 2, 1, 0],
  [1, 2, 3, 2, 2, 2, 2, 2, 2, 3, 2, 1],
  [1, 2, 2, 2, 1, 2, 2, 1, 2, 2, 2, 1],
  [1, 2, 2, 2, 2, 1, 1, 2, 2, 2, 2, 1],
  [0, 1, 2, 2, 2, 2, 2, 2, 2, 2, 1, 0],
  [0, 1, 2, 2, 2, 2, 2, 2, 2, 2, 1, 0],
  [0, 0, 1, 2, 1, 1, 1, 1, 2, 1, 0, 0],
  [0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0],
];

export const BEHIND_THE_PICTURE_PIXEL_KEY: readonly {
  code: number;
  label: string;
  colour: string;
}[] = [
  { code: 0, label: "leave blank", colour: "#ffffff" },
  { code: 1, label: "dark", colour: "#1e293b" },
  { code: 2, label: "body colour", colour: "#34d399" },
  { code: 3, label: "cheek colour", colour: "#f472b6" },
];

export function pixelCodeCounts(
  grid: readonly (readonly number[])[] = BEHIND_THE_PICTURE_PIXEL_GRID,
): Record<number, number> {
  const counts: Record<number, number> = {};
  for (const row of grid) {
    for (const code of row) counts[code] = (counts[code] ?? 0) + 1;
  }
  return counts;
}

export const BEHIND_THE_PICTURE_SUMMARY =
  "Five teacher-led lessons of about 50 minutes for Years 3–6. They teach what a digital picture really contains, asking before sharing, how framing and captions change meaning, giving credit when remixing, and frame-by-frame patterns. Every lesson runs on paper with the printable worksheets in this pack. Students do not need accounts or devices, and nothing is uploaded or shared outside the classroom.";

export const BEHIND_THE_PICTURE_PERIOD_NOTE =
  "Each lesson is planned for 50 minutes. With 45 minutes, shorten the explicit teaching step. With 60 minutes, use the extension tasks or run the discussion questions as a whole-class circle.";

export const BEHIND_THE_PICTURE_SCHOOL_BUILD_NOTE =
  "The ideas in this pack come from MetaPet’s Expressions studio, a creature sticker, meme, comic and animation studio on the Blue Snake Studios family site. Expressions is not part of MetaPet School or Field Mode, so these lessons do not use it. Students make every sticker, meme, comic and flipbook on paper.";

export const BEHIND_THE_PICTURE_EXPRESSIONS_CASE_STUDY =
  "MetaPet’s Expressions studio saves pictures that contain only what is needed to draw them. Its makers check that saved PNG pictures carry no hidden text, time or camera details. It needs no account, and it has no public upload or server storage for pictures. You can use this as a real-world example of a design choice that protects children’s privacy.";

export const BEHIND_THE_PICTURE_CONDITIONS =
  "Unplugged. No student accounts, no devices required, no real photos of students, and no uploading or posting. Students sign work with a class alias only. No real names, first names or initials.";

export const BEHIND_THE_PICTURE_SEQUENCE_NOTE =
  "Teach the lessons in order, or pick one. Lesson 1 sets up the idea of pixels and hidden details, which Lessons 2 and 3 build on. Each lesson lists the core Years 3–6 MetaPet School session it extends.";
