"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { Runtime, Observation } from "./runtime";
import { createBrain, intents } from "./brain";
import { fixture } from "../alive/twins";

const empty: readonly Observation[] = [];
const server = () => empty;
function Traces({ rows }: { rows: readonly Pick<Observation, "affect">[] }) {
  const last = rows.at(-1);
  if (!last) return null;
  return <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
    {(Object.keys(last.affect) as (keyof typeof last.affect)[]).map(name =>
      <div className="grid grid-cols-[6rem_1fr_3rem] items-center gap-2" key={name}>
        <span>{name}</span>
        <svg viewBox="0 0 120 24" preserveAspectRatio="none" className="h-6 w-full" aria-hidden>
          <path d="M0 12H120" stroke="#334155"/>
          <polyline stroke="#5eead4" strokeWidth="1.6" fill="none"
            points={rows.map((v, i) => (i * 119 / Math.max(rows.length - 1, 1)) + "," + (23 - v.affect[name] * 22)).join(" ")}/>
        </svg>
        <span>{last.affect[name].toFixed(2)}</span>
      </div>)}
  </div>;
}

function Dashboard({ runtime }: { runtime: Runtime }) {
  const history = useSyncExternalStore(runtime.observe, runtime.read, server);
  const [seed, setSeed] = useState(19);
  const [cursor, setCursor] = useState(24);
  const experiment = useMemo(() => {
    const { signature, personality } = fixture(seed);
    const b = createBrain(signature.seed, personality, signature);
    return Array.from({length: 100}, () => b.step({ energy: 80, mood: 75, dt: 3, signal: "still", ambient: true }));
  }, [seed]);
  const last = history.at(-1);
  const plan = experiment[cursor - 1];
  return <div className="space-y-3 pb-4 font-mono text-xs tabular-nums">
    <p>Active decisions · last 48 · {runtime.disposition.resonance.toFixed(3)} inherited tempo factor</p>
    {last ? <>
      <p className="text-teal-100">{last.signal} → {last.intent} → {last.played} · {last.reason}</p>
      <p>Proposed {last.expression} · attention ({last.pose.x.toFixed(2)}, {last.pose.y.toFixed(2)}) ·
        tempo ×{last.pose.tempo.toFixed(2)} · matched interest {last.familiar.toFixed(2)}</p>
      <p>Cue to sample {last.latency?.toFixed(1) ?? "—"} ms · smoothed active interval {last.frameMs?.toFixed(1) ?? "—"} ms</p>
      {intents.map(name => <div key={name} className="flex items-center gap-2">
        <span className="w-24">{name}</span>
        <meter className="flex-1" min={-1} max={2} value={last.scores[name]} aria-label={name}/>
        <span>{last.scores[name].toFixed(2)}</span>
      </div>)}
      <Traces rows={history}/>
      <p className="break-words">{history.slice(-7).map(row => row.intent).join(" → ")}</p>
    </> : <p>Waiting for a cue. Keep the pet visible or use a social control.</p>}
    <fieldset className="grid gap-2 border-t border-slate-700 pt-2">
      <legend>Reproducible synthetic run · 300 seconds</legend>
      <label>Genome fixture {seed}<input type="range" min="1" max="64" value={seed} className="block h-11 w-full"
        onChange={e => setSeed(+e.currentTarget.value)}/></label>
      <label>Time {cursor * 3}s<input type="range" min="1" max="100" value={cursor} className="block h-11 w-full"
        onChange={e => setCursor(+e.currentTarget.value)}/></label>
      <p>{plan.intent} → {plan.expression} · {plan.reason}</p>
      <Traces rows={experiment.slice(0, cursor)}/>
    </fieldset>
  </div>;
}

export function Observatory({ runtime }: { runtime: Runtime }) {
  const [open, setOpen] = useState(false);
  if (process.env.NODE_ENV !== "development") return null;
  return <details className="mx-3 rounded-lg border border-slate-700 px-3 text-slate-200"
    onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer py-3">Behaviour observatory</summary>
    {open && <Dashboard runtime={runtime}/>}
  </details>;
}
