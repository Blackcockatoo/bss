"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, CloudRain, MoonStar, Mountain, Pause, Play, RotateCcw, Sprout, StepForward, Sun } from "lucide-react";
import type { PersonalityTraits } from "@/genome/types";
import { sampleMath, TAU } from "@/lib/moss60/living/core";
import { createDream, place, tickDream, type Dream, type ElementKind, type Swimmer } from "./dreamWorld";
import styles from "./DreamLab.module.css";

type Brush = CanvasRenderingContext2D;
function oval(c: Brush, x: number, y: number, rx: number, ry: number, colour: string | CanvasGradient, rotation = 0) {
  c.fillStyle = colour;
  c.beginPath(); c.ellipse(x, y, rx, ry, rotation, 0, TAU); c.fill();
}
function halo(c: Brush, x: number, y: number, radius: number, colour: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, colour); g.addColorStop(1, colour.slice(0, 7) + "00");
  c.fillStyle = g; c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
function ring(c: Brush, x: number, y: number, rx: number, ry: number, colour: string, rotation = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rotation, 0, TAU); c.strokeStyle = colour; c.stroke();
}

// Render the sky, copper moon, distant islands and shoals just once per resize.
function shore(c: Brush, w: number, h: number, seed: number) {
  const y = h * .31, r = Math.min(w, h) * .084;
  const sky = c.createLinearGradient(0, 0, 0, h);
  for (const [v, colour] of [[0, "#0d1039"], [.19, "#555196"], [.28, "#e8959b"], [.31, "#ffca8c"],
    [.32, "#477ca3"], [.5, "#143861"], [.76, "#092541"], [1, "#04152c"]] as const) sky.addColorStop(v, colour);
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  halo(c, w * .5, y * .72, r * 4, "#ffb365aa");
  for (let n = 0; n < 95; n++) {
    oval(c, w * sampleMath(seed, n), y * sampleMath(seed, 120 + n), .55, .85, "#fff7d2ad");
  }
  for (let n = 1; n <= 4; n++) ring(c, w / 2, y * .59, r * (1.32 + .46 * n), r * (1.32 + .46 * n), "#ffd69743");
  oval(c, w / 2, y * .59, r, r, "#fff3c2");
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.moveTo(0, y);
    for (let j = 0; j <= 96; j++) {
      const x = j / 96, height = (Math.cos(x * TAU + i * .45) * .27 + .49) * (1 - .23 * i);
      c.lineTo(x * w, y * (1 - height * (.74 + .18 * Math.cos(18 * x + i) + .2 * sampleMath(seed, j + i * 81))));
    }
    c.lineTo(w, y); c.fillStyle = ["#7e5785", "#423e71", "#182e52"][i]; c.fill();
  }
  for (let j = 0; j < 120; j++) {
    const d = sampleMath(seed, j + 326);
    oval(c, w * sampleMath(seed, j + 562), y + (h - y) * d, 1 + d * 14, .6, "#9be6ff2b");
  }
  for (const side of [0, 1]) {
    c.save(); c.translate(w * side, h); if (side) c.scale(-1, 1);
    for (let i = 0; i < 30; i++) {
      const n = i + side * 70, x = w * sampleMath(seed, n) * .45;
      const length = (.06 + .44 * Math.max(0, .58 - x / w)) * h * (.35 + sampleMath(seed, n + 68));
      const tint = ["#114463", "#116170", "#041126", "#082139"][i % 4];
      c.beginPath(); c.moveTo(x, 0);
      c.bezierCurveTo(x + length * .12, -length * .45, x - 12, -length * .4, x + 16, -length);
      c.bezierCurveTo(x + 5, -length * .48, x + 21, -length * .48, x + 9, 0);
      c.fillStyle = tint; c.fill();
      if (i % 4 === 1) {
        halo(c, x + 16, -length, 12, "#61ffc059"); oval(c, x + 16, -length, 1.75, 3.5, "#89ffd2", .45);
      }
    }
    c.restore();
  }
}

