import { MOSS_BLUE_STRAND } from "@/lib/moss60/strandSequences";

export const VISUAL_VERSION = 1;
export const spectrum = ["#55faff", "#72beff", "#8e8bff", "#bc89ff", "#f09ce8", "#ffc992", "#96ffc7"];
export const generators = {
  Fourier: "Σ aₙ sin(nθ + φₙ)",
  Lissajous: "(sin(aθ + φ), sin(bθ))",
  Rose: "r = cos(kθ)",
  Epicycloid: "z = (R+r)eⁱᶿ − r eⁱ⁽ᴿ⁺ʳ⁾ᶿ/ʳ",
  Hypocycloid: "z = (R−r)eⁱᶿ + r e⁻ⁱ⁽ᴿ⁻ʳ⁾ᶿ/ʳ",
  Lorenz: "ẋ = σ(y−x), ẏ = x(ρ−z)−y, ż = xy−βz",
  Clifford: "x′ = sin(ay)+c cos(ax), y′ = sin(bx)+d cos(by)",
  "Torus knot": "((R+r cos qθ) cos pθ, (R+r cos qθ) sin pθ, r sin qθ)",
  Möbius: "z ↦ (z+a)/(1+āz)",
  Recursive: "Each segment divides into four Koch segments",
  Voronoi: "Vᵢ = { x : ‖x−pᵢ‖ ≤ ‖x−pⱼ‖ for all j }",
  Phyllotaxis: "r = √(n/N), θ = nπ(3−√5)",
  Automaton: "Rule 90 · next cell = left XOR right",
  Complex: "z ↦ zᵏ",
  Tesseract: "Vertices (±1, ±1, ±1, ±1) · edges differ in one coordinate",
  Spherical: "Re Y₂² ∝ sin²θ cos(2φ)",
  Modular: "Connect j to kj mod N",
  "MOSS60 barcode": "Heights follow the canonical blue strand and visual base-7 digits",
  "Clifford torus": "(cos u, sin u, cos v, sin v) / √2",
} as const;

export type Generator = keyof typeof generators;
export type Point = readonly [number, number, number, number];
export type Path = readonly Point[];
export type Controls = {
  frequency: number; amplitude: number; phase: number; depth: number; tilt: number;
  symmetry: number; density: number; colour: number; plane: "xw" | "yw" | "zw"; projection: "flat" | "3D" | "4D" | "stereographic";
};

const TAU = 2 * Math.PI;
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const point = (x: number, y: number, z = 0, w = 0): Point => [x, y, z, w];
const polar = (r: number, t: number) => point(r * Math.cos(t), r * Math.sin(t));

export function visualGenome(publicFingerprint?: string) {
  // Interpret the 256-bit public fingerprint as an unsigned integer.
  // The canonical strand supplies a fixed, public laboratory sample.
  if (!publicFingerprint || !/^[A-Za-z0-9_-]{43}$/.test(publicFingerprint)) {
    return Array.from(MOSS_BLUE_STRAND, Number).map((digit) => digit % 7).join("").padStart(92, "0");
  }
  let value = 0n;
  for (const symbol of publicFingerprint) value = (value << 6n) + BigInt(alphabet.indexOf(symbol));
  return (value >> 2n).toString(7).padStart(92, "0");
}

export function canonicalControls(genome: string): Controls {
  const digit = (index: number) => Number(genome.at(-14 + index) ?? 0);
  return {
    tilt: (digit(0) - 3) / 4, frequency: 2 + digit(1), symmetry: 3 + digit(2),
    depth: 1 + digit(3) % 3, amplitude: 0.4 + digit(4) / 12, phase: digit(5) * TAU / 7,
    colour: digit(6), density: 384, plane: "xw", projection: "4D",
  };
}

export function harmonics(genome: string, t: number) {
  return Array.from({ length: 7 }, (_, n) => {
    const digit = Number(genome.at(-7 + n) ?? 0);
    return (1 + digit) / (28 * (n + 1)) * Math.sin((n + 1) * t + digit * TAU / 7);
  }).reduce((sum, term) => sum + term, 0);
}

