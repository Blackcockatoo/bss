"use client";

import { ArrowRight, CornerUpRight, FlipHorizontal2, RotateCcw, RotateCw } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { LEGACY_MATH_GAMES, orbitAngle, puckPath, runnerCourse, transformGlyph, type LegacyMathGame } from "@/lib/moss60/living/arcade";
import { modulo, sampleMath } from "@/lib/moss60/living/core";
import { rememberMath } from "@/lib/moss60/living/memory";

const button = "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-teal-500/50 bg-slate-950 px-3 py-2 font-semibold text-slate-50 hover:border-teal-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-200 disabled:opacity-50";
const frame = "w-full max-h-[43dvh] rounded-2xl border border-slate-700 bg-slate-950";
const playMap = { runner: Runner, collider: Collider, astrolabe: Astrolabe, glyph: GlyphNest };
type PlayProps = { seed: number; round: number; complete: (observation: string) => void };

export function LegacyMathArcade({ game, seed, petId }: { game: LegacyMathGame; seed: number; petId: string | null }) {
  const [courseSeed] = useState(seed);
  const [round, setRound] = useState(0);
  const [won, setWon] = useState(false);
  const Game = playMap[game];
  const meta = LEGACY_MATH_GAMES[game];
  function complete(observation: string) {
    if (won) return;
    rememberMath(petId, { skill: meta.skill, activity: meta.title, outcome: "solved", observation });
    setWon(true);
  }
  return <section className="space-y-3 p-4">
    <p>{meta.instruction}</p>
    {won ? <div className="rounded-xl border border-teal-300/40 bg-teal-950 p-4">
      <p role="status" className="mb-3 font-semibold">Course {round + 1} cleared.</p>
      <button className={button} onClick={() => { setRound(round + 1); setWon(false); }}>Next course <ArrowRight size={17} aria-hidden="true" /></button>
    </div> : <Game key={round} seed={courseSeed} round={round} complete={complete} />}
  </section>;
}

function Board({ label, children }: { label: string; children: ReactNode }) {
  return <svg viewBox="0 0 300 168" className={frame} role="img" aria-label={label}>{children}</svg>;
}

function Runner({ seed, round, complete }: PlayProps) {
  const course = runnerCourse(seed, round);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("");
  const [motion, setMotion] = useState(false);
  useEffect(() => {
    if (!motion) return;
    const timer = window.setTimeout(() => setMotion(false), 220);
    return () => window.clearTimeout(timer);
  }, [motion]);
  function advance(hop: boolean) {
    if (course[step] !== hop) {
      setStatus(hop ? "That tile is solid. Stride across it." : "There is a gap ahead. Hop across it.");
      return;
    }
    if (step + 1 === course.length) {
      complete(`Followed a ${course.length}-tile pattern with ${course.filter(Boolean).length} gaps`);
      return;
    }
    setStep(step + 1);
    setMotion(hop);
    setStatus(hop ? "Gap cleared." : "Tile crossed.");
  }
  return <>
    <Board label={`Tile ${step + 1} of ${course.length}. Next tile is ${course[step] ? "a gap" : "solid"}.`}>
      <path d="M0 95 H300" stroke="#172d47" strokeDasharray="6 6" />
      {course.slice(step, step + 7).map((gap, i) => <g key={step + i} transform={`translate(${47 + i * 35} 113)`}>
        <rect width="30" height="28" rx="4" fill={gap ? "none" : "#17645c"} stroke={gap ? "#fb7185" : "#5eead4"} strokeDasharray={gap ? "3 3" : undefined} />
      </g>)}
      <circle cx="30" cy={motion ? 76 : 102} r="9" fill="#fde68a" />
      <text x="15" y="28" fill="#a5f3fc" fontSize="13">Tile {step + 1} / {course.length}</text>
    </Board>
    <div className="flex gap-2"><button className={button} onClick={() => advance(false)}><ArrowRight size={19} aria-hidden="true" />Stride</button><button className={button} onClick={() => advance(true)}><CornerUpRight size={19} aria-hidden="true" />Hop</button></div>
    <p role="status" className="min-h-6">{status}</p>
  </>;
}

