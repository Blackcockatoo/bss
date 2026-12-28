"use client";

import { useState, useSyncExternalStore } from "react";
import type { createMemory, Memory } from "./memory";

const labels: Record<keyof Memory, string> = {
  hello: "Greetings", play: "Play", discover: "Discovery", quiet: "Quiet time",
  rhythm: "Rhythm", light: "Light", stone: "Stones", seed: "Seeds",
};
const control = "min-h-11 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300";

export function MemoryControls({ store }: { store: ReturnType<typeof createMemory> }) {
  const { memory, error } = useSyncExternalStore(store.subscribe, store.snapshot, store.server);
  const [confirm, setConfirm] = useState(false);
  return (
    <details className="mx-3 my-2 rounded-xl border border-slate-700 bg-slate-950/80 px-3 text-sm text-slate-200"
      onToggle={event => { if (!event.currentTarget.open) setConfirm(false); }}>
      <summary className="min-h-11 cursor-pointer py-3 font-medium text-cyan-100">
        Creature memory · {memory ? "On" : "Off"}
      </summary>
      <div className="space-y-3 pb-3">
        <p>Keep eight interest scores for this pet in this browser. Higher scores can influence what it explores. No gesture history is saved.</p>
        {memory ? (
          <fieldset className="min-w-0">
            <legend className="mb-2 text-xs text-slate-300">Adjust any score from 0 to 12. Set it to 0 to forget it.</legend>
            <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
              {(Object.keys(labels) as (keyof Memory)[]).map(field => (
                <label key={field} className="flex items-center justify-between gap-2">
                  {labels[field]}
                  <select className={control + " min-w-20 text-cyan-100"} value={memory[field]}
                    onChange={event => { void store.edit(field, Number(event.currentTarget.value)); }}>
                    {Array.from({ length: 13 }, (_, i) => <option key={i} value={i}>{i}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <button type="button" className={control + " text-cyan-100"}
            onClick={() => { setConfirm(false); void store.enable(); }}>Remember interests</button>
        )}
        {error && <p role="alert" className="text-amber-200">{error}</p>}
        {(memory || error) && (confirm ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={control + " text-amber-200"}
              onClick={() => { setConfirm(false); void store.erase(); }}>Erase all eight and turn off</button>
            <button type="button" className={control} onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        ) : (
          <button type="button" className={control + " text-amber-200"} onClick={() => setConfirm(true)}>Erase interests</button>
        ))}
      </div>
    </details>
  );
}
