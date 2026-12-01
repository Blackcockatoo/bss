import { bodyContour, branches, circleIntersections, polar, sampleMath, TAU, type MathSignature, type Point } from "./core";

const epsilon = 1e-6;
const square = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];

function bisector(a: Point, b: Point) {
  const x = b.x - a.x;
  const y = b.y - a.y;
  const offset = ((b.x ** 2 + b.y ** 2) - (a.x ** 2 + a.y ** 2)) / 2;
  return (p: Point) => x * p.x + y * p.y - offset;
}

function clip(polygon: Point[], distance: (point: Point) => number) {
  return polygon.flatMap((b, i) => {
    const a = polygon.at(i - 1)!;
    const before = distance(a);
    const after = distance(b);
    if (before <= 0 && after <= 0) return [b];
    if (before > 0 && after > 0) return [];
    const t = before / (before - after);
    const intersection = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    return after <= 0 ? [intersection, b] : [intersection];
  });
}

export function anatomyMesh(sites: readonly Point[]) {
  const cells = sites.map((a, i) => sites.reduce((cell, b, j) => i === j ? cell : clip(cell, bisector(a, b)), square));
  const links = sites.flatMap((a, i) => sites.slice(i + 1).flatMap(b => {
    const distance = bisector(a, b);
    const polygon = cells[i];
    // Cells sharing an edge have connected sites in the Delaunay dual.
    const sharedEdge = polygon.some((p, k) => {
      const q = polygon.at(k - 1)!;
      return Math.abs(distance(p)) < epsilon && Math.abs(distance(q)) < epsilon && Math.hypot(p.x - q.x, p.y - q.y) > epsilon;
    });
    return sharedEdge ? [[a, b] as const] : [];
  }));
  return { cells, links };
}

const cache = new WeakMap<MathSignature, ReturnType<typeof makeAnatomy>>();

function makeAnatomy(signature: MathSignature) {
  const sites = Array.from({ length: signature.symmetry * 2 + 1 }, (_, i) => {
    if (i === 0) return { x: 0, y: 0 };
    const phase = (i - 1) * TAU / (signature.symmetry * 2) - Math.PI / 2;
    return polar(phase, .45 + .28 * sampleMath(signature.seed, i));
  });
  const { cells, links } = anatomyMesh(sites);
  const contours = bodyContour(signature, signature.symmetry * 8);
  const centres = [polar(0, .25), polar(Math.PI, .25)];
  return {
    cells, links, contours, symmetry: signature.symmetry,
    proportion: .94 + .12 * (signature.aspect - .8) / .4,
    lens: circleIntersections(centres[0], centres[1], .48),
    branches: branches(signature.depth, .33 + signature.intersections[5] / 30, .56),
    spiral: Array.from({ length: 33 }, (_, i) => polar(i * TAU / 22, i * .021)),
  };
}

export function companionAnatomy(signature: MathSignature) {
  let anatomy = cache.get(signature);
  if (!anatomy) {
    anatomy = makeAnatomy(signature);
    cache.set(signature, anatomy);
  }
  return anatomy;
}
export type CompanionAnatomy = ReturnType<typeof companionAnatomy>;

export function anatomicalContour(anatomy: CompanionAnatomy, cx: number, cy: number, rx: number, ry: number, faceted = false) {
  const points = anatomy.contours.map(p => ({ x: cx + rx * p.x, y: cy + ry * p.y }));
  return points.map((p, i) => {
    const next = points[(i + 1) % points.length];
    const mid = (a: Point, b: Point) => `${((a.x + b.x) / 2).toFixed(2)} ${((a.y + b.y) / 2).toFixed(2)}`;
    const coordinate = `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    if (faceted) return `${i ? "L" : "M"}${coordinate}`;
    return `${i ? "" : `M${mid(points.at(-1)!, p)}`}Q${coordinate} ${mid(p, next)}`;
  }).join(" ") + " Z";
}
