"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { loadGuardianState } from "@/auralia/persistence";
import { recordAchievementEvent } from "@/lib/achievements/events";
import { advanceOrb, beginOrb, field, habitats, physicsStep, type Habitat, type Launch, type Orb } from "@/lib/petPhysics/playground";
import type { SceneCue } from "@/pet/alive/sceneCue";
import { LivingCompanion } from "./living-genome/LivingScene";
import { Button } from "./ui/button";

const initialLaunch = { height: 1, angle: 30, speed: 6 };
const formats = new Intl.NumberFormat("en-AU", { maximumFractionDigits: 2 });
const metres = (value: number) => formats.format(Math.max(0, value));
const pct = (fraction: number) => `${fraction * 100}%`;
type Point = Pick<Orb, "x" | "y">;
type Trial = { habitat: Habitat; launch: Launch; orb: Orb };

export function PetPhysicsPlayground() {
  const [open, setOpen] = useState(false);
  return (
    <details id="physics-playground" className="scroll-mt-24 rounded-xl border border-cyan-300/30 bg-slate-950/80"
      onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="min-h-12 cursor-pointer px-4 py-3 font-semibold text-cyan-100">
        Physics playground
      </summary>
      {open && <Playground />}
    </details>
  );
}

function Playground() {
  const [habitat, setHabitat] = useState<Habitat>(habitats[0]);
  const [launch, setLaunch] = useState<Launch>(initialLaunch);
  const [orb, setOrb] = useState<Orb | null>(null);
  const [trail, setTrail] = useState<Point[]>([]);
  const [trials, setTrials] = useState<Trial[]>([]);
  const [cue, setCue] = useState<SceneCue | null>(null);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const surface = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const run = useRef<{ orb: Orb; launch: Launch; trail: Point[] } | null>(null);
  const pointer = useRef<{ id: number; changed: boolean } | null>(null);
  const reduced = useReducedMotion();
  const moving = orb !== null && !orb.settled;

  const finish = useCallback((completed: Orb, settings: Launch) => {
    setTrials(previous => [...previous.slice(-2), { habitat, launch: settings, orb: completed }]);
    // One finished shot that reached the pad is one goal (counters only).
    if (completed.hitTarget || completed.stoppedOnTarget) recordAchievementEvent({ type: "playground.goal" });
    setCue(completed.stoppedOnTarget
      ? { expression: "high-five", description: "Your pet cheers. The orb rolled onto the gold pad and stopped there!" }
      : completed.hitTarget
      ? { expression: "high-five", description: "Your pet cheers. You landed on the gold pad!" }
      : { expression: "curious", description: "Your pet looks at where the orb landed. Try the same launch in another habitat." });
  }, [habitat]);

  // Honour MetaPet's own Reduce Motion switch as well as the device setting; it is read at launch so a change applies at once.
  function send(settings: Launch, instant = reduced || loadGuardianState()?.accessibility?.reduceMotion === true) {
    cancelAnimationFrame(frame.current);
    setPaused(false);
    const first = beginOrb(settings);
    if (instant) {
      let result = first;
      const points = [first];
      for (let step = 0; !result.settled; step++) {
        result = advanceOrb(result, habitat);
        if (step % 16 === 0) points.push(result);
      }
      run.current = null;
      setTrail(points);
      setOrb(result);
      finish(result, settings);
      return;
    }
    run.current = { orb: first, launch: settings, trail: [first] };
    setTrail([first]);
    setOrb(first);
    setCue({ expression: "curious", description: "Your pet follows the orb.", direction: 1 });
  }

  useEffect(() => {
    if (!moving || paused) return;
    const active = run.current;
    if (!active) return;
    let last: number | undefined;
    let remaining = 0;
    function tick(now: number) {
      if (!active) return;
      const previous = active.orb;
      remaining += Math.min(Math.max(0, now - (last ?? now)) / 1000, .05);
      last = now;
      while (remaining >= physicsStep && !active.orb.settled) {
        active.orb = advanceOrb(active.orb, habitat);
        remaining -= physicsStep;
      }
      const next = active.orb;
      if (next !== previous) {
        const points = active.trail;
        if (Math.hypot(next.x - points.at(-1)!.x, next.y - points.at(-1)!.y) >= .21) {
          active.trail = [...points.slice(-45), next];
          setTrail(active.trail);
        }
        if (!previous.hitTarget && next.hitTarget) {
          setCue({ expression: "cheer", description: "Your pet springs up. The orb hit the gold pad!" });
        } else if (previous.bounces === 0 && next.bounces > 0) {
          setCue({ expression: "surprised", description: `Your pet spots the first bounce at ${metres(next.landing ?? next.x)} metres.` });
        }
        setOrb(next);
      }
      if (next.settled) {
        run.current = null;
        finish(next, active.launch);
      } else frame.current = requestAnimationFrame(tick);
    }
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [finish, habitat, moving, paused]);

  function choose(next: Habitat) {
    cancelAnimationFrame(frame.current);
    run.current = null;
    setPaused(false);
    setOrb(null);
    setTrail([]);
    setHabitat(next);
    setCue({ expression: "curious", description: `Your pet looks around the ${next.name}.` });
  }

  function aim(event: PointerEvent<HTMLButtonElement>): Launch {
    const bounds = surface.current?.getBoundingClientRect();
    if (!bounds) return launch;
    const x = (event.clientX - bounds.left) / bounds.width * field.width - field.launchX;
    const y = (bounds.bottom - event.clientY) / bounds.height * field.height - launch.height - field.radius;
    return {
      ...launch,
      angle: Math.min(65, Math.max(-35, 5 * Math.round(Math.atan2(y, Math.max(.01, x)) * 36 / Math.PI))),
      speed: Math.min(9, Math.max(1, Math.round(Math.hypot(Math.max(0, x), y) * 4))),
    };
  }

  const point = orb ?? beginOrb(launch);
  const recent = trials.at(-1);
  const comparison = recent && trials.slice(0, -1).reverse().find(trial =>
    trial.habitat.id !== recent.habitat.id && trial.launch.height === recent.launch.height &&
    trial.launch.speed === recent.launch.speed && (recent.launch.speed === 0 || trial.launch.angle === recent.launch.angle) &&
    trial.orb.landingTime !== null
  );
  return (
    <div className="space-y-4 px-3 pb-4 sm:px-5">
      <div role="group" aria-label="Habitat" className="flex flex-wrap gap-2">
        {habitats.map(option => (
          <Button type="button" key={option.id} variant="outline" aria-pressed={option.id === habitat.id}
            className="min-h-11 whitespace-normal aria-pressed:border-cyan-200 aria-pressed:bg-blue-950"
            onClick={() => choose(option)}>
            {option.name}
          </Button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,13rem)] sm:items-stretch">
      <div className="relative overflow-hidden rounded-xl border border-cyan-300/30 bg-blue-950">
        <div ref={surface} aria-label="Orb playground" className="relative aspect-[16/9] overflow-hidden isolate bg-cover bg-center"
          style={{ backgroundImage: `${habitat.id === "spring" ? "linear-gradient(#4a044e44,#1e1b4baa)" : "linear-gradient(#02061733,#020617bb)"}, url(/metapet-scenes/${habitat.image}.webp)` }}>
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-cyan-200" />
          <div aria-hidden="true" className="absolute bottom-0 h-2 w-[10.5%] -translate-x-1/2 rounded-t bg-amber-300 shadow-[0_0_12px_#fbbf24]"
            style={{ left: pct(habitat.target / field.width) }} />
          {trail.map(({ x, y }, index) => (
            <span key={index} aria-hidden="true" className="pointer-events-none absolute size-1.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-cyan-300/65"
              style={{ left: pct(x / field.width), bottom: pct(y / field.height) }} />
          ))}
          {(!moving || dragging) && <span aria-hidden="true" className="pointer-events-none absolute h-0.5 origin-left bg-cyan-200/80"
            style={{ left: pct(field.launchX / field.width), bottom: pct((launch.height + field.radius) / field.height), width: `${launch.speed * 2}%`, transform: `rotate(${-launch.angle}deg)` }} />}
          {orb && <span aria-hidden="true" data-orb={moving ? "moving" : "resting"}
            className={`pointer-events-none absolute size-4 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white bg-cyan-300 shadow-[0_0_14px_#67e8f9] ${moving ? "" : "opacity-70"}`}
            style={{ left: pct(point.x / field.width), bottom: pct(point.y / field.height) }} />}
          {/* The launch handle comes back as soon as a shot settles, so players can keep dragging. */}
          {!moving && <button type="button" aria-label="Launch orb" className="absolute grid size-11 -translate-x-1/2 translate-y-1/2 touch-none place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-100"
              style={{ left: pct(field.launchX / field.width), bottom: pct((launch.height + field.radius) / field.height) }}
              onClick={event => { if (event.detail === 0) send(launch); }}
              onPointerDown={event => {
                if (pointer.current !== null || event.button !== 0) return;
                pointer.current = { id: event.pointerId, changed: false };
                event.currentTarget.setPointerCapture(event.pointerId);
                setDragging(true);
              }}
              onPointerMove={event => {
                if (pointer.current?.id !== event.pointerId) return;
                pointer.current.changed = true;
                setLaunch(aim(event));
              }}
              onPointerUp={event => {
                if (pointer.current?.id !== event.pointerId) return;
                const settings = pointer.current.changed ? aim(event) : launch;
                pointer.current = null;
                setDragging(false);
                setLaunch(settings);
                send(settings);
              }}
              onLostPointerCapture={() => { pointer.current = null; setDragging(false); }}>
              <span aria-hidden="true" className="size-4 rounded-full border-2 border-white bg-cyan-300 shadow-[0_0_14px_#67e8f9]" />
            </button>}
        </div>
      </div>
      {/* The companion watches from beside the field so it never hides the pad or the orb's path. */}
      <div aria-hidden="true" className="metapet-checkin pointer-events-none relative h-48 overflow-hidden rounded-xl border border-cyan-300/30 sm:h-auto sm:min-h-48">
        <div className="absolute inset-0 [&>figure]:h-full [&>figure]:w-full"><LivingCompanion cue={cue} movement="idle" /></div>
      </div>
      </div>
      <p className="text-sm text-slate-200">Drag from the orb to aim, then release. Aim for the gold pad at {habitat.target} m, or try the same drop on two surfaces.</p>
      <dl className="grid grid-cols-2 gap-3 text-sm text-slate-200 sm:grid-cols-4">
        <div><dt>Gravity</dt><dd className="font-semibold text-cyan-100">{habitat.gravity} m/s²</dd></div>
        <div><dt>Bounce speed kept</dt><dd className="font-semibold text-cyan-100">{Math.round(habitat.bounce * 100)}%</dd></div>
        <div><dt>First landing</dt><dd className="font-semibold text-cyan-100">{orb?.landing == null ? "—" : `${metres(orb.landing)} m`}</dd></div>
        <div><dt>First bounce height</dt><dd className="font-semibold text-cyan-100">{!orb?.bounces ? "—" : `${metres(orb.firstBounceHeight)} m`}</dd></div>
      </dl>
      <fieldset disabled={moving} className="grid gap-3 sm:grid-cols-3">
        {([
          ["height", "Height", "m", .5, 3, .5],
          ["angle", "Angle", "°", -35, 65, 5],
          ["speed", "Speed", "m/s", 1, 9, 1],
        ] as const).map(([key, label, unit, min, max, step]) => (
          <label key={key} className="grid gap-1 text-sm text-slate-100">
            {label} <span aria-hidden="true" className="text-cyan-100">{launch[key]} {unit}</span>
            <input type="range" min={min} max={max} step={step} value={launch[key]} aria-label={label}
              aria-valuetext={`${launch[key]} ${unit}`} className="min-h-8 w-full accent-cyan-300"
              onChange={event => {
                setOrb(null);
                setTrail([]);
                setLaunch(previous => ({ ...previous, [key]: Number(event.target.value) }));
              }} />
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11" disabled={moving} onClick={() => send(launch)}>Launch</Button>
        <Button className="min-h-11" variant="outline" disabled={moving} onClick={() => send({ ...launch, speed: 0 })}>Drop straight down</Button>
        <Button className="min-h-11" variant="outline" disabled={moving || !recent}
          onClick={() => { if (recent) send(recent.launch); }}>Repeat last trial</Button>
        {moving && <Button className="min-h-11" variant="outline" onClick={() => setPaused(!paused)}>{paused ? "Resume" : "Pause"}</Button>}
      </div>
      <p role="status" className="min-h-5 text-sm text-cyan-100">{cue?.description}</p>
      {comparison?.orb.landingTime != null && recent?.orb.landingTime != null && <p className="rounded-lg border border-cyan-300/30 bg-cyan-950/40 p-3 text-sm text-cyan-100">
        Same launch, different habitat. In {comparison.habitat.name}, the orb landed after {metres(comparison.orb.landingTime)} s and bounced {metres(comparison.orb.firstBounceHeight)} m.
        In {recent.habitat.name}, it landed after {metres(recent.orb.landingTime)} s and bounced {metres(recent.orb.firstBounceHeight)} m.
      </p>}
      <details className="text-sm text-slate-200">
        <summary className="min-h-11 cursor-pointer py-2 text-cyan-100">Why do the results change?</summary>
        <p>Gravity changes how quickly the orb falls. The surface changes how much speed the orb keeps on impact.
          A drop from 1 m onto a surface that keeps 80% of the impact speed bounces back about 0.64 m, because 0.8 × 0.8 = 0.64.</p>
      </details>
      {trials.length > 0 && <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-100">
          <caption className="pb-2 text-left font-semibold text-cyan-100">Recent trials</caption>
          <thead><tr className="border-b border-cyan-300/30">
            <th scope="col" className="p-2">Habitat</th><th scope="col" className="p-2">Start</th>
            <th scope="col" className="p-2">Landed at</th><th scope="col" className="p-2">Bounce</th>
          </tr></thead>
          <tbody>{trials.map((trial, index) => (
            <tr className="border-b border-cyan-300/15" key={index}>
              <td className="p-2">{trial.habitat.name}</td>
              <td className="p-2">{trial.launch.height} m{trial.launch.speed === 0 ? " drop" : ` · ${trial.launch.speed} m/s · ${trial.launch.angle}°`}</td>
              <td className="p-2">{trial.orb.landing === null ? "—" : `${metres(trial.orb.landing)} m`}</td>
              <td className="p-2">{trial.orb.bounces === 0 ? "—" : `${metres(trial.orb.firstBounceHeight)} m`}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>}
    </div>
  );
}
