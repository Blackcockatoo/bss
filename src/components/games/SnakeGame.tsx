"use client";

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { sampleMath } from "@/lib/moss60/living/core";
import { Button } from "@/components/ui/button";

const SIZE = 13;
const CELLS = Array.from({ length: SIZE * SIZE }, (_, index) => index);
const DIRECTIONS = {
  up: { icon: ArrowUp, step: -SIZE, opposite: "down", key: "ArrowUp" },
  left: { icon: ArrowLeft, step: -1, opposite: "right", key: "ArrowLeft" },
  down: { icon: ArrowDown, step: SIZE, opposite: "up", key: "ArrowDown" },
  right: { icon: ArrowRight, step: 1, opposite: "left", key: "ArrowRight" },
} as const;
type Direction = keyof typeof DIRECTIONS;
type Mode = "trail" | "endless";
type Run = {
  body: number[];
  food: number | null;
  direction: Direction;
  collected: number;
  status: "running" | "paused" | "won" | "ended";
};
const INITIAL_BODY = [81, 80, 79];
const BEST_KEY = "metapet-snake-best";

function pickFood(body: number[], random: number) {
  const open = CELLS.filter((cell) => !body.includes(cell));
  return open[Math.floor(random * open.length)] ?? null;
}

function advance(run: Run, direction: Direction, mode: Mode, random: number): Run {
  const head = run.body[0];
  const next = head + DIRECTIONS[direction].step;
  const growing = next === run.food;
  const hitEdge =
    next < 0 || next >= CELLS.length ||
    (direction === "left" && head % SIZE === 0) ||
    (direction === "right" && head % SIZE === SIZE - 1);
  if (hitEdge || run.body.slice(0, growing ? undefined : -1).includes(next)) {
    return { ...run, status: "ended" };
  }

  const body = [next, ...run.body];
  if (!growing) body.pop();
  const collected = run.collected + Number(growing);
  const food = growing ? pickFood(body, random) : run.food;
  const won = food === null || (mode === "trail" && collected === 5);
  return { body, food, direction, collected, status: won ? "won" : "running" };
}

