import { polar, TAU, type Point } from "./core";
import type { Competency } from "./memory";

export const MATH_PROJECTS = {
  habitat: { name: "Habitat designer", prompt: "Give three habitats equal space. Add and move plots, then design your own balance.", learn: "Each plot is one square unit. The ratio compares the counts, and the total is the sum of the three counts.", labels: ["Water plots", "Shelter plots", "Play plots"], initial: [3, 2, 4], max: [8, 8, 8], skill: "ratios" },
  bridge: { name: "Bridge builder", prompt: "Build a triangular truss. Test it under load, then find the lightest design that holds your cargo.", learn: "The load index is cargo units multiplied by bay count, then divided by the number of braced bays.", labels: ["Bays", "Brace pairs", "Cargo units"], initial: [4, 2, 5], max: [8, 8, 12], skill: "modelling" },
  orbit: { name: "Orbital system", prompt: "Place two satellites. Change their orbit sizes until the paths are separated.", learn: "In this idealised model circular period is proportional to radius raised to 3/2. Outer satellites take longer to go around.", labels: ["Inner radius", "Outer radius", "Time"], initial: [2, 4, 1], max: [6, 7, 12], skill: "measurement" },
  artwork: { name: "Geometric artwork", prompt: "Layer two polygons. Change sides and rotation to find the repeats you like best.", learn: "A regular polygon with n sides repeats after a turn of 360° divided by n. Two concentric polygons share only rotations that preserve both shapes.", labels: ["First sides", "Second sides", "Turn steps"], initial: [6, 3, 1], max: [12, 12, 12], min: [3, 3, 0], skill: "geometry" },
  melody: { name: "Harmonic composer", prompt: "Choose two pitches and a mix. Listen, change one pitch and compare.", learn: "The pitches are multiples of a 110 Hz fundamental. A simple ratio makes a repeating interval in the wave.", labels: ["First harmonic", "Second harmonic", "Mix"], initial: [2, 3, 4], max: [8, 8, 8], skill: "functions" },
  motion: { name: "Creature choreography", prompt: "Program a turn, step and repeat. Find a loop that brings your pet back to its start.", learn: "Adding velocity vectors gives total displacement. A route closes when the displacement sums to zero.", labels: ["Turn units", "Step length", "Repeats"], initial: [3, 2, 3], max: [11, 4, 12], skill: "patterns" },
} as const satisfies Record<string, { name: string; prompt: string; learn: string; labels: readonly string[]; initial: readonly number[]; max: readonly number[]; min?: readonly number[]; skill: Competency }>;

export type MathProject = keyof typeof MATH_PROJECTS;
export type ProjectValues = [number, number, number];
export function validProjectValues(values: unknown, id: MathProject): values is ProjectValues {
  const project = MATH_PROJECTS[id];
  const min = "min" in project ? project.min : [1, 1, 1];
  return Array.isArray(values) && values.length === 3 && values.every((n, i) => Number.isInteger(n) && n >= min[i] && n <= project.max[i]);
}

export function testBridge([bays, braces, load]: ProjectValues) {
  const activeBraces = Math.min(bays, braces);
  const demand = load * bays / activeBraces;
  return { activeBraces, demand, holds: demand <= 8 };
}

const polygon = (sides: number, radius: number, phase = 0) =>
  Array.from({ length: sides + 1 }, (_, i) => polar(phase + i * TAU / sides, radius));
const move = (point: Point, x: number, y: number) => ({ x: point.x + x, y: point.y + y });

export function modelProject(id: MathProject, [a, b, c]: ProjectValues) {
  let status: string;
  let paths: Point[][] = [];
  let dots: Point[] = [];
  switch (id) {
    case "habitat": {
      const total = a + b + c;
      paths = [a, b, c].flatMap((count, row) => Array.from({ length: count }, (_, i) =>
        polygon(4, 11, Math.PI / 4).map(point => move(point, 68 + 21 * i, 49 + 34 * row))));
      status = `${total} square units. Water : shelter : play = ${a} : ${b} : ${c}. ${a === b && b === c ? "Equal space for each group." : ""}`;
      break;
    }
    case "bridge": {
      const span = 210 / a;
      const { demand, holds } = testBridge([a, b, c]);
      paths = [[{ x: 45, y: 120 }, { x: 255, y: 120 }], ...Array.from({ length: a }, (_, i) => {
        const x = 45 + i * span;
        return [{ x, y: 120 }, { x: x + span / 2, y: i < b ? 62 : 112 }, { x: x + span, y: 120 }];
      })];
      dots = Array.from({ length: c }, (_, i) => ({ x: 90 + i * 11, y: 109 }));
      status = `Load per braced bay is ${demand.toFixed(1)}. The model supports 8 units per braced bay. ${holds ? "The bridge holds." : "The bridge bends."}`;
      break;
    }
    case "orbit": {
      const r1 = 13 + 9 * a;
      const r2 = 13 + 9 * b;
      paths = [polygon(48, r1), polygon(48, r2)].map(path => path.map(point => move(point, 150, 86)));
      dots = [{ x: 150, y: 86 }, move(polar(c / a ** 1.5, r1), 150, 86), move(polar(c / b ** 1.5, r2), 150, 86)];
      status = `Periods: ${(a ** 1.5).toFixed(1)} and ${(b ** 1.5).toFixed(1)} time units. ${a === b ? "Both satellites share an orbit." : "The orbits are separated."}`;
      break;
    }
    case "artwork": {
      const common = Array.from({ length: Math.min(a, b) }, (_, i) => i + 1).filter(n => a % n === 0 && b % n === 0).at(-1)!;
      paths = [polygon(a, 62), polygon(b, 74, c * TAU / 12)].map(path => path.map(point => move(point, 150, 86)));
      status = `The two shapes share ${common} rotational positions, counting the full turn.`;
      break;
    }
    case "melody":
      paths = [0, 1, 2].map(layer => Array.from({ length: 111 }, (_, i) => {
        const time = TAU * i / 110;
        const first = 34 * Math.sin(a * time);
        const second = 24 * c / 8 * Math.sin(b * time);
        return { x: 12 + i * 2.5, y: 86 - (layer === 2 ? first + second : layer === 0 ? first : second) };
      }));
      status = `${a * 110} Hz and ${b * 110} Hz. Frequency ratio ${a}:${b}; second wave mix ${c}/8.`;
      break;
    case "motion": {
      const route: Point[] = [{ x: 0, y: 0 }];
      for (let i = 0; i < c; i++) {
        const delta = polar(i * a * TAU / 12, b);
        const previous = route.at(-1)!;
        route.push(move(previous, delta.x, delta.y));
      }
      const extent = Math.max(5, ...route.map(p => Math.max(Math.abs(p.x), Math.abs(p.y))));
      const end = route.at(-1)!;
      paths = [route.map(p => ({ x: 150 + 68 * p.x / extent, y: 86 - 68 * p.y / extent }))];
      dots = [paths[0][0], paths[0].at(-1)!];
      status = `Displacement ${Math.hypot(end.x, end.y).toFixed(2)} units. ${Math.hypot(end.x, end.y) < .001 ? "You made a closed loop." : "Try a different turn or repeat count."}`;
      break;
    }
  }
  return { paths, dots, status };
}
