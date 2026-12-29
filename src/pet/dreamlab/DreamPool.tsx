"use client";

import { ChevronRight, CloudRain, Mountain, Pause, Play, RotateCcw, Sprout, StepForward, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAlivePaused, useAliveReducedMotion } from "@/pet/alive/AliveContext";
import { drawBackground, drawScene } from "./draw";
import {
  GROUP_COUNT,
  TICKS_PER_SECOND,
  createGroupWorld,
  groupPersonality,
  placeItem,
  resetWorld,
  tickWorld,
  type PlaceKind,
} from "./simulation";
import styles from "./DreamLab.module.css";

const ITEMS = [
  ["seed", "Seed", Sprout],
  ["light", "Light", Sun],
  ["stone", "Stone", Mountain],
] as const;

const START_STATUS = "All three can open a seed together.";
const TRAIT_LABELS = [
  ["curiosity", "Curiosity"],
  ["energy", "Energy"],
  ["playfulness", "Playfulness"],
  ["affection", "Affection"],
  ["loyalty", "Loyalty"],
  ["independence", "Independence"],
  ["discipline", "Discipline"],
  ["social", "Social"],
] as const;

const clampGroup = (group: number) => Math.min(GROUP_COUNT, Math.max(1, Math.round(group) || 1));

export default function DreamPool() {
  const petPaused = useAlivePaused();
  const reduced = useAliveReducedMotion();
  const [group, setGroup] = useState(19);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<ReturnType<typeof createGroupWorld> | null>(null);
  if (!worldRef.current) worldRef.current = createGroupWorld(group);
  const world = worldRef.current;
  const [item, setItem] = useState<PlaceKind>("seed");
  const [userPaused, setUserPaused] = useState(false);
  const [rain, setRain] = useState(false);
  const [status, setStatus] = useState(START_STATUS);
  const redrawRef = useRef<() => void>(() => {});
  // Still means no animation loop: reduced motion, the pool's own Pause, or the pet paused.
  const still = petPaused || reduced || userPaused;

  // A new group starts a fresh pool with that group's seed.
  useEffect(() => {
    resetWorld(world, group);
    setRain(false);
    setStatus(START_STATUS);
    redrawRef.current();
  }, [group, world]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: false });
    const background = document.createElement("canvas");
    const backgroundContext = background.getContext("2d", { alpha: false });
    if (!context || !backgroundContext) return;
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let owed = 0;
    let visible = true;
    let blooms = world.blooms;

    const redraw = () => {
      if (width && height) drawScene(context, background, world, width, height);
      if (world.blooms > blooms) setStatus("The three visitors opened a seed into light.");
      blooms = world.blooms;
    };
    redrawRef.current = redraw;

    const resize = () => {
      const ratio = Math.min(1.75, window.devicePixelRatio || 1);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      background.width = canvas.width = Math.round(width * ratio);
      background.height = canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      backgroundContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawBackground(backgroundContext, width, height, world.seed);
      redraw();
    };

    const loop = (now: number) => {
      if (!last) last = now;
      owed += Math.min(100, now - last);
      last = now;
      if (owed >= 1000 / TICKS_PER_SECOND) {
        while (owed >= 1000 / TICKS_PER_SECOND) {
          tickWorld(world);
          owed -= 1000 / TICKS_PER_SECOND;
        }
        redraw();
      }
      frame = requestAnimationFrame(loop);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (!still && !document.hidden && visible) frame = requestAnimationFrame(loop);
    };

    const intersection = typeof IntersectionObserver === "function"
      ? new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          sync();
        })
      : null;
    const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
    intersection?.observe(canvas);
    resizeObserver?.observe(canvas);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", sync);
    resize();
    sync();
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      intersection?.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", sync);
      redrawRef.current = () => {};
    };
  }, [world, still, group]);

  function place(kind: PlaceKind, x: number, y: number) {
    placeItem(world, kind, x, y);
    setRain(world.rain);
    setStatus(
      kind === "rain"
        ? world.rain ? "Rain reaches the pool." : "The sky clears."
        : kind === "seed"
          ? "Each visitor lights one petal."
          : kind === "light"
            ? "A moving light catches their eye."
            : "A smooth stone parts the current.",
    );
    redrawRef.current();
  }

  function step() {
    for (let i = 0; i < TICKS_PER_SECOND; i++) tickWorld(world);
    redrawRef.current();
  }

  function reset() {
    resetWorld(world, group);
    setStatus(START_STATUS);
    setRain(false);
    redrawRef.current();
  }

  const traits = groupPersonality(group);
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className={styles.pool} data-dream-pool-panel="" data-still={still}>
      <p className={styles.intro}>
        Leave the water still or drop in a seed. When all three creatures find it, watch the light.
      </p>
      <div className={styles.controls} role="group" aria-label="Choose what to place">
        {ITEMS.map(([kind, label, Icon]) => (
          <button
            key={kind}
            type="button"
            className={styles.button}
            aria-pressed={item === kind}
            onClick={() => setItem(kind)}
          >
            <Icon aria-hidden="true" size={16} />
            {label}
          </button>
        ))}
        <button
          type="button"
          className={styles.button}
          aria-pressed={rain}
          disabled={petPaused}
          onClick={() => place("rain", 0, 0)}
        >
          <CloudRain aria-hidden="true" size={16} />
          Rain
        </button>
      </div>
      <button
        type="button"
        className={styles.water}
        disabled={petPaused}
        aria-label={`Place ${item} in pool. Enter places it in the centre.`}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          // A keyboard click has detail 0, so Enter or Space places the item in the centre.
          const x = event.detail ? (2 * (event.clientX - box.left)) / box.width - 1 : 0;
          const y = event.detail ? (2 * (event.clientY - box.top)) / box.height - 1 : 0;
          place(item, x, y);
        }}
      >
        <canvas aria-hidden="true" ref={canvasRef} data-dream-pool="" />
      </button>
      <div className={styles.foot}>
        <span className={styles.prompt}>Tap to place a {item}.</span>
        <div className={styles.controls}>
          {still && !petPaused && (
            <button type="button" className={styles.button} onClick={step}>
              <StepForward size={15} aria-hidden="true" />
              Step 1s
            </button>
          )}
          {!reduced && (
            <button
              type="button"
              className={styles.button}
              disabled={petPaused}
              aria-pressed={userPaused}
              onClick={() => setUserPaused(!userPaused)}
            >
              {userPaused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
              {userPaused ? "Resume" : "Pause"}
            </button>
          )}
          <button type="button" className={styles.button} onClick={reset}>
            <RotateCcw size={15} aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>
      <p className={styles.note} role="status" data-dream-status="">
        {petPaused ? "The pool is paused with your pet." : status}
      </p>
      {reduced && <p className={styles.note}>Reduced motion is on. Use Step 1s to move the water forward.</p>}

      <div className={styles.groups}>
        <label className={styles.groupLabel}>
          Group
          <select
            className={styles.select}
            value={group}
            onChange={(event) => setGroup(clampGroup(Number(event.target.value)))}
          >
            {Array.from({ length: GROUP_COUNT }, (_, i) => (
              <option key={i + 1} value={i + 1}>{pad(i + 1)}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={styles.button}
          onClick={() => setGroup((group % GROUP_COUNT) + 1)}
        >
          Meet another group
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
      <p className={styles.note}>
        Each group starts with different traits. Reset replays the same starting conditions.
        These are simulated creatures, and nothing is saved.
      </p>

      <details className={styles.how} data-dream-how="">
        <summary className={styles.summary}>How it works</summary>
        <ul className={styles.list}>
          <li>A group number always makes the same three creatures, with the same starting traits.</li>
          <li>
            Each turn, a creature picks what it wants most: explore, play, copy a rhythm, share or rest.
            It chooses from its traits and what it just did, and it tries not to do the same thing over and over.
          </li>
          <li>A seed opens into light when all three creatures find it.</li>
          <li>Nothing is saved or sent anywhere. Closing this panel clears the pool.</li>
          <li>These are simulated creatures, not your pet&apos;s mind. Your pet, its habits and its body stay as they are.</li>
        </ul>
        <p className={styles.note}>Starting traits for group {pad(group)}, from 0 to 100:</p>
        <dl className={styles.traits} data-dream-traits="">
          {TRAIT_LABELS.map(([key, label]) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd>{traits[key]}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.note}>Made by Blue Snake Studios for MetaPet.</p>
      </details>
    </div>
  );
}
