import type { Genome } from "@/lib/genome";
import { deriveMoss60PetProfile } from "./petProfile";

const average = (strand: string) =>
  Array.from(strand).reduce((total, digit) => total + Number(digit), 0) / strand.length / 9;

export function deriveMoss60Embodiment(genome: Genome) {
  const { strands } = deriveMoss60PetProfile({ genome, source: "live" });
  const red = average(strands.red);
  const blue = average(strands.blue);
  const black = average(strands.black);
  const beatMs = Math.round(600 - blue * 240);
  const restMs = Math.round(140 + black * 280);
  return {
    expressionStrength: .85 + red * .30,
    expressionPace: 480 / beatMs,
    idleRest: .84 + black * .36,
    beatMs,
    restMs,
    // The opening digit of each strand sets the size of its group.
    motif: [strands.red, strands.blue, strands.black].map(strand => 1 + Number(strand[0]) % 4),
  };
}

export type Moss60Embodiment = ReturnType<typeof deriveMoss60Embodiment>;
