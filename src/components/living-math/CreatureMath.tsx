"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { bodyContour, branches, polar, stepCells, TAU, wave, type MathSignature } from "@/lib/moss60/living/core";
import { resolveLivingPose } from "@/lib/moss60/living/creature";
import { readMathMemory } from "@/lib/moss60/living/memory";
import { useStore } from "@/lib/store";
import type { PetForm } from "@/lib/petForms";

const formInk = { auralia: "#f6d58e", evolved: "#b6a0ff", geometry: "#6ae9df" };

export function CreatureMath({ signature, form, petId, inert, reduced, resting, children }: {
  signature: MathSignature;
  form: PetForm;
  petId: string;
  inert: boolean;
  reduced: boolean;
  resting: boolean;
  children: ReactNode;
}) {
  const evolution = useStore(state => state.evolution.state);
  const energy = useStore(state => state.vitals.energy);
  const mood = useStore(state => state.vitals.mood);
  const action = useStore(state => state.lastAction);
  const actionAt = useStore(state => state.lastActionAt);
  const [recent, setRecent] = useState<{ actionAt: number; play: boolean; awake: boolean }>();
  const [evolving, setEvolving] = useState(false);
  const [tapTimes, setTapTimes] = useState<number[]>([]);
  const [remembered] = useState(() => {
    const last = readMathMemory(petId).findLast(event => event.activity === "Geometry Garden" && event.outcome === "built");
    return last ? Number(last.observation.match(/\d+/)?.[0] ?? 0) : 0;
  });

  useEffect(() => {
    if (action !== "play" && action !== "sleep") return;
    const elapsed = Date.now() - actionAt;
    const lifetime = action === "play" ? 4000 : 18_000;
    if (elapsed >= lifetime || elapsed < 0) return;
    const update = () => setRecent({ actionAt, play: action === "play", awake: action === "sleep" && Date.now() - actionAt >= 14_000 });
    const begin = window.setTimeout(update, 0);
    const wake = action === "sleep" && elapsed < 14_000 ? window.setTimeout(update, 14_000 - elapsed) : undefined;
    const finish = window.setTimeout(() => setRecent(undefined), lifetime - elapsed);
    return () => { window.clearTimeout(begin); window.clearTimeout(wake); window.clearTimeout(finish); };
  }, [action, actionAt]);

  useEffect(() => {
    let timer: number | undefined;
    const unsubscribe = useStore.subscribe((state, previous) => {
      if (state.evolution.state === previous.evolution.state) return;
      window.clearTimeout(timer);
      setEvolving(true);
      timer = window.setTimeout(() => setEvolving(false), 5500);
    });
    return () => { unsubscribe(); window.clearTimeout(timer); };
  }, []);
  useEffect(() => {
    if (!tapTimes.length) return;
    const timer = window.setTimeout(() => setTapTimes([]), 2200);
    return () => window.clearTimeout(timer);
  }, [tapTimes]);

  const pose = resolveLivingPose({
    energy, mood, cocoon: resting,
    evolving, recentlyAwake: recent?.actionAt === actionAt && recent.awake,
    recentPlay: recent?.actionAt === actionAt && recent.play, burst: tapTimes.length,
  });
  const expansion = { curious: 1.045, playful: 1.04, content: 1, resting: .96, overstimulated: .79, cocoon: .65, awakening: .92, evolving: 1.08 }[pose];
  const contour = useMemo(() => bodyContour(signature).map(({ x, y }) => `${160 + 104 * x},${160 + 104 * y}`).join(" "), [signature]);
  const limbs = useMemo(() => branches(signature.depth, .32 + signature.intersections[3] / 35, .63), [signature]);
  const marks = useMemo(() => {
    let cells = Array.from({ length: 60 }, (_, i) => signature.intersections[i] % 2);
    for (let i = 0; i < 1 + ["GENETICS", "NEURO", "QUANTUM", "SPECIATION"].indexOf(evolution); i++) {
      cells = stepCells(cells, 30 + signature.intersections[0]);
    }
    return cells;
  }, [signature, evolution]);
  const amount = { curious: 1, playful: 1.5, content: .8, resting: .25, overstimulated: .1, cocoon: 0, awakening: .6, evolving: 1.1 }[pose];
  const frames = useMemo(() => Array.from({ length: 25 }, (_, i) => {
    const phase = TAU * i / 24;
    const swing = wave(signature.harmonics, phase);
    const breath = wave(signature.harmonics, phase + Math.PI / 2);
    return { transform: `translate(${5 * amount * swing}px, ${5 * amount * breath}px) scale(${1 + .035 * amount * breath})` };
  }), [signature, amount]);

  return <div className="relative" data-living-pose={pose}
    onPointerDownCapture={event => {
      if (inert || !(event.target instanceof Element) || !event.target.closest("[data-alive-touch]") ||
        event.target.closest("button, a, input, select, [data-alive-interactive]")) return;
      const now = performance.now();
      setTapTimes(times => [...times.filter(time => now - time < 2200).slice(-4), now]);
    }}>
    {!inert && pose !== "cocoon" && <svg aria-hidden="true" viewBox="0 0 320 320" fill="none" stroke={formInk[form]}
      className="pointer-events-none absolute left-1/2 top-2 z-[1] h-auto w-[min(90%,440px)] -translate-x-1/2"
      style={{ opacity: pose === "overstimulated" ? .2 : .62 }}>
      <g transform={`translate(160 160) scale(${expansion}) translate(-160 -160)`}>
      <g ref={element => {
        if (!element || reduced || typeof element.animate !== "function") return;
        const animation = element.animate(frames, { duration: signature.periodMs, iterations: Infinity });
        return () => animation.cancel();
      }} style={{ transformOrigin: "160px 160px" }}>
        <polygon points={contour} strokeOpacity=".46" strokeWidth={form === "geometry" ? 2 : 1.25} />
        {Array.from({ length: signature.symmetry }, (_, i) => (
          <g key={i} transform={`rotate(${360 * i / signature.symmetry} 160 160) translate(160 57) scale(15)`}>
            {limbs.map(({ from, to, level }, j) => <line key={j} x1={from.x} y1={from.y} x2={to.x} y2={to.y} strokeWidth={.09 / (level + 1)} />)}
          </g>
        ))}
        {marks.map((marked, i) => {
          const point = polar(TAU * i / marks.length, 118);
          return marked ? <circle key={i} cx={160 + point.x} cy={160 + point.y} r="1.55" fill={formInk[form]} /> : null;
        })}
        {remembered > 0 && Array.from({ length: Math.min(remembered, 12) }, (_, i) => {
          const point = polar(TAU * i / remembered, 20);
          return <circle key={i} cx={160 + point.x} cy={160 + point.y} r="20" opacity=".45" />;
        })}
      </g></g>
    </svg>}
    {children}
  </div>;
}