const palettes = [
  ["#77ffde", "#157980", "#7dd7ff"], ["#ffc18d", "#ae405b", "#ff999b"], ["#d7baff", "#6640bb", "#ba9bff"],
];
function creature(c: Brush, a: Swimmer, w: number, h: number) {
  const x = (a.x + 1) * w / 2, y = (a.y + 1) * h / 2;
  const [glow, dark, fin] = palettes[a.index];
  const radius = Math.min(w * .065, h * .08) * (a.index ? .81 : 1);
  const lift = Math.sin(a.phase);
  const blink = a.choice.intent === "settle" ? .14 : Math.max(.14, Math.min(1, 8 * (1 + Math.cos(a.phase))));
  c.save(); c.translate(x, y); c.scale(radius, radius); c.lineWidth = .038;
  oval(c, 0, 1.25, 1.15, .19, "#0410246e");
  halo(c, 0, 0, 2.35 + a.wake, glow + "50");
  if (a.wake > .03) {
    c.globalAlpha = a.wake;
    ring(c, 0, 0, 2.7 - a.wake, 1.75 - a.wake, glow);
    c.globalAlpha = 1;
  }
  c.translate(0, lift * .068 - a.wake * .15);
  c.rotate(Math.atan(a.vx) * .49);
  // Paired undulating axial ribbons and articulated leaf fins.
  for (const s of [-1, 1]) {
    c.save(); c.scale(s, 1);
    c.beginPath(); c.moveTo(.15, .39);
    c.bezierCurveTo(.35, 1.18, .89 + .17 * lift, 1, .64 + .48 * lift, 1.81);
    c.bezierCurveTo(.59 + .17 * lift, 1.1, .15, 1.54, 0, .52);
    c.fillStyle = dark; c.fill(); c.strokeStyle = fin; c.stroke();
    for (let j = 0; j <= a.index + 1; j++) {
      c.save(); c.translate(.68, -.14); c.rotate(j * .51 - .76 + lift * .21);
      c.beginPath(); c.moveTo(-.21, -.23); c.quadraticCurveTo(.34, -.45, 1.09 - j * .14, -.22);
      c.quadraticCurveTo(.4, .24, -.2, .21); c.fillStyle = dark; c.fill(); c.strokeStyle = fin; c.stroke();
      oval(c, .67 - j * .12, -.18, .14, .05, glow, -.16); c.restore();
    }
    c.restore();
  }
  const body = c.createRadialGradient(-.3, -.53, .1, 0, 0, 1.06);
  body.addColorStop(0, "#efFFFF"); body.addColorStop(.5, glow); body.addColorStop(1, dark);
  oval(c, 0, 0, 1, .88 - .05 * lift, body);
  ring(c, 0, 0, 1, .88 - .05 * lift, glow);
  oval(c, .12 * a.gazeX, .04, .8, .61, "#0a1433");
  for (const s of [-1, 1]) {
    const u = .36 * s + a.gazeX * .2, v = .05 + a.gazeY * .13;
    oval(c, u, v, .117, .19 * blink, glow);
    oval(c, u - .04, v - .07 * blink, .048, .06 * blink, "white");
    oval(c, u, v + .29, .12, .04, fin + "99");
  }
  c.save(); c.translate(0, -.65); c.rotate(Math.PI / 4);
  c.fillStyle = "#fff4b7"; c.fillRect(-.12, -.12, .24, .24); c.restore();
  ring(c, 0, -1.12 - a.wake * .11, .66, .115, "#ffde96", lift * .085);
  c.restore();
}