function clip(cell: Point[], site: Point, other: Point): Point[] {
  const distance = ([x, y]: Point) => (x - site[0]) ** 2 + (y - site[1]) ** 2 - (x - other[0]) ** 2 - (y - other[1]) ** 2;
  return cell.flatMap((a, index) => {
    const b = cell[(index + 1) % cell.length];
    const d = distance(a), e = distance(b);
    const crossing = (d <= 0) !== (e <= 0);
    const t = crossing ? d / (d - e) : 0;
    return [...(d <= 0 ? [a] : []), ...(crossing ? [point(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]))] : [])];
  });
}

function koch(a: Point, b: Point, depth: number): Point[] {
  if (!depth) return [a];
  const dx = (b[0] - a[0]) / 3, dy = (b[1] - a[1]) / 3;
  const p = point(a[0] + dx, a[1] + dy), q = point(a[0] + 2 * dx, a[1] + 2 * dy);
  const apex = point(p[0] + (dx + Math.sqrt(3) * dy) / 2, p[1] + (dy - Math.sqrt(3) * dx) / 2);
  return [...koch(a,p,depth-1), ...koch(p,apex,depth-1), ...koch(apex,q,depth-1), ...koch(q,b,depth-1)];
}

export function geometry(generator: Generator, genome: string, c: Controls): Path[] {
  const n = Math.min(768, Math.max(64, Math.round(c.density)));
  const f = c.frequency, phase = c.phase, a = c.amplitude, k = c.symmetry;
  const sample = (get: (theta: number, index: number) => Point) => Array.from({ length: n + 1 }, (_, i) => get(i / n * TAU, i));
  const siteCount = generator === "Voronoi" ? 16 : Math.round(n / 2);
  const sites = Array.from({ length: siteCount }, (_, i) =>
    polar(Math.sqrt((i + 0.5) / siteCount) * 0.86, i * Math.PI * (3 - Math.sqrt(5)) + phase));
  switch (generator) {
    case "Tesseract": {
      const vertices = Array.from({ length: 16 }, (_, i) => point(...([0, 1, 2, 3].map((b) => (i & (1 << b)) ? 0.5 : -0.5) as [number,number,number,number])));
      return vertices.flatMap((v, i) => [0, 1, 2, 3].filter((b) => !(i & (1 << b))).map((b) => [v, vertices[i ^ (1 << b)]]));
    }
    case "Clifford torus":
      return Array.from({ length: 16 }, (_, i) => {
        const v = i * TAU / 8;
        return sample((u) => i < 8 ? point(Math.cos(u)*0.57, Math.sin(u)*0.57, Math.cos(v)*0.57, Math.sin(v)*0.57)
          : point(Math.cos(v)*0.57, Math.sin(v)*0.57, Math.cos(u)*0.57, Math.sin(u)*0.57));
      });
    case "Fourier": return [sample((t) => polar(0.57 + harmonics(genome, f * t + phase) * a, t))];
    case "Lissajous": return [sample((t) => point(0.77 * Math.sin(f*t+phase), 0.7 * Math.sin(k*t)))];
    case "Rose": return [sample((t) => polar(0.85 * Math.cos(k*t+phase), t))];
    case "Epicycloid":
    case "Hypocycloid": {
      const sign = generator === "Epicycloid" ? 1 : -1;
      return [sample((t) => point(((k + sign)*Math.cos(t) - sign*Math.cos((k + sign)*t)) / (k+2),
        ((k + sign)*Math.sin(t) - Math.sin((k + sign)*t)) / (k+2)))];
    }
    case "Lorenz": {
      let x = 0.1, y = 0, z = 0;
      return [sample(() => {
        for (let j = 0; j < 5; j++) {
          const dx = (8 + f) * (y-x), dy = x*(24+6*a-z)-y, dz = x*y-(8/3)*z;
          x += 0.005*dx; y += 0.005*dy; z += 0.005*dz;
        }
        return point(x/25, (z-23)/27, y/21);
      }).slice(20)];
    }
    case "Clifford": {
      let x = 0.1, y = 0;
      return [sample(() => {
        [x,y] = [Math.sin((1 + a)*y)-1.2*Math.cos((1+a)*x), Math.sin((-1-f/7)*x)+0.8*Math.cos((-1-f/7)*y)];
        return point(x/2.7,y/2.7);
      })];
    }
    case "Torus knot": return [sample((t) => {
      const r = 0.24 + a/12, length = 0.49 + r*Math.cos(k*t);
      return point(length*Math.cos(f*t), length*Math.sin(f*t), r*Math.sin(k*t));
    })];
    case "Möbius":
      return Array.from({ length: 7 }, (_, i) => sample((t) => {
        const [x,y] = polar((i + 1)*0.105, t+phase);
        const h = a/2, d = (1+h*x)**2+(h*y)**2;
        return point(((x+h)*(1+h*x)+h*y*y)/d, (y*(1+h*x)-(x+h)*h*y)/d);
      }));
    case "Recursive": {
      const vertices = [0, 1, 2].map((i) => polar(0.69, -Math.PI/2+i*TAU/3));
      return [[...vertices.flatMap((p,i) => koch(p, vertices[(i+1)%3], Math.min(4, c.depth))), vertices[0]]];
    }
    case "Voronoi": return sites.map((site, i) => {
      const box = [point(-0.85,-0.85),point(0.85,-0.85),point(0.85,0.85),point(-0.85,0.85)];
      const cell = sites.reduce((region,p,j) => i === j ? region : clip(region,site,p),box);
      return cell.length ? [...cell,cell[0]] : [];
    });
    case "Phyllotaxis": return sites.map((site) => [site]);
    case "Automaton": {
      const paths: Point[][] = [];
      let cells = Array.from({ length: 61 }, (_, i) => +(i === 30));
      for (let row=0; row<29; row++) {
        cells.forEach((active, column) => { if (active) paths.push([point((column-30)/34, (row-14)/19)]); });
        cells = cells.map((_, i) => (cells[i-1] ?? 0) ^ (cells[i+1] ?? 0));
      }
      return paths;
    }
    case "Complex": return Array.from({ length: 10 }, (_, i) => sample((t) => polar((0.92*(i+1)/10)**k, k*t+phase+i/8)));
    case "Spherical": return Array.from({ length: 13 }, (_, i) => {
      const phi = i*Math.PI/12;
      return sample((t) => {
        const r = 0.45 + 0.39 * Math.sin(phi)**2*Math.cos(2*t+phase);
        return point(r*Math.sin(phi)*Math.cos(t),r*Math.sin(phi)*Math.sin(t),r*Math.cos(phi));
      });
    });
    case "Modular": return Array.from({ length: 60 }, (_, i) => [polar(0.86,i*TAU/60),polar(0.86,((i*f)%60)*TAU/60)]);
    case "MOSS60 barcode": return Array.from(MOSS_BLUE_STRAND, (digit,i) => {
      const height = (Number(digit)+1)/22 + Number(genome.at(-1-i) ?? 0)/32;
      return [point((i-27.5)/33,-height), point((i-27.5)/33,height)];
    });
  }
}