export function SnakeGame({ onWin, seed }: { onWin: (score: number) => void; seed?: number }) {
  const [mode, setMode] = useState<Mode>("trail");
  const [run, setRun] = useState<Run | null>(null);
  const [best, setBest] = useState(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY)) || 0;
    } catch {
      return 0;
    }
  });
  const boardRef = useRef<HTMLDivElement>(null);
  const pending = useRef<Direction | null>(null);
  const recorded = useRef(false);
  const round = useRef(0);

  const collected = run?.collected ?? 0;
  const status = run?.status;
  const delay = mode === "trail" ? 340 : Math.max(105, 245 - collected * 8);

  useEffect(() => {
    if (status !== "running") return;
    const timer = window.setInterval(() => {
      const random = seed === undefined ? Math.random() : sampleMath(seed, round.current * CELLS.length + collected);
      const turn = pending.current;
      pending.current = null;
      setRun((current) => {
        if (!current || current.status !== "running") return current;
        const direction = turn && DIRECTIONS[current.direction].opposite !== turn
          ? turn
          : current.direction;
        return advance(current, direction, mode, random);
      });
    }, delay);
    return () => window.clearInterval(timer);
  }, [collected, delay, mode, seed, status]);

  useEffect(() => {
    if ((status !== "won" && status !== "ended") || recorded.current) return;
    recorded.current = true;
    if (collected > best) {
      try {
        localStorage.setItem(BEST_KEY, String(collected));
      } catch {
        // The current round remains playable without storage.
      }
    }
    if (status === "won" || collected >= 5) onWin(collected * 10);
  }, [best, collected, onWin, status]);

  useEffect(() => {
    const pauseOnHide = () => {
      if (document.hidden) {
        pending.current = null;
        setRun((current) => current?.status === "running" ? { ...current, status: "paused" } : current);
      }
    };
    document.addEventListener("visibilitychange", pauseOnHide);
    return () => document.removeEventListener("visibilitychange", pauseOnHide);
  }, []);

  const start = () => {
    setBest(Math.max(best, collected));
    boardRef.current?.focus({ preventScroll: true });
    pending.current = null;
    recorded.current = false;
    round.current++;
    const random = seed === undefined ? Math.random() : sampleMath(seed, round.current * CELLS.length - 1);
    setRun({
      body: INITIAL_BODY,
      food: pickFood(INITIAL_BODY, random),
      direction: "right",
      collected: 0,
      status: "running",
    });
  };

  const turn = (direction: Direction) => {
    if (run?.status === "running" && !pending.current && DIRECTIONS[run.direction].opposite !== direction) {
      pending.current = direction;
    }
  };

  const togglePause = () => {
    pending.current = null;
    setRun((current) => {
      if (current?.status === "running") return { ...current, status: "paused" };
      if (current?.status === "paused") return { ...current, status: "running" };
      return current;
    });
  };

  return (
    <div
      ref={boardRef}
      tabIndex={-1}
      aria-label="Snake controls"
      className="mx-auto max-w-md space-y-3"
      onKeyDown={(event) => {
        const direction = (Object.keys(DIRECTIONS) as Direction[])
          .find((key) => DIRECTIONS[key].key === event.key);
        if (!direction || (status !== "running" && status !== "paused")) return;
        event.preventDefault();
        turn(direction);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-emerald-200">Orbs {collected}{mode === "trail" ? " / 5" : ""}</span>
        <span className="text-sm text-slate-300">Best {Math.max(best, collected)}</span>
        {(status === "running" || status === "paused") && (
          <Button variant="outline" size="sm" onClick={togglePause}>
            {status === "paused" ? <Play className="size-4" /> : <Pause className="size-4" />}
            {status === "paused" ? "Resume" : "Pause"}
          </Button>
        )}
      </div>
      <div
        aria-hidden
        className="mx-auto grid aspect-square w-full max-w-[min(100%,19rem,46dvh)] grid-cols-[repeat(13,minmax(0,1fr))] gap-px rounded-xl border border-emerald-700 bg-emerald-950/60 p-1"
      >
        {CELLS.map((cell) => {
          const body = run?.body ?? INITIAL_BODY;
          const food = run?.food === cell;
          return (
            <span key={cell} className={
              food ? "m-[12%] rounded-full bg-amber-300 shadow-[0_0_8px_#fcd34d]"
                : body[0] === cell ? "rounded-sm border border-white bg-emerald-200"
                  : body.includes(cell) ? "rounded-sm bg-emerald-500"
                    : "rounded-sm bg-slate-900"
            } />
          );
        })}
      </div>
      {run?.food != null && <p className="text-sm text-slate-300">
        Head ({run.body[0] % SIZE}, {SIZE - 1 - Math.floor(run.body[0] / SIZE)}) · Orb ({run.food % SIZE}, {SIZE - 1 - Math.floor(run.food / SIZE)})
      </p>}
      {status === "running" || status === "paused" ? (
        <div className="grid grid-cols-4 gap-2">
          {(Object.keys(DIRECTIONS) as Direction[]).map((direction) => {
            const Icon = DIRECTIONS[direction].icon;
            return (
              <Button key={direction} variant="outline" aria-label={`Turn ${direction}`}
                className="min-h-12 touch-manipulation" onClick={() => turn(direction)}>
                <Icon className="size-5" aria-hidden />
              </Button>
            );
          })}
        </div>
      ) : (
        <>
          <p role="status" className="text-sm text-slate-300">
            {status === "won" ? (mode === "trail" ? "Trail complete!" : "Board cleared!") : status === "ended" ? "Round over. Try again?" : "Use the arrows to steer towards the glowing orbs."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" aria-pressed={mode === "trail"} onClick={() => setMode("trail")}>5-orb trail</Button>
            <Button variant="outline" aria-pressed={mode === "endless"} onClick={() => setMode("endless")}>Endless</Button>
            <Button onClick={start}>{run ? "Play again" : "Start"}</Button>
          </div>
        </>
      )}
    </div>
  );
}
