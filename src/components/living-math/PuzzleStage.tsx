"use client";

import { useState } from "react";
import { Check, Mountain, Plane, Sprout, TreeDeciduous } from "lucide-react";
import { gravityPath, modulo, sampleMath, TAU, wave, type MathSignature, type Point } from "@/lib/moss60/living/core";
import type { PuzzleWorld } from "@/lib/moss60/living/worlds";
import styles from "./worldLab.module.css";

type PuzzleProps = {
  id: PuzzleWorld;
  seed: number;
  round: number;
  level: number;
  signature: MathSignature;
  button: string;
  success: number;
  result: (correct: boolean, observation: string, feedback: string) => void;
};

const plot = (path: Point[]) => path.map(({ x, y }) => `${x},${y}`).join(" ");
const stages = { flight: Flight, rescue: Rescue, "gravity-garden": GravityGarden, sequence: Sequence, mirror: Mirror };

export function PuzzleStage(props: PuzzleProps) {
  const Game = stages[props.id];
  return <Game key={props.round} {...props} />;
}

function Flight({ signature, round, level, button, success, result }: PuzzleProps) {
  const [column, setColumn] = useState(0);
  const [lane, setLane] = useState(2);
  const count = 6 + level * 2;
  const phase = sampleMath(signature.seed, round) * TAU;
  const gates = [2];
  for (let i = 1; i <= count; i++) {
    const previous = gates[i - 1];
    const desired = 2 + Math.round((Math.sin(phase + i * .58) + wave(signature.harmonics, i * .25 + phase)) * 1.3);
    gates.push(Math.max(0, previous - 1, Math.min(4, previous + 1, desired)));
  }
  const x = (i: number) => 30 + i * 340 / count;
  const y = (row: number) => 45 + row * 32;
  function glide(change: number) {
    const next = Math.max(0, Math.min(4, lane + change));
    if (Math.abs(next - gates[column + 1]) > 1) {
      result(false, `Reached gate ${column + 1} of ${count}`, "You grazed the wave. Try that gate again.");
      return;
    }
    if (column + 1 === count) {
      result(true, `Cleared ${count} gates at phase ${phase.toFixed(2)}`, "Course cleared! Fly the next wave.");
      return;
    }
    setColumn(column + 1);
    setLane(next);
  }
  return <>
    <div className={styles.canvas}>
      <svg viewBox="0 0 400 234" role="img" aria-label={`Glider in lane ${lane + 1}. Next gate is centred on lane ${gates[column + 1] + 1}.`} className="h-full w-full">
        <polyline points={plot(gates.map((row, i) => ({ x: x(i), y: y(row) })))} fill="none" stroke="#a78bfa" strokeWidth="2" />
        {gates.slice(1).map((row, i) => <rect key={i} x={x(i + 1) - 5} y={y(row) - 42} width="10" height="84" rx="5" fill={i < column ? "#94a3b8" : "#5eead4"} fillOpacity=".5" />)}
        <path d="M-12 -9 L15 0 L-12 9 L-6 0 Z" transform={`translate(${x(column)} ${y(lane)})`} fill="#fbbf24" stroke="#fef3c7" />
      </svg>
      <div className={styles.caption}><Plane size={15} aria-hidden="true" /> Gate {column + 1}/{count}<span>Courses {success}</span></div>
    </div>
    <div className={styles.controls}>
      {[-1, 0, 1].map((change, i) => <button key={change} className={button} onClick={() => glide(change)}>{["Climb", "Glide", "Dive"][i]}</button>)}
    </div>
  </>;
}

