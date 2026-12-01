import { isPrime, modulo, sampleMath, type Point } from "./core";
import type { Competency } from "./memory";

export const WORLDS = [
  { id: "garden", name: "Geometry Garden", instruction: "Add rings and find the points where they cross.", concept: "Each ring centre lies one radius from the middle. The repeated angle gives the garden rotational symmetry.", skill: "geometry" },
  { id: "harmonics", name: "Harmonic Chamber", instruction: "Change the frequency and count how many waves fit.", concept: "Doubling a frequency fits twice as many cycles into the same width. Add a second wave to see their sum.", skill: "functions" },
  { id: "chance", name: "Probability Forest", instruction: "Release seeds and compare which colours land most often.", concept: "The weight of a colour divided by the total weight gives its probability. A larger sample still has variation.", skill: "probability" },
  { id: "gravity", name: "Gravity Workshop", instruction: "Change the launch angle or pull, then send a seed into orbit.", concept: "Acceleration points toward the attractor. The path changes whenever the direction of the force differs from the direction of motion.", skill: "measurement" },
  { id: "recursion", name: "Recursive Observatory", instruction: "Grow the next layer. Change the angle and see where the branches meet.", concept: "Each branch repeats the same rule on a shorter length. At depth n there are 2ⁿ − 1 segments.", skill: "patterns" },
  { id: "coordinates", name: "Coordinate Expedition", instruction: "Guide the explorer to the glowing grid point.", concept: "The first coordinate measures horizontal position and the second measures vertical position.", skill: "geometry" },
  { id: "numbers", name: "Number Foundry", instruction: "Explore the factors of a number and find out whether it is prime.", concept: "A prime is a whole number greater than 1 with exactly two positive factors: 1 and itself.", skill: "multiplication" },
  { id: "logic", name: "Logic Engine", instruction: "Change the rule and follow how one row grows into the next.", concept: "The cell and its two neighbours form a three-bit number. That number selects the bit of the rule that makes the next cell.", skill: "algebra" },
  { id: "ecosystem", name: "Ecosystem Simulator", instruction: "Change available resources and track the population over ten seasons.", concept: "This simplified model adds births and removes losses from the preceding population. The resource level limits growth.", skill: "statistics" },
  { id: "observatory", name: "MOSS60 Observatory", instruction: "Move through the strand positions and compare the three digits.", concept: "Add the three aligned digits and take the remainder modulo 10. The strands supply deterministic inputs for the simulations.", skill: "number" },
  { id: "fractions", name: "Fraction Forge", instruction: "Slice geometric fruit and serve exactly the requested share.", concept: "The denominator counts all equal pieces. The numerator counts the pieces you serve.", skill: "fractions" },
  { id: "prime", name: "Prime Serpent", instruction: "Guide the serpent onto a prime crystal. Reach three to open the next den.", concept: "Each crystal shows a number. A prime crystal only divides evenly by 1 and itself.", skill: "multiplication" },
  { id: "flight", name: "Harmonic Flight", instruction: "Fly through the wave gates. Climb or dive one lane at a time.", concept: "Each gate samples the sum of repeating sine and cosine waves. Combined waves can reinforce or cancel each other.", skill: "functions" },
  { id: "rescue", name: "Recursive Rescue", instruction: "Follow the branches to find the missing glow seed.", concept: "Each branch splits its range into two equal halves. Repeating this decision finds a leaf without checking every branch.", skill: "patterns" },
  { id: "gravity-garden", name: "Gravity Garden", instruction: "Move the moon to bend the seed's path into the planter.", concept: "The moving seed accelerates toward the moon. Changing the moon's position changes the direction of the pull throughout the flight.", skill: "modelling" },
  { id: "sequence", name: "Sequence Temple", instruction: "Place the missing tile to unlock the next chamber.", concept: "Compare adjacent terms for a repeated change. Some sequences grow by the same amount and others by the same factor.", skill: "algebra" },
  { id: "mirror", name: "Mirror Kingdom", instruction: "Light the tiles on the right that mirror the pattern on the left.", concept: "A reflection places every tile the same distance from the mirror line on the opposite side.", skill: "geometry" },
] as const satisfies readonly {
  id: string; name: string; instruction: string; concept: string; skill: Competency;
}[];

export type WorldId = (typeof WORLDS)[number]["id"];
export type PuzzleWorld = "flight" | "rescue" | "gravity-garden" | "sequence" | "mirror";
export function isPuzzleWorld(id: WorldId): id is PuzzleWorld {
  return id === "flight" || id === "rescue" || id === "gravity-garden" || id === "sequence" || id === "mirror";
}
export const CHALLENGE_WORLDS: Partial<Record<Competency, WorldId>> = {
  fractions: "fractions", geometry: "coordinates", multiplication: "prime",
  functions: "flight", patterns: "rescue", modelling: "gravity-garden", algebra: "sequence",
};

export function fractionOrder(seed: number, round: number, level: number) {
  const parts = 2 + level * 2 + Math.floor(sampleMath(seed, round * 2) * 3);
  const requested = 1 + Math.floor(sampleMath(seed, round * 2 + 1) * (parts - 1));
  return { parts, requested };
}

export function coordinateTarget(seed: number, round: number, level: number): Point {
  const width = 2 + level;
  const x = Math.floor(sampleMath(seed, 2 * round) * (2 * width + 1)) - width;
  const y = Math.floor(sampleMath(seed, 2 * round + 1) * (2 * width + 1)) - width;
  return x === 0 && y === 0 ? { x: 1, y } : { x, y };
}

export function crystalDen(seed: number, round: number, level: number) {
  const start = 2 + level * 19 + Math.floor(sampleMath(seed, round) * 45);
  let prime = start;
  while (!isPrime(prime)) prime++;
  const numbers = [prime, 2 * (start + 1), 3 * (start + 2)];
  const offset = Math.floor(sampleMath(seed, round + 149) * numbers.length);
  return numbers.map((_, i) => numbers[modulo(i + offset, numbers.length)]);
}

export function ecosystem(resource: number) {
  let population = 8;
  const capacity = resource * 5;
  return Array.from({ length: 11 }, (_, season) => {
    const current = population;
    const births = .5 * population * Math.max(0, 1 - population / capacity);
    population = Math.max(0, Math.round(population + births - .12 * population));
    return { season, population: current };
  });
}