function paint(c: Brush, backing: HTMLCanvasElement, world: Dream, w: number, h: number) {
  c.drawImage(backing, 0, 0, w, h);
  const t = world.frame / 30;
  c.lineWidth = .85;
  for (let j = 0; j < 42; j++) {
    const depth = j / 42;
    const dx = .5 + (.025 + .15 * depth) * Math.cos(j * 17 + t * .45);
    oval(c, w * dx, h * (.319 + depth * .23), 1 + 13 * (.5 + .48 * Math.sin(j * 10 + t)), .72, "#ffcc9852");
  }
  if (world.rain) {
    c.fillStyle = "#2633595c"; c.fillRect(0, 0, w, h);
    c.beginPath();
    for (let n = 0; n < 72; n++) {
      const dx = w * sampleMath(world.seed, n), dy = h * ((t * .84 + sampleMath(world.seed, n + 85)) % 1);
      c.moveTo(dx, dy); c.lineTo(dx - 3, dy + 12);
    }
    c.strokeStyle = "#aef9ff8c"; c.stroke();
  }
  for (const { x, y, kind, visitors } of world.objects) {
    c.save(); c.translate((x + 1) * w / 2, (y + 1) * h / 2);
    if (kind === "stone") {
      oval(c, 0, 5, 14, 5, "#041122bc"); oval(c, 0, 0, 12, 7.5, "#6e7394", -.21);
      oval(c, -2, -3, 7, 2, "#dfd5ef", -.21);
    } else {
      const tone = kind === "seed" ? "#9affa1" : "#ffdf83";
      halo(c, 0, 0, 40, tone + "80"); c.rotate(t * .6);
      if (kind === "seed") {
        for (let i = 0; i < 3; ++i) {
          c.rotate(TAU / 3);
          oval(c, 0, -7, 3.2, 6.1, visitors & (1 << i) ? palettes[i][0] : "#87bfa369", .22);
          ring(c, 0, -7, 3.2, 6.1, "#daffcb", .22);
        }
      } else {
        for (let i = 0; i < 3; ++i) ring(c, 0, 0, 14, 6, tone, i * TAU / 3);
      }
      oval(c, 0, 0, 4, 4, "#fffed5");
    }
    c.restore();
  }
  for (const a of world.school) creature(c, a, w, h);
  for (const p of [world.ripple, world.bloom]) {
    const age = (world.frame - p.born) / (p === world.bloom ? 98 : 32);
    if (age > 1) continue;
    c.globalAlpha = 1 - age;
    for (let n = 0; n < (p === world.bloom ? 7 : 1); n++) {
      ring(c, (p.x + 1) * w / 2, (p.y + 1) * h / 2, 9 + age * 90, 6 + age * 40, "#fff3b4", n * TAU / 7);
    }
    c.globalAlpha = 1;
  }
}

type Props = {
  seed: number; personality: PersonalityTraits; paused: boolean; reduced: boolean;
  onSignal: (event: ElementKind, x: number, y: number) => void;
};
type Tool = Exclude<ElementKind, "rain">;
const toys = [["seed", "Seed", Sprout], ["light", "Light", Sun], ["stone", "Stone", Mountain]] as const;