export function project([x,y,z,w]: Point, c: Controls): [number,number] {
  if (c.projection === "flat") return [x,y];
  // Unit quaternion rotation about the normalized axis (1, 1, 0).
  if (c.projection === "4D" || c.projection === "stereographic") {
    const u = [x,y,z];
    const axis = c.plane === "xw" ? 0 : c.plane === "yw" ? 1 : 2;
    const v = u[axis];
    const s = Math.sin(c.phase), cosine = Math.cos(c.phase);
    u[axis] = v*cosine-w*s;
    const rotatedW = v*s+w*cosine;
    if (c.projection === "stereographic") {
      // Radially normalize onto S³ and project from its north pole.
      // The viewport clips near-pole values to keep the plot readable.
      const length = Math.hypot(...u,rotatedW);
      const denominator = Math.max(0.07,length-rotatedW);
      [x,y,z] = u.map((coordinate) => coordinate/denominator);
    } else {
      [x,y,z] = u.map((coordinate) => coordinate/(2.1-rotatedW)*2.1);
    }
  }
  const q = Math.sin(c.tilt/2)/Math.sqrt(2), r = Math.cos(c.tilt/2);
  const tx = 2*q*z, ty = -tx, tz = 2*q*(y-x);
  return [x+r*tx+q*tz, y+r*ty-q*tz];
}
