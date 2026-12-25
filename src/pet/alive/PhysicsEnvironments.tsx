"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { Director } from "./director";
import {
  GATE_END, GATE_LOAD, HAND_LOAD, MAX_PHYSICS_STEPS, PHYSICS_STEP, RELAY_LOAD, WEIGHT_END,
  gateOpening, initialFrame, initialSetup, leverTorques, stepPhysics, type PhysicsFrame, type PhysicsSetup,
} from "./scenePhysics";
import styles from "./PhysicsEnvironments.module.css";

const rooms = {
  garden: { label: "Blue Moon Garden", instructions: "Drag the pivot or add weight. Press the plank to lift the gate and float the leaf to shore." },
  vimana: { label: "Vimana Cockpit", instructions: "Bank the craft to roll the cargo. Fasten the strap to hold it in place." },
  relay: { label: "Ruined Relay Station", instructions: "Load the counterweight, then release the brake to lift the receiver to the beacon." },
};

const button = "min-h-11 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-100 hover:border-cyan-300 aria-pressed:border-cyan-300 aria-pressed:bg-cyan-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-50";
const range = "h-11 w-full accent-cyan-300";
const MAX_FRAME_DELTA = .5;

function eventBetween(setup: PhysicsSetup, before: PhysicsFrame, after: PhysicsFrame, playful: boolean) {
  switch (setup.scene) {
    case "garden":
      if (before.position < 1 && after.position === 1)
        return { expression: playful ? "splash" : "discovery", result: "The leaf reached the near bank.", reply: playful ? "MetaPet splashes after it!" : "MetaPet peers down at it.", direction: 1 } as const;
      break;
    case "vimana":
      if ((before.position > 0 && after.position === 0) || (before.position < 1 && after.position === 1))
        return { expression: playful ? "surprised" : "wobbly", result: "Cargo bumped the rail.", reply: playful ? "MetaPet jumps at the rattle!" : "MetaPet braces at the bump.", direction: after.position === 1 ? 1 : -1 } as const;
      break;
    case "relay":
      if (before.position < 1 && after.position === 1)
        return { expression: playful ? "cheer" : "proud", result: "The receiver reached the beacon.", reply: playful ? "MetaPet cheers!" : "MetaPet sits up proudly.", direction: -1 } as const;
      break;
  }
}