function Pool({ seed, personality, paused, reduced, onSignal }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [world] = useState(() => createDream(seed, personality));
  const [tool, setTool] = useState<Tool>("seed");
  const [halted, setHalted] = useState(false);
  const [raining, setRaining] = useState(false);
  const [status, setStatus] = useState("All three can open a seed together.");
  const draw = useRef(() => {});
  const still = paused || reduced || halted;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d", { alpha: false });
    const background = document.createElement("canvas");
    const sky = background.getContext("2d", { alpha: false });
    if (!ctx || !sky) return;
    let w = 0, h = 0, request = 0, last = 0, accumulated = 0, inView = true;
    let blooms = world.blooms;
    draw.current = () => {
      if (w && h) paint(ctx, background, world, w, h);
      if (blooms !== world.blooms) {
        blooms = world.blooms;
        setStatus("The three visitors opened a seed into light.");
      }
    };
    function resize() {
      if (!el || !sky || !ctx) return;
      const scale = Math.min(1.75, window.devicePixelRatio || 1);
      w = el.clientWidth; h = el.clientHeight;
      if (!w || !h) return;
      background.width = el.width = Math.round(w * scale);
      background.height = el.height = Math.round(h * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      sky.setTransform(scale, 0, 0, scale, 0, 0);
      shore(sky, w, h, world.seed);
      draw.current();
    }
    function animate(now: number) {
      if (!last) last = now;
      accumulated += Math.min(100, now - last);
      last = now;
      if (accumulated >= 1000 / 30) {
        while (accumulated >= 1000 / 30) {
          tickDream(world);
          accumulated -= 1000 / 30;
        }
        draw.current();
      }
      request = requestAnimationFrame(animate);
    }
    function schedule() {
      cancelAnimationFrame(request);
      last = 0;
      if (!still && !document.hidden && inView) request = requestAnimationFrame(animate);
    }
    const visibility = typeof IntersectionObserver === "function" ? new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting; schedule();
    }) : null;
    const size = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
    visibility?.observe(el); size?.observe(el);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", schedule);
    resize(); schedule();
    return () => {
      cancelAnimationFrame(request); size?.disconnect(); visibility?.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", schedule);
      draw.current = () => {};
    };
  }, [world, still]);

  function offer(kind: ElementKind, x: number, y: number) {
    place(world, kind, x, y);
    setRaining(world.rain);
    setStatus(kind === "rain" ? (world.rain ? "Rain reaches the pool." : "The sky clears.")
      : kind === "seed" ? "Each visitor lights one petal."
      : kind === "light" ? "A moving light catches their eye." : "A smooth stone parts the current.");
    onSignal(kind, x, y);
    draw.current();
  }
  return <div className={styles.pool}>
    <div className={styles.controls} role="group" aria-label="Choose what to place">
      {toys.map(([id, label, Icon]) => <button key={id} type="button" aria-pressed={tool === id}
        onClick={() => setTool(id)}><Icon aria-hidden size={16} />{label}</button>)}
      <button type="button" aria-pressed={raining} onClick={() => offer("rain", 0, 0)} disabled={paused}>
        <CloudRain aria-hidden size={16} />Rain</button>
    </div>
    <button type="button" className={styles.water} disabled={paused}
      aria-label={`Place ${tool} in pool. Enter places it in the centre.`}
      onClick={event => {
        const box = event.currentTarget.getBoundingClientRect();
        const x = event.detail ? 2 * (event.clientX - box.left) / box.width - 1 : 0;
        const y = event.detail ? 2 * (event.clientY - box.top) / box.height - 1 : 0;
        offer(tool, x, y);
      }}>
      <canvas aria-hidden ref={canvas} data-dream-pool />
    </button>
    <div className={styles.foot}>
      <span className={styles.prompt}>Tap to place a {tool}.</span>
      <div className={styles.controls}>
        {still && !paused && <button type="button" onClick={() => {
          for (let i = 0; i < 30; ++i) tickDream(world);
          draw.current();
        }}><StepForward size={15} aria-hidden />Step 1s</button>}
        {!reduced && <button type="button" disabled={paused} onClick={() => setHalted(!halted)}>
          {halted ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
          {halted ? "Resume" : "Pause"}
        </button>}
        <button type="button" onClick={() => {
          Object.assign(world, createDream(seed, personality));
          setStatus("All three can open a seed together.");
          setRaining(false); draw.current();
        }}><RotateCcw size={15} aria-hidden />Reset</button>
      </div>
    </div>
    <p className={styles.note} role="status">{paused ? "The pool is paused with your pet." : status}</p>
  </div>;
}

export function DreamLab(props: Props) {
  const [open, setOpen] = useState(false);
  return <details className={styles.lab} data-dream-lab onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><MoonStar size={19} aria-hidden />Dream laboratory<ChevronDown size={17} aria-hidden /></summary>
    {open && <Pool key={props.seed} {...props} />}
  </details>;
}
