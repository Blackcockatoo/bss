import { describe, expect, it } from "vitest";
import { anatomicalContour, anatomyMesh, companionAnatomy } from "./anatomy";
import { createMathSignature } from "./core";
import { puckPath, runnerCourse, transformGlyph } from "./arcade";
import { modelProject } from "./projects";

describe("Living Mathematics expansion", () => {
  it("builds stable closed anatomical contours and a bounded Voronoi dual", () => {
    const signature = createMathSignature();
    const body = companionAnatomy(signature);
    expect(companionAnatomy(signature)).toBe(body);
    expect(body.cells).toHaveLength(2 * signature.symmetry + 1);
    expect(body.cells.flat().every(p => Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1)).toBe(true);
    expect(anatomicalContour(body, 200, 210, 40, 60)).toMatch(/^M.*Q.* Z$/);
    expect(anatomicalContour(body, 0, 0, 1, 1, true)).toMatch(/^M.*L.* Z$/);
    const left = { x: -.5, y: 0 }, right = { x: .5, y: 0 };
    const mesh = anatomyMesh([left, right]);
    expect(mesh.links).toEqual([[left, right]]);
    expect(mesh.cells[0].every(p => p.x <= 0)).toBe(true);
  });

  it("builds deterministic arcade courses, reflected trajectories and glyph rotations", () => {
    const route = runnerCourse(123, 7);
    expect(route.slice(0, 8)).toEqual(route.slice(8));
    expect(puckPath(0).every(p => p.x >= 14 && p.x <= 286 && p.y === 93)).toBe(true);
    expect(puckPath(0).at(-1)!.x).toBeLessThan(puckPath(0).at(48)!.x);
    expect(transformGlyph(4, false)).toEqual(transformGlyph(0, false));
    expect(transformGlyph(0, true)).not.toEqual(transformGlyph(0, false));
  });

  it("gives observable feedback on six mathematical constructions", () => {
    expect(modelProject("habitat", [4, 4, 4]).status).toContain("Equal space");
    expect(modelProject("bridge", [4, 2, 5]).status).toContain("bends");
    expect(modelProject("bridge", [4, 4, 5]).status).toContain("holds");
    expect(modelProject("orbit", [2, 4, 1]).status).toContain("separated");
    expect(modelProject("artwork", [6, 3, 1]).status).toContain("3 rotational positions");
    expect(modelProject("melody", [2, 3, 4]).status).toContain("220 Hz and 330 Hz");
    expect(modelProject("motion", [3, 2, 4]).status).toContain("closed loop");
  });
});
