// Dream laboratory canvas drawing.
// Rebuilt from Tom's compiled offline "Dream laboratory" build, with descriptive
// names. The shapes, colours and positions are unchanged.
import type { Creature, DreamWorld } from "./simulation";
// Same seeded sampler as the simulation (Moss60 sampleMath), so each group's
// scenery is always drawn the same way.
import { sampleMath } from "@/lib/moss60/living/core";

const TAU = 2 * Math.PI;
type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;

function fillEllipse(ctx: Ctx, x: number, y: number, radiusX: number, radiusY: number, paint: Paint, rotation = 0) {
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, rotation, 0, TAU);
  ctx.fill();
}

/** Soft round glow that fades to transparent at `radius`. */
function glow(ctx: Ctx, x: number, y: number, radius: number, colour: string) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(1, colour.slice(0, 7) + "00");
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function strokeEllipse(ctx: Ctx, x: number, y: number, radiusX: number, radiusY: number, paint: Paint, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, rotation, 0, TAU);
  ctx.strokeStyle = paint;
  ctx.stroke();
}

const SKY_STOPS: [number, string][] = [
  [0, "#0d1039"],
  [0.19, "#555196"],
  [0.28, "#e8959b"],
  [0.31, "#ffca8c"],
  [0.32, "#477ca3"],
  [0.5, "#143861"],
  [0.76, "#092541"],
  [1, "#04152c"],
];
const HILL_COLOURS = ["#7e5785", "#423e71", "#182e52"];
const REED_COLOURS = ["#114463", "#116170", "#041126", "#082139"];

/** Draw the still background (sky, sun, hills, water flecks and reeds) for a group's seed. */
export function drawBackground(ctx: Ctx, width: number, height: number, seed: number) {
  const horizon = height * 0.31;
  const sunRadius = Math.min(width, height) * 0.084;

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  for (const [stop, colour] of SKY_STOPS) sky.addColorStop(stop, colour);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  glow(ctx, width * 0.5, horizon * 0.72, sunRadius * 4, "#ffb365aa");
  for (let i = 0; i < 95; i++) {
    fillEllipse(ctx, width * sampleMath(seed, i), horizon * sampleMath(seed, 120 + i), 0.55, 0.85, "#fff7d2ad");
  }
  for (let ring = 1; ring <= 4; ring++) {
    const radius = sunRadius * (1.32 + 0.46 * ring);
    strokeEllipse(ctx, width / 2, horizon * 0.59, radius, radius, "#ffd69743");
  }
  fillEllipse(ctx, width / 2, horizon * 0.59, sunRadius, sunRadius, "#fff3c2");

  // Three layers of hills along the horizon.
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    for (let step = 0; step <= 96; step++) {
      const along = step / 96;
      const shape = (Math.cos(along * TAU + layer * 0.45) * 0.27 + 0.49) * (1 - 0.23 * layer);
      ctx.lineTo(
        along * width,
        horizon *
          (1 -
            shape *
              (0.74 + 0.18 * Math.cos(18 * along + layer) + 0.2 * sampleMath(seed, step + layer * 81))),
      );
    }
    ctx.lineTo(width, horizon);
    ctx.fillStyle = HILL_COLOURS[layer];
    ctx.fill();
  }

  // Faint flecks on the water.
  for (let i = 0; i < 120; i++) {
    const depth = sampleMath(seed, i + 326);
    fillEllipse(
      ctx,
      width * sampleMath(seed, i + 562),
      horizon + (height - horizon) * depth,
      1 + depth * 14,
      0.6,
      "#9be6ff2b",
    );
  }

  // Reeds in both bottom corners (the right side is mirrored).
  for (const side of [0, 1]) {
    ctx.save();
    ctx.translate(width * side, height);
    if (side) ctx.scale(-1, 1);
    for (let i = 0; i < 30; i++) {
      const key = i + side * 70;
      const baseX = width * sampleMath(seed, key) * 0.45;
      const reedHeight =
        (0.06 + 0.44 * Math.max(0, 0.58 - baseX / width)) * height * (0.35 + sampleMath(seed, key + 68));
      ctx.beginPath();
      ctx.moveTo(baseX, 0);
      ctx.bezierCurveTo(baseX + reedHeight * 0.12, -reedHeight * 0.45, baseX - 12, -reedHeight * 0.4, baseX + 16, -reedHeight);
      ctx.bezierCurveTo(baseX + 5, -reedHeight * 0.48, baseX + 21, -reedHeight * 0.48, baseX + 9, 0);
      ctx.fillStyle = REED_COLOURS[i % 4];
      ctx.fill();
      if (i % 4 === 1) {
        glow(ctx, baseX + 16, -reedHeight, 12, "#61ffc059");
        fillEllipse(ctx, baseX + 16, -reedHeight, 1.75, 3.5, "#89ffd2", 0.45);
      }
    }
    ctx.restore();
  }
}

