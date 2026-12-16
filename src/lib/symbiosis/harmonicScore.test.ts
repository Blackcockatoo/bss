import { expect, it } from "vitest";
import { handshakeScore } from "./harmonicScore";

it("combines both public voices into the same score on each device", () => {
  const blue = "A".repeat(43), amber = "V".repeat(43), transcript = "Q".repeat(43);
  const score = handshakeScore(blue, amber, transcript);
  expect(score).toEqual(handshakeScore(amber, blue, transcript));
  expect(score).toHaveLength(7);
  expect(score.slice(0, 4)).not.toEqual(handshakeScore(blue, blue, transcript).slice(0, 4));
  expect(score.slice(-3).every((note) => note.start > score[3].start)).toBe(true);
  expect(score.every((note) => note.frequency > 0 && note.level <= 0.033 && note.duration <= 0.73)).toBe(true);
});
