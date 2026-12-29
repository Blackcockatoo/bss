"use client";

import { useSyncExternalStore, useState } from "react";
import { activities, favourite, type habitat } from "./genesis";
import type { habitStore } from "./habits";
import { objectAt, type Instinct } from "./instinct";
import styles from "./Habitat.module.css";

import TwinLab from "./TwinLab";
import dynamic from "next/dynamic";
// Consumer-only. The profile is read straight from process.env so school and
// child-safe builds drop this import at build time and never ship the panel.
// Plain comparisons only, so the production minifier folds this to a constant.
const SCHOOL_OR_CHILD_SAFE_BUILD =
  process.env.NEXT_PUBLIC_APP_PROFILE === "schools" ||
  process.env.NEXT_PUBLIC_CHILD_SAFE_BASELINE === "true" ||
  process.env.NEXT_PUBLIC_CHILD_SAFE_BASELINE === "1";
const DreamLabPanel = SCHOOL_OR_CHILD_SAFE_BUILD
  ? null
  : dynamic(() => import("@/pet/dreamlab/DreamLabPanel"));
const titles = { gentle: "Gentle touch", play: "Play", explore: "Exploring", rhythm: "Rhythm" };
const lights = { moonlight: "#bbc1ff", gold: "#ffbe7b", daylight: "#82ecdc" };

export function Habitat({ place, moment, inspect, still }: {
  place: ReturnType<typeof habitat>; moment: Instinct; inspect: () => void; still: boolean;
}) {
  const light = lights[place.light];
  const object = objectAt(place);
  return <div className={styles.air} data-intent={moment.intent} data-light={place.light} data-still={still} data-mood={moment.mood}
    style={{ color: light }}>
    <div className={styles.halo} />
    {place.rain && <div className={styles.pool} style={{left: moment.direction > 0 ? "72%" : "6%"}} />}
    {Array.from({length: 8}, (_, i) => <i key={i} className={place.rain ? styles.rain : styles.pollen}
      style={{ left: (i < 4 ? 4 + i * 4 : 68 + i * 4) + "%", top: (8 + (i * 19) % 66) + "%",
        animationDelay: -i * .71 + "s", color: place.season === 1 && !place.rain ? "#ffb972" : light }} />)}
    <button type="button" className={styles.seed} data-alive-interactive="" data-kind={object}
      aria-label={"Show the " + object + " to your pet"} title={"Show the " + object + " to your pet"}
      style={{ [moment.direction === 1 ? "right" : "left"]: "6%" }} onClick={inspect}>
      <span />
    </button>
  </div>;
}

export function Habits({ store, moment, favouriteObject, onErase }: {
  favouriteObject: string; store: ReturnType<typeof habitStore>; moment: Instinct; onErase: () => void;
}) {
  const [lab,setLab] = useState(false);
  const { memory, error, retryEnable } = useSyncExternalStore(store.subscribe, store.read, store.server);
  const best = memory && favourite(memory);
  return <details className="mx-3 my-2 rounded-2xl border border-teal-200/20 bg-slate-950/80 px-4 text-sm text-slate-200" data-genesis="">
    <summary className="min-h-11 cursor-pointer py-3 font-medium text-teal-100">Pet habits
      <span className="ml-2 font-normal text-slate-300">{best ? titles[best] : memory ? "Learning" : "Off"}</span>
    </summary>
    <p>Hold or stroke your pet, double tap, tap a beat or show it the floating light. Repeated play can shape greetings and quiet moments.</p>
    <p className="my-2 text-slate-300">Optional. Five preferences stay in this browser for this pet. No gesture history. Time away changes none of them.</p>
    {error && <p role="alert" className="my-2 text-amber-200">{error}</p>}
    {memory && <>
      <dl className="grid grid-cols-2 gap-2 py-2">
        {activities.map(key => <div key={key}>
          <dt>{titles[key]}</dt>
          <dd><meter className="w-full" min={0} max={12} value={memory[key]} aria-label={titles[key]} /></dd>
        </div>)}
      </dl>
      <p>Favourite place · {memory.garden >= 3 ? "Moonlit garden" : memory.garden <= -3 ? "Home" : "Either"}</p>
    </>}
    <p className="my-2 text-teal-100">Drawn to the {favouriteObject} · {moment.expression ? moment.intent + " / " + moment.expression.replaceAll("-", " ") : "still"}</p>
    <div>
      <p className="py-2 font-medium">What shapes this moment?</p>
      <p>These are simulated pet drives. They reset when the stage closes. Try three quick swipes or a swipe, hold and swipe.</p>
      <dl className="grid grid-cols-2 gap-2 py-3">{Object.entries(moment.drives).map(([key,value]) =>
        <div key={key} className="flex justify-between gap-1"><dt className="capitalize">{key}</dt><dd>{value}</dd></div>)}</dl>
    </div>
    <button type="button" className="my-2 min-h-11 rounded-xl border border-teal-200/50 px-4 text-teal-100"
      onClick={() => {
        if (memory || (error && !retryEnable)) { onErase(); void store.change("erase"); }
        else void store.change("enable");
      }}>{memory || (error && !retryEnable) ? "Erase and switch off habits" : "Remember pet habits"}</button>
    <p className="mb-3 text-xs text-slate-300">Greeting side has its own switch in Living interactions above.</p>
    <button type="button" aria-expanded={lab} className="min-h-11 text-amber-200 underline" onClick={()=>setLab(!lab)}>
      {lab ? "Close twin experiment" : "Run twin experiment"}
    </button>
    {lab && <TwinLab />}
    {DreamLabPanel && <DreamLabPanel />}
  </details>;
}