function Rescue({ seed, round, level, button, success, result }: PuzzleProps) {
  const depth = level + 2;
  const leaves = 2 ** depth;
  const target = Math.floor(sampleMath(seed, round) * leaves);
  const [layer, setLayer] = useState(0);
  const [branch, setBranch] = useState(0);
  const x = (row: number, index: number) => 20 + (index + .5) * 360 / (2 ** row);
  const y = (row: number) => 25 + row * 170 / depth;
  function choose(right: number) {
    const next = branch * 2 + right;
    if (next !== Math.floor(target / 2 ** (depth - layer - 1))) {
      result(false, `Explored branch ${next + 1} at depth ${layer + 1}`, "That branch grows away from the glow. Try the other side.");
      return;
    }
    if (layer + 1 === depth) {
      result(true, `Rescued seed ${target + 1} on a ${depth}-layer tree`, "Glow seed rescued! Follow the next tree.");
      return;
    }
    setLayer(layer + 1);
    setBranch(next);
  }
  return <>
    <div className={styles.canvas}>
      <svg viewBox="0 0 400 234" role="img" aria-label={`The glow seed is at leaf ${target + 1} of ${leaves}. You are at branch ${branch + 1} on layer ${layer}.`} className="h-full w-full">
        {Array.from({ length: depth }, (_, row) => Array.from({ length: 2 ** (row + 1) }, (_, i) =>
          <line key={`${row}-${i}`} x1={x(row, Math.floor(i / 2))} y1={y(row)} x2={x(row + 1, i)} y2={y(row + 1)} stroke={Math.floor(target / 2 ** (depth - row - 1)) === i && row < layer ? "#5eead4" : "#617d91"} strokeWidth="2" />))}
        <circle cx={x(layer, branch)} cy={y(layer)} r="7" fill="#5eead4" />
        <circle cx={x(depth, target)} cy={y(depth)} r="7" fill="#fbbf24" />
      </svg>
      <div className={styles.caption}><TreeDeciduous size={15} aria-hidden="true" /> Layer {layer}/{depth}<span>Rescued {success}</span></div>
    </div>
    <div className={styles.controls}>
      <button className={button} onClick={() => choose(0)}>Left branch</button><button className={button} onClick={() => choose(1)}>Right branch</button>
    </div>
  </>;
}

function GravityGarden({ seed, round, level, button, success, result }: PuzzleProps) {
  const slots = 5 + level * 2;
  const solution = Math.floor(sampleMath(seed, round) * slots);
  const [slot, setSlot] = useState(Math.floor(slots / 2));
  const [flight, setFlight] = useState<Point[]>([]);
  const moon = (index: number) => ({ x: .07, y: -.55 + 1.1 * index / (slots - 1) });
  const trajectory = (index: number) => gravityPath({ x: -.79, y: .12 }, { x: .72, y: -.07 }, moon(index), .12, 78);
  const destination = trajectory(solution).at(-1)!;
  const map = (point: Point) => ({ x: 170 + 145 * point.x, y: 110 + 105 * point.y });
  const target = map(destination);
  const anchor = map(moon(slot));
  function plant() {
    const path = trajectory(slot);
    const end = path.at(-1)!;
    setFlight(path);
    const distance = Math.hypot(end.x - destination.x, end.y - destination.y);
    const corrected = distance < .043;
    result(corrected, `Launched from moon slot ${slot + 1} toward planter ${solution + 1}`,
      corrected ? "Planted! The next planter is ready." : "The seed missed. Move the moon and try again.");
  }
  return <>
    <div className={styles.canvas}>
      <svg viewBox="0 0 400 234" role="img" aria-label={`Moon position ${slot + 1} of ${slots}`} className="h-full w-full">
        {Array.from({ length: slots }, (_, i) => <circle key={i} cx={map(moon(i)).x} cy={map(moon(i)).y} r="3" fill="#64748b" />)}
        <circle cx={anchor.x} cy={anchor.y} r="9" fill="#a78bfa" />
        <circle cx={target.x} cy={target.y} r="9" stroke="#86efac" fill="#14532d" />
        <circle cx={map({ x: -.79, y: .12 }).x} cy={map({ x: -.79, y: .12 }).y} r="5" fill="#fbbf24" />
        {!!flight.length && <polyline points={plot(flight.map(map))} fill="none" stroke="#fbbf24" strokeWidth="2.5" />}
      </svg>
      <div className={styles.caption}><Sprout size={15} aria-hidden="true" /> Moon position {slot + 1}/{slots}<span>Planted {success}</span></div>
    </div>
    <div className={styles.controls}>
      <button className={button} disabled={slot === 0} onClick={() => setSlot(slot - 1)}>Raise moon</button>
      <button className={button} disabled={slot + 1 === slots} onClick={() => setSlot(slot + 1)}>Lower moon</button>
      <button className={button} onClick={plant}>Release seed</button>
    </div>
  </>;
}

