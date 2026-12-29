import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { createGroupWorld, groupPersonality, groupSeed, placeItem, tickWorld } from "./simulation";

const require = createRequire(import.meta.url);
const oracle = require("/workspace/dream-lab/oracle.cjs");

function snapshot(w: any) {
  return JSON.stringify({
    frame: w.frame, rain: w.rain, blooms: w.blooms, echoes: w.echoes, meetings: w.meetings,
    objects: w.objects, bloom: w.bloom, ripple: w.ripple,
    school: w.school.map((c: any) => ({ x: c.x, y: c.y, vx: c.vx, vy: c.vy, phase: c.phase, wake: c.wake, target: c.target,
      intent: c.choice.intent, reason: c.choice.reason, expression: c.choice.expression, pose: c.choice.pose, scores: c.choice.scores })),
  });
}

describe("oracle", () => {
  it("matches", () => {
    for (let g = 1; g <= 64; g++) {
      expect(groupSeed(g)).toBe(oracle.groupSeed(g));
      expect(groupPersonality(g)).toEqual(oracle.personality(g));
      const mine = createGroupWorld(g);
      const theirs = oracle.ad(oracle.groupSeed(g), oracle.personality(g));
      for (let t = 0; t < 1500; t++) {
        if (t === 40) { placeItem(mine, "seed", 0.3, 0.1); oracle.ed(theirs, "seed", 0.3, 0.1); }
        if (t === 200) { placeItem(mine, "stone", -0.4, 0.5); oracle.ed(theirs, "stone", -0.4, 0.5); }
        if (t === 330) { placeItem(mine, "light", 0.1, -0.2); oracle.ed(theirs, "light", 0.1, -0.2); }
        if (t === 500 || t === 900) { placeItem(mine, "rain", 0, 0); oracle.ed(theirs, "rain", 0, 0); }
        tickWorld(mine); oracle.td(theirs);
        if (t % 25 === 0) expect(snapshot(mine), `group ${g} tick ${t}`).toBe(snapshot(theirs));
      }
      expect(snapshot(mine)).toBe(snapshot(theirs));
    }
  });
});