export function PhysicsEnvironments({ director }: { director: Director }) {
  const [setup, setSetup] = useState(() => initialSetup("garden"));
  const frame = useRef(initialFrame("garden"));
  const [shown, setShown] = useState(() => initialFrame("garden"));
  const [status, setStatus] = useState("");
  const paused = useSyncExternalStore(director.subscribePolicy, director.isPaused, () => false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (paused) return;
    let request = 0;
    let last: number | undefined;
    let elapsed = 0;
    let budget = MAX_PHYSICS_STEPS;
    let stillSteps = 0;

    function tick(now: number) {
      const delta = last !== undefined ? Math.min((now - last) / 1000, MAX_FRAME_DELTA) : PHYSICS_STEP;
      last = now;
      elapsed += delta;
      const steps = Math.min(budget, reduced ? budget : Math.floor(elapsed / PHYSICS_STEP));
      elapsed -= steps * PHYSICS_STEP;
      budget -= steps;
      let next = frame.current;
      for (let i = 0; i < steps; i++) {
        const previous = next;
        next = stepPhysics(setup, previous);
        const event = eventBetween(setup, previous, next, director.personality.playfulness >= 60);
        if (event) {
          const replied = director.play(event.expression, { source: "touch", direction: event.direction, record: false });
          if (replied) director.experience("explore");
          setStatus(replied ? `${event.result} ${event.reply}` : event.result);
        }
        const motion = Math.abs(previous.angle - next.angle) + Math.abs(previous.position - next.position);
        stillSteps = motion < .000001 && Math.abs(next.velocity) + Math.abs(next.angularVelocity) < .0001 ? stillSteps + 1 : 0;
        if (stillSteps >= 12) break;
      }
      if (next.angle !== frame.current.angle || next.position !== frame.current.position) setShown(next);
      frame.current = next;
      if (budget && stillSteps < 12) request = requestAnimationFrame(tick);
    }

    function syncVisibility() {
      cancelAnimationFrame(request);
      last = undefined;
      if (!document.hidden && budget && stillSteps < 12) request = requestAnimationFrame(tick);
    }

    document.addEventListener("visibilitychange", syncVisibility);
    syncVisibility();
    return () => {
      cancelAnimationFrame(request);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [director, paused, reduced, setup]);

  function reset(scene: PhysicsSetup["scene"]) {
    const next = initialFrame(scene);
    frame.current = next;
    setShown(next);
    setSetup(initialSetup(scene));
    setStatus("");
  }

  function adjust(next: PhysicsSetup) {
    setSetup(next);
    setStatus("");
  }

  const torques = setup.scene === "garden" ? leverTorques(setup) : null;

  return (
    <section id="pet-physics-environments" className="min-w-0 rounded-xl border border-slate-700 bg-slate-950/80 p-3 text-slate-100" aria-label="Interactive environments">
      <label className="flex flex-wrap items-center justify-between gap-x-3 text-sm font-semibold">
        Environment
        <select className={button} value={setup.scene} onChange={event => reset(event.target.value as PhysicsSetup["scene"])}>
          {Object.entries(rooms).map(([id, room]) => <option key={id} value={id}>{room.label}</option>)}
        </select>
      </label>
      <p className="my-2 text-sm text-slate-300">{rooms[setup.scene].instructions}</p>
      <PhysicsBoard setup={setup} frame={shown} onPivotMove={paused || setup.scene !== "garden" ? undefined : pivot => {
        if (pivot !== setup.pivot) adjust({ ...setup, pivot });
      }} />
      <fieldset disabled={paused} aria-label="Physics controls" className="mt-2 min-w-0">
        {setup.scene === "garden" && <>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">Pivot position <strong>{setup.pivot}</strong>
              <input className={range} type="range" min="5" max="9" value={setup.pivot}
                onChange={event => adjust({ ...setup, pivot: Number(event.target.value) })} />
            </label>
            <label className="text-sm">Weight <strong>{setup.weight}</strong>
              <input className={range} type="range" min="1" max="5" value={setup.weight}
                onChange={event => adjust({ ...setup, weight: Number(event.target.value) })} />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <button className={button} type="button" aria-pressed={setup.pressed}
              onClick={() => adjust({ ...setup, pressed: !setup.pressed })}>{setup.pressed ? "Release plank" : "Press plank"}</button>
            <p className="text-xs tabular-nums text-slate-300">
              Plank {setup.weight + (setup.pressed ? HAND_LOAD : 0)} × {setup.pivot - WEIGHT_END} = {torques?.input}
              {" · Gate "}{GATE_LOAD} × {GATE_END - setup.pivot} = {torques?.load}
            </p>
          </div>
        </>}
        {setup.scene === "vimana" && <div className="flex flex-wrap items-center gap-3">
          <label className="min-w-36 flex-1 text-sm">Bank angle <strong>{setup.bank}°</strong>
            <input className={range} type="range" min="-30" max="30" step="5" value={setup.bank}
              onChange={event => adjust({ ...setup, bank: Number(event.target.value) })} />
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="size-5 accent-cyan-300" checked={setup.strapped}
              onChange={event => adjust({ ...setup, strapped: event.target.checked })} /> Strap cargo
          </label>
        </div>}
        {setup.scene === "relay" && <div className="flex flex-wrap items-center gap-3">
          <label className="min-w-36 flex-1 text-sm">Counterweight <strong>{setup.counterweight}</strong> / Receiver {RELAY_LOAD}
            <input className={range} type="range" min="1" max="5" value={setup.counterweight}
              onChange={event => adjust({ ...setup, counterweight: Number(event.target.value) })} />
          </label>
          <button className={button} type="button" aria-pressed={!setup.released}
            onClick={() => adjust({ ...setup, released: !setup.released })}>{setup.released ? "Apply brake" : "Release brake"}</button>
        </div>}
      </fieldset>
      <div className="mt-2 flex min-h-11 items-center gap-3">
        <p role="status" className="flex-1 text-sm text-cyan-100">{paused ? "Motion is paused." : status}</p>
        <button className={button} type="button" onClick={() => reset(setup.scene)}>Reset setup</button>
      </div>
    </section>
  );
}

function PhysicsBoard({ setup, frame, onPivotMove }: {
  setup: PhysicsSetup;
  frame: PhysicsFrame;
  onPivotMove?: (pivot: number) => void;
}) {
  const board = useRef<HTMLDivElement>(null);

  function movePivot(event: PointerEvent<HTMLDivElement>) {
    const bounds = board.current?.getBoundingClientRect();
    if (!bounds?.width || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const units = Math.round((event.clientX - bounds.left) / bounds.width * 20);
    onPivotMove?.(Math.max(5, Math.min(9, units)));
  }

  let props: ReactNode;
  let readout: string;
  switch (setup.scene) {
    case "garden": {
      const opening = gateOpening(setup.pivot, frame.angle);
      readout = `Gate ${Math.round(opening * 100)}% open · Leaf ${Math.round(frame.position * 100)}% to shore`;
      props = <>
        <div className={styles.pond} />
        <div className={styles.current} style={{ opacity: opening }} />
        <div className={styles.pivot} data-draggable={Boolean(onPivotMove)} style={{ left: `${setup.pivot * 5}%` }}
          onPointerDown={event => {
            if (onPivotMove && event.isPrimary && event.button === 0) event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={movePivot} />
        <div className={styles.plank} style={{
          transform: `rotate(${-frame.angle}rad)`,
          transformOrigin: `${(setup.pivot * 5 - 10) / 55 * 100}% center`,
        }}>
          <div className={styles.weight} style={{ width: `${13 + setup.weight * 3}%` }}>{setup.weight}</div>
        </div>
        <div className={styles.gate} style={{ bottom: `${19 + opening * 21}%` }} />
        <div className={styles.leaf} style={{ left: `${44 + frame.position * 46}%` }} />
      </>;
      break;
    }
    case "vimana":
      readout = `Bank ${setup.bank}° · Cargo at ${Math.round(frame.position * 100)}% of the rail`;
      props = <>
        <div className={styles.horizon} style={{ transform: `rotate(${-setup.bank}deg)` }} />
        <div className={styles.rail}>
          <div className={styles.cargo} data-strapped={setup.strapped} style={{ left: `${10 + frame.position * 80}%` }} />
        </div>
      </>;
      break;
    case "relay":
      readout = `Receiver height ${Math.round(frame.position * 100)}% · Brake ${setup.released ? "released" : "on"}`;
      props = <>
        <div className={styles.pulley} />
        <div className={styles.rope} style={{ left: "30%", height: `${43 - frame.position * 28}%` }}>
          <div className={styles.receiver} />
        </div>
        <div className={styles.rope} style={{ left: "70%", height: `${16 + frame.position * 28}%` }}>
          <div className={styles.counterweight}>{setup.counterweight}</div>
        </div>
        <div className={styles.beacon} data-lit={frame.position === 1} />
      </>;
      break;
  }
  return <>
    <div ref={board} className={styles.board} data-scene={setup.scene} aria-hidden="true">{props}</div>
    <p className="mt-1 text-xs tabular-nums text-slate-300">{readout}</p>
  </>;
}