function Sequence({ seed, round, level, button, success, result }: PuzzleProps) {
  const start = 1 + Math.floor(sampleMath(seed, round * 2) * 6);
  const step = 2 + Math.floor(sampleMath(seed, round * 2 + 1) * (3 + level));
  const geometric = level >= 1 && round % 2 === 0;
  const terms = Array.from({ length: 5 }, (_, i) => geometric ? start * step ** i : start + step * i);
  const expected = terms[4];
  const options = [expected, expected + step, expected - 1];
  const offset = Math.floor(sampleMath(seed, 100 + round) * 3);
  return <>
    <div className={`${styles.canvas} grid place-content-center px-2`}>
      <div className="flex flex-wrap justify-center gap-1.5" aria-label="Sequence">
        {terms.slice(0, -1).map(term => <span key={term} className="grid h-12 min-w-10 place-items-center rounded border border-teal-200/40 bg-teal-950 px-1 font-bold tabular-nums">{term}</span>)}
        <span className="grid h-12 w-10 place-items-center rounded border border-dashed border-amber-300 bg-amber-950 text-amber-100">?</span>
      </div>
      <div className={styles.caption}><Mountain size={15} aria-hidden="true" /> Chamber {success + 1}</div>
    </div>
    <div className={styles.controls}>
      {options.map((_, i) => {
        const choice = options[modulo(i + offset, 3)];
        return <button key={choice} className={button} onClick={() => result(choice === expected,
          `Placed ${choice} after ${terms.slice(0, -1).join(", ")}`, choice === expected ? "The door opened! The next chamber is ready." : "Compare how each tile changes to the next.")}>{choice}</button>;
      })}
    </div>
  </>;
}

function Mirror({ seed, round, level, button, success, result }: PuzzleProps) {
  const columns = 2 + level;
  const cells = 4 * columns;
  const pattern = Array.from({ length: cells }, (_, i) => i).filter(i => i === 0 || sampleMath(seed, i + round * cells) < .32);
  const [lit, setLit] = useState<number[]>([]);
  const mirrored = pattern.map(i => i + columns - 1 - 2 * (i % columns));
  return <>
    <div className={`${styles.canvas} grid place-content-center`}>
      <div className="flex">
        {[false, true].map(editable => <div key={String(editable)} className={`grid gap-1 p-1 ${editable ? "border-l-2 border-dashed border-teal-300" : ""}`}
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {Array.from({ length: cells }, (_, i) => editable ?
            <button key={i} type="button" aria-label={`Mirror tile, row ${1 + Math.floor(i / columns)}, column ${1 + i % columns}`} aria-pressed={lit.includes(i)}
              onClick={() => setLit(lit.includes(i) ? lit.filter(tile => tile !== i) : [...lit, i])}
              className={`size-8 rounded border border-slate-400 focus-visible:outline focus-visible:outline-white sm:size-11 ${lit.includes(i) ? "bg-amber-300" : "bg-slate-900"}`} /> :
            <span key={i} role="img" aria-label={`Pattern tile, row ${1 + Math.floor(i / columns)}, column ${1 + i % columns}, ${pattern.includes(i) ? "lit" : "unlit"}`}
              className={`size-8 rounded border border-slate-600 sm:size-11 ${pattern.includes(i) ? "bg-teal-300" : "bg-slate-900"}`} />)}
        </div>)}
      </div>
      <div className={styles.caption}>Reflect across the dashed line<span>Mirrors {success}</span></div>
    </div>
    <div className={styles.controls}><button className={button} onClick={() => {
      const matched = lit.length === mirrored.length && mirrored.every(tile => lit.includes(tile));
      result(matched, `Reflected ${lit.length} tiles on a four-by-${columns} grid, pattern ${pattern.join("-")}`,
        matched ? "Mirror restored! A new pattern is ready." : "Look for the opposite tile at the same distance from the line.");
    }}><Check size={17} className="mr-1 inline" aria-hidden="true" />Check mirror</button></div>
  </>;
}
