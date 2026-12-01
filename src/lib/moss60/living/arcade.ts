import { modulo, polar, sampleMath, TAU, type Point } from "./core";

export const LEGACY_MATH_GAMES = {
  runner: { title: "Runner", instruction: "Cross the course. Hop over a gap and stride over solid ground.", skill: "patterns" },
  collider: { title: "Collider", instruction: "Set a launch angle and bank the puck off the walls into the goal.", skill: "measurement" },
  astrolabe: { title: "Astrolabe", instruction: "Rotate both orbital pointers to their sockets.", skill: "geometry" },
  glyph: { title: "Glyph Nest", instruction: "Turn and flip the hatchling's glyph until it matches its nest.", skill: "geometry" },
} as const;
export type LegacyMathGame = keyof typeof LEGACY_MATH_GAMES;
const grid = 6;
const glyph = [[1, 1], [1, 2], [2, 2], [3, 2], [3, 4], [4, 1]];

export function runnerCourse(seed: number, round: number) {
  const cycle = [0, 1, 0, 0, 1, 0, 1, 0];
  const offset = Math.floor(sampleMath(seed, round) * cycle.length);
  return Array.from({ length: 16 }, (_, i) => Boolean(cycle[(i + offset) % cycle.length]));
}

export function puckPath(angle: number): Point[] {
  let x = 67, y = 93;
  let { x: vx, y: vy } = polar(angle * TAU / 24, 4.2);
  return Array.from({ length: 93 }, (_, i) => {
    if (i > 0) {
      x += vx;
      y += vy;
      if (x < 14 || x > 286) { vx *= -1; x = x < 14 ? 28 - x : 572 - x; }
      if (y < 14 || y > 153) { vy *= -1; y = y < 14 ? 28 - y : 306 - y; }
    }
    return { x, y };
  });
}

export function orbitAngle(step: number, radius: number) {
  return polar((step / 12 - .25) * TAU, radius);
}

export function transformGlyph(turn: number, flipped: boolean) {
  return glyph.map(([u, v]) => {
    let x = flipped ? grid - 1 - u : u;
    let y = v;
    for (let i = 0; i < modulo(turn, 4); i++) [x, y] = [grid - 1 - y, x];
    return [x, y] as const;
  }).sort(([ax, ay], [bx, by]) => ay * grid + ax - by * grid - bx);
}
