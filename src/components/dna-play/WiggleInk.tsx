"use client";

import { useRef, useState, type PointerEvent } from "react";
import { LivingCompanion } from "@/components/living-genome/LivingScene";
import { MOSS_LEARNING_COLORS } from "@/lib/moss60/strandSequences";
import type { SceneCue } from "@/pet/alive/sceneCue";
import { patternDigit, type PlaySound } from "./play-sound";
import styles from "./play.module.css";

type Point = readonly [number, number];
type Stroke = { digit: number; points: Point[] };

const WIDTH = 440;
const HEIGHT = 230;
const MAX_STROKES = 32;
const STAMPS = [
  { name: "Eyes", paths: [[[200, 90]], [[240, 90]]] },
  { name: "Leg", paths: [[[218, 120], [201, 151], [171, 169], [156, 167]]] },
  { name: "Wing", paths: [[[210, 118], [165, 79], [128, 62], [150, 109], [178, 136], [210, 118]]] },
] as const;
const MOVES = [
  { key: "scuttle", name: "Scuttle", expression: "ready" },
  { key: "bounce", name: "Moon bounce", expression: "cheer" },
  { key: "spin", name: "Tornado", expression: "shimmer" },
] as const;
const NOISES = [
  { name: "Honk", voice: "square" },
  { name: "Boing", voice: "triangle" },
  { name: "Chirp", voice: "sine" },
] as const;
const MIRRORS = [{ name: "Off", copies: 1 }, { name: "Two", copies: 2 }, { name: "Four", copies: 4 }];

