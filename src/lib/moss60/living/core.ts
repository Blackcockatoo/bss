import { MOSS_STRANDS, type MossStrandKey } from "../strandSequences";

export const LIVING_MATH_VERSION = "living-math/1";
export const TAU = 2 * Math.PI;
const lanes = ["black", "blue", "red"] as const;

export const modulo = (value: number, period: number) => ((value % period) + period) % period;
export const digitalRoot = (value: number) => value === 0 ? 0 : 1 + modulo(Math.abs(value) - 1, 9);

export function isPrime(value: number): boolean {
  if (!Number.isSafeInteger(value) || value < 2) return false;
  for (let factor = 2; factor * factor <= value; factor++) {
    if (value % factor === 0) return false;
  }
  return true;
}

/** Versioned 32-bit seed for procedural generation. */
export function seedForMath(key: string) {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
  return hash >>> 0;
}

export function sampleMath(seed: number, index: number) {
  let value = (seed + Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  return ((value ^ (value >>> 15)) >>> 0) / 2 ** 32;
}

export interface Point {
  x: number;
  y: number;
}

export function polar(angle: number, radius: number): Point {
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}

function coefficients(digits: number[], count: number) {
  return Array.from({ length: count }, (_, index) => {
    const frequency = index + 1;
    const total = digits.reduce((sum, digit, i) => {
      const angle = TAU * frequency * i / digits.length;
      const amplitude = (digit - 4.5) / 4.5;
      return { x: sum.x + amplitude * Math.cos(angle), y: sum.y + amplitude * Math.sin(angle) };
    }, { x: 0, y: 0 });
    return { frequency, cos: 2 * total.x / digits.length, sin: 2 * total.y / digits.length };
  });
}

export function wave(harmonics: ReturnType<typeof coefficients>, phase: number) {
  return harmonics.reduce((sum, term) => {
    return sum + term.cos * Math.cos(term.frequency * phase) + term.sin * Math.sin(term.frequency * phase);
  }, 0);
}

export function createMathSignature(strands: Partial<Record<MossStrandKey, string>> = {}) {
  const digits = lanes.map(key => Array.from(MOSS_STRANDS[key], (digit, i) => {
    const offset = strands[key]?.[i] ?? "";
    return (Number(digit) + (/^\d$/.test(offset) ? Number(offset) : 0)) % 10;
  }));
  const [structure, motion, behaviour] = digits;
  const intersections = structure.map((digit, i) => (digit + motion[i] + behaviour[i]) % 10);
  const seed = seedForMath(`${LIVING_MATH_VERSION}|${digits.map(lane => lane.join("")).join("|")}`);
  const symmetry = 3 + digitalRoot(structure.reduce((sum, digit) => sum + digit, 0)) % 5;
  const harmonics = coefficients(motion, 5);
  const anatomy = coefficients(structure, 4);
  const primeSites = behaviour.filter((digit, i) => isPrime(i + 1) && digit >= 5).length;
  return {
    seed, symmetry, harmonics, anatomy, intersections,
    aspect: .83 + structure.filter(digit => digit >= 5).length / 105,
    periodMs: 3100 + motion.reduce((sum, digit) => sum + digit, 0) * 4,
    depth: 2 + primeSites % 3,
    behaviourWeights: behaviour.slice(0, 4).map(digit => digit + 1),
  };
}
export type MathSignature = ReturnType<typeof createMathSignature>;

export function bodyContour(signature: MathSignature, count = 96): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const phase = TAU * i / count;
    const point = polar(phase, 1 + .38 * wave(signature.anatomy, phase * signature.symmetry));
    return { x: point.x * signature.aspect, y: point.y };
  });
}

export function branches(depth: number, spread: number, shrink: number) {
  const segments: { from: Point; to: Point; level: number }[] = [];
  function grow(from: Point, angle: number, length: number, level: number) {
    if (level >= depth || level >= 8) return;
    const vector = polar(angle, length);
    const to = { x: from.x + vector.x, y: from.y + vector.y };
    segments.push({ from, to, level });
    grow(to, angle - spread, length * shrink, level + 1);
    grow(to, angle + spread, length * shrink, level + 1);
  }
  grow({ x: 0, y: 0 }, -Math.PI / 2, 1, 0);
  return segments;
}

export function circleIntersections(a: Point, b: Point, radius: number): Point[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  if (!distance || distance > 2 * radius) return [];
  const height = Math.sqrt(Math.max(0, radius ** 2 - (distance / 2) ** 2));
  const midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  if (!height) return [midpoint];
  return [-1, 1].map(side => ({
    x: midpoint.x - side * dy / distance * height,
    y: midpoint.y + side * dx / distance * height,
  }));
}

export function stepCells(cells: readonly number[], rule: number): number[] {
  return cells.map((cell, i) => {
    const left = cells[modulo(i - 1, cells.length)];
    const right = cells[(i + 1) % cells.length];
    return (rule >> (4 * left + 2 * cell + right)) & 1;
  });
}

export function chooseWeighted(weights: readonly number[], sample: number) {
  let target = sample * weights.reduce((sum, weight) => sum + weight, 0);
  const index = weights.findIndex(weight => (target -= weight) < 0);
  return index < 0 ? weights.length - 1 : index;
}

/** Inverse-square attraction with a softened centre for stable visual fields. */
export function gravityAt(point: Point, centre: Point, mass: number): Point {
  const x = centre.x - point.x;
  const y = centre.y - point.y;
  const scale = mass / (x * x + y * y + .04) ** 1.5;
  return { x: x * scale, y: y * scale };
}

export function gravityPath(start: Point, velocity: Point, centre: Point, mass: number, steps = 180): Point[] {
  const dt = .027;
  let point = start;
  return [start, ...Array.from({ length: steps }, () => {
    const acceleration = gravityAt(point, centre, mass);
    velocity = { x: velocity.x + acceleration.x * dt, y: velocity.y + acceleration.y * dt };
    point = { x: point.x + velocity.x * dt, y: point.y + velocity.y * dt };
    return point;
  })];
}
