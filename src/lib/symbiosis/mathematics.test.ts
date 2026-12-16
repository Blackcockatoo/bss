import { describe, expect, it } from "vitest";
import { canonicalControls, generators, geometry, harmonics, project, visualGenome } from "./mathematics";

describe("public mathematics", () => {
  const zero = "A".repeat(43);
  const sample = visualGenome(zero);
  const controls = canonicalControls(sample);

  it("converts a known 256-bit big-endian fingerprint to fixed-width base seven", () => {
    expect(sample).toEqual("0".repeat(92));
    expect(visualGenome(zero.slice(0,-1)+"E")).toEqual("0".repeat(91)+"1");
    expect(visualGenome(zero.slice(0,-1)+"I")).toEqual("0".repeat(91)+"2");
  });

  it("produces deterministic finite paths in every mode", () => {
    for (const name of Object.keys(generators) as (keyof typeof generators)[]) {
      const paths = geometry(name,sample,controls);
      expect(paths.some((path) => path.length)).toBe(true);
      expect(paths).toEqual(geometry(name,sample,controls));
      for (const point of paths.flat()) {
        expect(point.every(Number.isFinite)).toBe(true);
        expect(project(point,controls).every(Number.isFinite)).toBe(true);
      }
    }
  });

  it("constructs 16 vertices and 32 single-coordinate tesseract edges", () => {
    const edges = geometry("Tesseract",sample,controls);
    expect(edges).toHaveLength(32);
    expect(new Set(edges.flat().map((point) => point.join(","))).size).toBe(16);
    for (const [a,b] of edges) expect(a.filter((v,i) => v !== b[i])).toHaveLength(1);
  });

  it("projects a known S³ equator point without distortion", () => {
    expect(project([1,0,0,0],{...controls,phase:0,tilt:0,projection:"stereographic"})).toEqual([1,0]);
    expect(harmonics(sample,0)).toBe(0);
  });
});