function Collider({ seed, round, complete }: PlayProps) {
  const targetAngle = 1 + Math.floor(sampleMath(seed, round) * 22);
  const target = puckPath(targetAngle).at(-1)!;
  const [angle, setAngle] = useState(0);
  const [shot, setShot] = useState<number>();
  const [status, setStatus] = useState("");
  const path = puckPath(angle);
  const lastShot = shot === undefined ? [] : puckPath(shot);
  function launch() {
    setShot(angle);
    const end = path.at(-1)!;
    const distance = Math.hypot(target.x - end.x, target.y - end.y);
    if (distance <= 12) {
      complete(`Bounced the puck into the target at a launch angle of ${angle * 15} degrees`);
      return;
    }
    setStatus(`The puck stopped ${Math.round(distance)} units from the target. Try a new angle.`);
  }
  return <>
    <Board label={`Launch ${angle * 15} degrees. Goal at ${Math.round(target.x)}, ${Math.round(target.y)}.`}>
      <rect x="14" y="14" width="272" height="139" rx="9" fill="#122742" stroke="#577795" />
      <circle cx={target.x} cy={target.y} r="12" fill="#194b2c" stroke="#86efac" strokeWidth="2" />
      <path d={`M67 93 L${path[7].x} ${path[7].y}`} stroke="#c4b5fd" strokeWidth="3" strokeDasharray="3 3" />
      {lastShot.length > 0 && <polyline points={lastShot.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#5eead4" strokeWidth="1.8" />}
      <circle cx="67" cy="93" r="7" fill="#fde68a" />
    </Board>
    <div className="flex flex-wrap items-center gap-2">
      <button className={button} aria-label="Turn launcher left" onClick={() => setAngle(modulo(angle - 1, 24))}><RotateCcw size={18} /></button>
      <span>Angle {angle * 15}°</span>
      <button className={button} aria-label="Turn launcher right" onClick={() => setAngle(modulo(angle + 1, 24))}><RotateCw size={18} /></button>
      <button className={button} onClick={launch}>Launch puck</button>
    </div>
    <p role="status" className="min-h-6">{status}</p>
  </>;
}

function Astrolabe({ seed, round, complete }: PlayProps) {
  const target = [1 + Math.floor(sampleMath(seed, round * 2) * 11), 1 + Math.floor(sampleMath(seed, round * 2 + 1) * 11)];
  const [outer, setOuter] = useState(0);
  const [inner, setInner] = useState(0);
  const [status, setStatus] = useState("");
  const angles = [inner, outer];
  return <>
    <Board label={`Inner pointer ${inner * 30} degrees, goal ${target[0] * 30}. Outer pointer ${outer * 30} degrees, goal ${target[1] * 30}.`}>
      <g transform="translate(150 84)">
        {[35, 67].map((radius, i) => {
          const point = orbitAngle(angles[i], radius);
          const goal = orbitAngle(target[i], radius);
          return <g key={radius}>
            <circle r={radius} fill="none" stroke="#54647f" />
            <circle cx={goal.x} cy={goal.y} r="7" fill="#192c39" stroke="#6ee7b7" />
            <line x1="0" y1="0" x2={point.x} y2={point.y} stroke={i === 0 ? "#fbbf24" : "#c4b5fd"} strokeWidth="3" />
            <circle cx={point.x} cy={point.y} r="5" fill={i === 0 ? "#fbbf24" : "#c4b5fd"} />
          </g>;
        })}
      </g>
    </Board>
    <div className="flex flex-wrap gap-2">
      <button className={button} onClick={() => setInner((inner + 1) % 12)}>Turn inner 30°</button>
      <button className={button} onClick={() => setOuter((outer + 1) % 12)}>Turn outer 30°</button>
      <button className={button} onClick={() => {
        if (inner === target[0] && outer === target[1]) complete(`Aligned orbital pointers at ${inner * 30} and ${outer * 30} degrees`);
        else setStatus("Line up both pointers with their green sockets.");
      }}>Align orbits</button>
    </div>
    <p role="status" className="min-h-6">{status}</p>
  </>;
}

function GlyphNest({ seed, round, complete }: PlayProps) {
  const turnTarget = Math.floor(sampleMath(seed, round * 2) * 4);
  const flipTarget = turnTarget === 0 || sampleMath(seed, round * 2 + 1) >= .5;
  const [turn, setTurn] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [status, setStatus] = useState("");
  const current = transformGlyph(turn, flipped);
  const target = transformGlyph(turnTarget, flipTarget);
  return <>
    <Board label={`Your glyph tiles: ${current.map(([x,y]) => `${x + 1}, ${y + 1}`).join("; ")}. Nest tiles: ${target.map(([x,y]) => `${x + 1}, ${y + 1}`).join("; ")}.`}>
      {[current, target].map((glyph, i) => <g key={i} transform={`translate(${24 + i * 147} 28)`}>
        {Array.from({ length: 36 }, (_, n) => {
          const x = n % 6, y = Math.floor(n / 6);
          return <rect key={n} x={x * 17} y={y * 17} width="15" height="15" rx="3"
            fill={glyph.some(([u,v]) => x === u && y === v) ? i ? "#a78bfa" : "#5eead4" : "#172b40"} />;
        })}
        <text x="51" y="121" textAnchor="middle" fill="#dbeafe" fontSize="13">{i ? "Nest" : "Your glyph"}</text>
      </g>)}
    </Board>
    <div className="flex flex-wrap gap-2">
      <button className={button} onClick={() => setTurn((turn + 1) % 4)}><RotateCw size={18} />Turn 90°</button>
      <button className={button} onClick={() => { setFlipped(!flipped); setTurn(modulo(-turn, 4)); }}><FlipHorizontal2 size={18} />Flip glyph</button>
      <button className={button} onClick={() => {
        if (current.every(([x,y],i) => x === target[i][0] && y === target[i][1])) complete(`Matched the nest with rotation ${turn * 90} degrees and reflection ${flipped ? "used" : "unused"}`);
        else setStatus("Some tiles are still out of place. Try another rotation or flip.");
      }}>Check nest</button>
    </div>
    <p role="status" className="min-h-6">{status}</p>
  </>;
}