export function WiggleInk({ play, active }: { play: PlaySound; active: boolean }) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [draft, setDraft] = useState<Stroke | null>(null);
  const [copies, setCopies] = useState(1);
  const [pen, setPen] = useState(0);
  const [noise, setNoise] = useState(0);
  const [move, setMove] = useState(0);
  const [show, setShow] = useState(0);
  const [cue, setCue] = useState<SceneCue | null>(null);
  const pointer = useRef<number | null>(null);
  const drawing = useRef<Stroke | null>(null);

  function getPoint(event: PointerEvent<SVGSVGElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return [
      Math.max(0, Math.min(WIDTH, (event.clientX - rect.left) * WIDTH / rect.width)),
      Math.max(0, Math.min(HEIGHT, (event.clientY - rect.top) * HEIGHT / rect.height)),
    ];
  }

  function start(event: PointerEvent<SVGSVGElement>) {
    if (pointer.current !== null || event.button !== 0 || strokes.length >= MAX_STROKES) return;
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    const stroke = { digit: patternDigit(strokes.length, pen), points: [getPoint(event)] };
    drawing.current = stroke;
    setDraft(stroke);
    setShow(0);
  }

  function draw(event: PointerEvent<SVGSVGElement>) {
    const stroke = drawing.current;
    if (pointer.current !== event.pointerId || !stroke || stroke.points.length >= 240) return;
    const point = getPoint(event);
    const previous = stroke.points[stroke.points.length - 1];
    if (Math.hypot(point[0] - previous[0], point[1] - previous[1]) < 1.5) return;
    const updated = { ...stroke, points: [...stroke.points, point] };
    drawing.current = updated;
    setDraft(updated);
  }

  function finish(event: PointerEvent<SVGSVGElement>) {
    if (pointer.current !== event.pointerId) return;
    const stroke = drawing.current;
    pointer.current = null;
    drawing.current = null;
    setDraft(null);
    if (stroke) setStrokes(previous => [...previous.slice(0, MAX_STROKES - 1), stroke]);
  }

  function stamp(paths: readonly (readonly Point[])[]) {
    setShow(0);
    setStrokes(previous => [...previous, ...paths.map((points, index) => ({
      points: points.map(([x, y]): Point => [x + ((previous.length + index) % 5 - 2) * 11, y]),
      digit: patternDigit(previous.length + index, pen),
    }))].slice(0, MAX_STROKES));
  }

  function release() {
    setShow(previous => previous + 1);
    setCue({ expression: MOVES[move].expression, description: "Your pet joins the show!", intensity: 0.8 });
    const digit = strokes[0].digit;
    void play([digit, patternDigit(digit + 1, noise), digit], NOISES[noise].voice, 0.32);
  }

  const visibleStrokes = draft ? [...strokes, draft] : strokes;
  const transforms = ["", "translate(440 0) scale(-1 1)", "translate(0 230) scale(1 -1)", "translate(440 230) scale(-1 -1)"];

  return (
    <section className={styles.toy} aria-label="Wiggle Ink">
      <h2>Wiggle Ink</h2>
      <p>Draw a creature, add extra legs or wings, then let it loose.</p>
      <div className={styles.inkStage}>
        <svg aria-label="Drawing pad" className={styles.ink} viewBox="0 0 440 230" preserveAspectRatio="none"
          onPointerDown={start} onPointerMove={draw} onPointerUp={finish}
          onPointerCancel={finish} onLostPointerCapture={finish}>
          {copies > 1 && <path className={styles.crease} d={copies === 4 ? "M 220 0 V 230 M 0 115 H 440" : "M 220 0 V 230"} />}
          <g key={show} className={show ? styles.wiggle : undefined} data-move={MOVES[move].key} pointerEvents="none">
            {show > 0 && [130, 190, 250, 310].map((x, index) => (
              <circle className={styles.inkSpark} key={x} cx={x} cy={160 + (index % 2) * 20}
                r={4 + index} fill={MOSS_LEARNING_COLORS[patternDigit(index + show, pen)]} />
            ))}
            {transforms.slice(0, copies).map(transform => (
              <g key={transform} transform={transform}>
                {visibleStrokes.map(({ points, digit }, index) => (
                  points.length === 1
                    ? <circle key={index} cx={points[0][0]} cy={points[0][1]} r="4.5" fill={MOSS_LEARNING_COLORS[digit]} />
                    : <polyline key={index} points={points.map(point => point.join(",")).join(" ")}
                        fill="none" stroke={MOSS_LEARNING_COLORS[digit]} strokeWidth="7"
                        strokeLinecap="round" strokeLinejoin="round" />
                ))}
              </g>
            ))}
          </g>
        </svg>
        <div className={styles.pet}>{active && <LivingCompanion cue={cue} />}</div>
      </div>
      <div className={styles.controls}>
        <fieldset><legend>Stamps</legend><div>
          {STAMPS.map(({ name, paths }) => (
            <button key={name} type="button" disabled={strokes.length + paths.length > MAX_STROKES}
              onClick={() => stamp(paths)}>+ {name}</button>
          ))}
        </div></fieldset>
        <fieldset><legend>Mirror</legend><div>
          {MIRRORS.map(({ name, copies: count }) => (
            <button type="button" key={count} aria-pressed={copies === count} onClick={() => setCopies(count)}>{name}</button>
          ))}
        </div></fieldset>
        <fieldset><legend>Ink</legend><div>
          {["Fire", "Water", "Earth"].map((name, index) => (
            <button type="button" key={name} aria-pressed={pen === index} onClick={() => setPen(index)}>{name}</button>
          ))}
        </div></fieldset>
        <fieldset><legend>How does it move?</legend><div>
          {MOVES.map(({ key, name }, index) => (
            <button type="button" key={key} aria-pressed={move === index} onClick={() => {
              setMove(index);
              setShow(0);
            }}>{name}</button>
          ))}
        </div></fieldset>
        <fieldset><legend>Make a noise</legend><div>
          {NOISES.map(({ name, voice }, index) => (
            <button type="button" key={name} aria-pressed={noise === index} onClick={() => {
              setNoise(index);
              void play([patternDigit(index + 3, index)], voice);
            }}>{name}</button>
          ))}
        </div></fieldset>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={!strokes.length} onClick={release}>Let it loose!</button>
        <button type="button" onClick={() => {
          setShow(0);
          setCopies(4);
          setNoise(0);
          setMove(2);
          if (strokes.length <= MAX_STROKES - 3) stamp([...STAMPS[0].paths, ...STAMPS[2].paths]);
        }}>🌀 Go weird</button>
        <button type="button" disabled={!strokes.length} onClick={() => { setShow(0); setStrokes(previous => previous.slice(0, -1)); }}>Undo ink</button>
        <button type="button" disabled={!strokes.length} onClick={() => { setShow(0); setStrokes([]); }}>Clear drawing</button>
      </div>
      <p role="status" className={styles.status}>{show ? "It’s doing the " + MOVES[move].name.toLowerCase() + "!" : ""}</p>
    </section>
  );
}
