import { z } from "@/lib/security/zod";

export const COMPETENCIES = {
  number: { name: "Number sense", strand: "Number", requires: [] },
  operations: { name: "Addition and subtraction", strand: "Number", requires: ["number"] },
  multiplication: { name: "Multiplication", strand: "Number", requires: ["operations"] },
  division: { name: "Division", strand: "Number", requires: ["multiplication"] },
  fractions: { name: "Fractions", strand: "Number", requires: ["division"] },
  ratios: { name: "Ratios", strand: "Number", requires: ["fractions"] },
  patterns: { name: "Patterns", strand: "Algebra", requires: ["multiplication"] },
  algebra: { name: "Rules and unknowns", strand: "Algebra", requires: ["patterns"] },
  functions: { name: "Changing quantities", strand: "Algebra", requires: ["algebra"] },
  geometry: { name: "Symmetry and position", strand: "Space", requires: ["number"] },
  measurement: { name: "Measurement and change", strand: "Measurement", requires: ["number"] },
  probability: { name: "Chance experiments", strand: "Probability", requires: ["fractions"] },
  statistics: { name: "Collecting and comparing results", strand: "Statistics", requires: ["number"] },
  modelling: { name: "Mathematical modelling", strand: "Measurement", requires: ["geometry", "measurement"] },
} as const;

export type Competency = keyof typeof COMPETENCIES;
const skills = Object.keys(COMPETENCIES) as [Competency, ...Competency[]];
const evidenceSchema = z.object({
  skill: z.enum(skills),
  activity: z.string().max(40),
  observation: z.string().max(120),
  outcome: z.enum(["explored", "solved", "built"]),
  at: z.number().int().nonnegative(),
});
export type Evidence = z.infer<typeof evidenceSchema>;
export type EvidenceInput = Omit<Evidence, "at">;
const LIMIT = 160;
const memorySchema = z.array(evidenceSchema).max(LIMIT);
const memoryKey = (petId: string) => `metapet:living-math:v1:${petId}`;

export function readMathMemory(petId: string | null): Evidence[] {
  if (!petId) return [];
  try {
    const parsed = memorySchema.safeParse(JSON.parse(localStorage.getItem(memoryKey(petId)) ?? "[]"));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function rememberMath(petId: string | null, input: EvidenceInput): boolean {
  if (!petId) return false;
  const event = evidenceSchema.safeParse({ ...input, at: Date.now() });
  if (!event.success) return false;
  try {
    const previous = readMathMemory(petId);
    localStorage.setItem(memoryKey(petId), JSON.stringify([...previous.slice(1 - LIMIT), event.data]));
    return true;
  } catch {
    return false;
  }
}

export function practiceLevel(events: readonly Pick<Evidence, "skill" | "outcome" | "observation">[], skill: Competency) {
  const recent = events.filter(event => event.skill === skill && event.outcome !== "built").slice(-5);
  const solves = recent.filter(event => event.outcome === "solved");
  const independentTasks = new Set(solves.map(event => event.observation)).size;
  if (recent.length >= 4 && solves.length * 2 < recent.length) return 0;
  return independentTasks >= 4 ? 2 : independentTasks >= 2 ? 1 : 0;
}

export function suggestPractice(events: readonly Evidence[], now: number): Competency | null {
  const attempts = events.filter(event => event.outcome !== "built");
  const encountered = Array.from(new Set(attempts.map(event => event.skill)));
  const due = encountered.map(skill => {
    const last = attempts.findLast(event => event.skill === skill);
    const delay = last?.outcome === "explored" ? 0 : [1, 3, 7][practiceLevel(attempts, skill)] * 86_400_000;
    return { skill, dueAt: (last?.at ?? now) + delay };
  }).filter(entry => entry.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt);
  return due[0]?.skill ?? null;
}

const relatedContent: Record<string, string> = {
  "Fraction Forge": "AC9M3N02",
  "Geometry Garden": "AC9M4SP03",
  "Mirror Kingdom": "AC9M4SP03",
  "Coordinate Expedition": "AC9M6SP02",
};

export function relatedCurriculum(activity: string) {
  return Object.hasOwn(relatedContent, activity) ? relatedContent[activity] : undefined;
}

export function exportMathRecord(events: readonly Evidence[]) {
  return JSON.stringify({
    version: 1,
    curriculum: "Australian Curriculum v9 Mathematics",
    evidence: events.map(event => ({ ...event, strand: COMPETENCIES[event.skill].strand, relatedContent: relatedCurriculum(event.activity) })),
  }, null, 2);
}