/** Body, fin and outline colours for creatures 0, 1 and 2. */
const CREATURE_COLOURS = [
  ["#77ffde", "#157980", "#7dd7ff"],
  ["#ffc18d", "#ae405b", "#ff999b"],
  ["#d7baff", "#6640bb", "#ba9bff"],
];

function drawCreature(ctx: Ctx, creature: Creature, width: number, height: number) {
  const screenX = ((creature.x + 1) * width) / 2;
  const screenY = ((creature.y + 1) * height) / 2;
  const [body, fin, outline] = CREATURE_COLOURS[creature.index];
  const size = Math.min(width * 0.065, height * 0.08) * (creature.index ? 0.81 : 1);
  const bob = Math.sin(creature.phase);
  // Eyes close briefly once per cycle, and stay nearly closed while settling.
  const eyeOpen =
    creature.choice.intent === "settle"
      ? 0.14
      : Math.max(0.14, Math.min(1, 8 * (1 + Math.cos(creature.phase))));

  ctx.save();
  ctx.translate(screenX, screenY);
  ctx.scale(size, size);
  ctx.lineWidth = 0.038;

  fillEllipse(ctx, 0, 1.25, 1.15, 0.19, "#0410246e");
  glow(ctx, 0, 0, 2.35 + creature.wake, body + "50");
  if (creature.wake > 0.03) {
    ctx.globalAlpha = creature.wake;
    strokeEllipse(ctx, 0, 0, 2.7 - creature.wake, 1.75 - creature.wake, body);
    ctx.globalAlpha = 1;
  }
  ctx.translate(0, bob * 0.068 - creature.wake * 0.15);
  ctx.rotate(Math.atan(creature.vx) * 0.49);

  // Tail fins and side fins, mirrored left and right.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.beginPath();
    ctx.moveTo(0.15, 0.39);
    ctx.bezierCurveTo(0.35, 1.18, 0.89 + 0.17 * bob, 1, 0.64 + 0.48 * bob, 1.81);
    ctx.bezierCurveTo(0.59 + 0.17 * bob, 1.1, 0.15, 1.54, 0, 0.52);
    ctx.fillStyle = fin;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.stroke();
    for (let petal = 0; petal <= creature.index + 1; petal++) {
      ctx.save();
      ctx.translate(0.68, -0.14);
      ctx.rotate(petal * 0.51 - 0.76 + bob * 0.21);
      ctx.beginPath();
      ctx.moveTo(-0.21, -0.23);
      ctx.quadraticCurveTo(0.34, -0.45, 1.09 - petal * 0.14, -0.22);
      ctx.quadraticCurveTo(0.4, 0.24, -0.2, 0.21);
      ctx.fillStyle = fin;
      ctx.fill();
      ctx.strokeStyle = outline;
      ctx.stroke();
      fillEllipse(ctx, 0.67 - petal * 0.12, -0.18, 0.14, 0.05, body, -0.16);
      ctx.restore();
    }
    ctx.restore();
  }

  // Body and face.
  const bodyPaint = ctx.createRadialGradient(-0.3, -0.53, 0.1, 0, 0, 1.06);
  bodyPaint.addColorStop(0, "#efFFFF");
  bodyPaint.addColorStop(0.5, body);
  bodyPaint.addColorStop(1, fin);
  fillEllipse(ctx, 0, 0, 1, 0.88 - 0.05 * bob, bodyPaint);
  strokeEllipse(ctx, 0, 0, 1, 0.88 - 0.05 * bob, body);
  fillEllipse(ctx, 0.12 * creature.gazeX, 0.04, 0.8, 0.61, "#0a1433");

  for (const side of [-1, 1]) {
    const eyeX = 0.36 * side + creature.gazeX * 0.2;
    const eyeY = 0.05 + creature.gazeY * 0.13;
    fillEllipse(ctx, eyeX, eyeY, 0.117, 0.19 * eyeOpen, body);
    fillEllipse(ctx, eyeX - 0.04, eyeY - 0.07 * eyeOpen, 0.048, 0.06 * eyeOpen, "white");
    fillEllipse(ctx, eyeX, eyeY + 0.29, 0.12, 0.04, outline + "99");
  }

  // Diamond on the forehead and the halo above it.
  ctx.save();
  ctx.translate(0, -0.65);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "#fff4b7";
  ctx.fillRect(-0.12, -0.12, 0.24, 0.24);
  ctx.restore();
  strokeEllipse(ctx, 0, -1.12 - creature.wake * 0.11, 0.66, 0.115, "#ffde96", bob * 0.085);
  ctx.restore();
}

/** Draw one frame: background, light flecks, rain, objects, creatures, ripples and blooms. */
export function drawScene(ctx: Ctx, background: CanvasImageSource, world: DreamWorld, width: number, height: number) {
  ctx.drawImage(background, 0, 0, width, height);
  const seconds = world.frame / 30;
  ctx.lineWidth = 0.85;

  for (let i = 0; i < 42; i++) {
    const depth = i / 42;
    const x = 0.5 + (0.025 + 0.15 * depth) * Math.cos(i * 17 + seconds * 0.45);
    fillEllipse(
      ctx,
      width * x,
      height * (0.319 + depth * 0.23),
      1 + 13 * (0.5 + 0.48 * Math.sin(i * 10 + seconds)),
      0.72,
      "#ffcc9852",
    );
  }

  if (world.rain) {
    ctx.fillStyle = "#2633595c";
    ctx.fillRect(0, 0, width, height);
    ctx.beginPath();
    for (let i = 0; i < 72; i++) {
      const x = width * sampleMath(world.seed, i);
      const y = height * ((seconds * 0.84 + sampleMath(world.seed, i + 85)) % 1);
      ctx.moveTo(x, y);
      ctx.lineTo(x - 3, y + 12);
    }
    ctx.strokeStyle = "#aef9ff8c";
    ctx.stroke();
  }

  for (const { x, y, kind, visitors } of world.objects) {
    ctx.save();
    ctx.translate(((x + 1) * width) / 2, ((y + 1) * height) / 2);
    if (kind === "stone") {
      fillEllipse(ctx, 0, 5, 14, 5, "#041122bc");
      fillEllipse(ctx, 0, 0, 12, 7.5, "#6e7394", -0.21);
      fillEllipse(ctx, -2, -3, 7, 2, "#dfd5ef", -0.21);
    } else {
      const colour = kind === "seed" ? "#9affa1" : "#ffdf83";
      glow(ctx, 0, 0, 40, colour + "80");
      ctx.rotate(seconds * 0.6);
      if (kind === "seed") {
        // One petal per creature; a petal lights up in that creature's colour once it has visited.
        for (let petal = 0; petal < 3; ++petal) {
          ctx.rotate(TAU / 3);
          fillEllipse(ctx, 0, -7, 3.2, 6.1, visitors & (1 << petal) ? CREATURE_COLOURS[petal][0] : "#87bfa369", 0.22);
          strokeEllipse(ctx, 0, -7, 3.2, 6.1, "#daffcb", 0.22);
        }
      } else {
        for (let ring = 0; ring < 3; ++ring) strokeEllipse(ctx, 0, 0, 14, 6, colour, (ring * TAU) / 3);
      }
      fillEllipse(ctx, 0, 0, 4, 4, "#fffed5");
    }
    ctx.restore();
  }

  for (const creature of world.school) drawCreature(ctx, creature, width, height);

  for (const effect of [world.ripple, world.bloom]) {
    const isBloom = effect === world.bloom;
    const progress = (world.frame - effect.born) / (isBloom ? 98 : 32);
    if (progress > 1) continue;
    ctx.globalAlpha = 1 - progress;
    for (let ring = 0; ring < (isBloom ? 7 : 1); ring++) {
      strokeEllipse(
        ctx,
        ((effect.x + 1) * width) / 2,
        ((effect.y + 1) * height) / 2,
        9 + progress * 90,
        6 + progress * 40,
        "#fff3b4",
        (ring * TAU) / 7,
      );
    }
    ctx.globalAlpha = 1;
  }
}
