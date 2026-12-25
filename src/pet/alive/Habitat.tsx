"use client";

import { useSyncExternalStore } from "react";
import { activities, favourite, type habitat, type Moment } from "./genesis";
import type { habitStore } from "./habits";
import styles from "./Habitat.module.css";

const titles = { gentle: "Gentle touch", play: "Play", explore: "Exploring", rhythm: "Rhythm" };
const lights = { moonlight: "#bbc1ff", gold: "#ffbe7b", daylight: "#82ecdc" };

export function Habitat({ place, moment, inspect, still }: {
  place: ReturnType<typeof habitat>; moment: Moment; inspect: () => void; still: boolean;
}) {
  const light = lights[place.light];
  const object = place.rain ? "raindrop" : place.light === "moonlight" ? "firefly" : "seed";
  return <div className={styles.air} data-light={place.light} data-still={still} data-mood={moment.mood}
    style={{ color: light }}>
    <div className={styles.halo} />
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

export function Habits({ store, moment, onErase }: {
  store: ReturnType<typeof habitStore>; moment: Moment; onErase: () => void;
}) {
  const { memory, error } = useSyncExternalStore(store.subscribe, store.read, store.server);
  const best = memory && favourite(memory);
  return <details className="mx-3 my-2 rounded-2xl border border-teal-200/20 bg-slate-950/80 px-4 text-sm text-slate-200" data-genesis="">
    <summary className="min-h-11 cursor-pointer py-3 font-medium text-teal-100">Pet habits
      <span className="ml-2 font-normal text-slate-300">{best ? titles[best] : memory ? "Learning" : "Off"}</span>
    </summary>
    <p>Hold or stroke your pet, double tap, tap a beat or show it the floating light. Repeated play can shape greetings and quiet moments.</p>
    <p className="my-2 text-slate-300">Optional. Five preferences stay in this browser for this pet. No gesture history. Time away changes none of them.</p>
    {error && <p role="status">{error}</p>}
    {memory && <>
      <dl className="grid grid-cols-2 gap-2 py-2">
        {activities.map(key => <div key={key}>
          <dt>{titles[key]}</dt>
          <dd><meter className="w-full" min={0} max={12} value={memory[key]} aria-label={titles[key]} /></dd>
        </div>)}
      </dl>
      <p>Favourite place · {memory.garden >= 3 ? "Moonlit garden" : memory.garden <= -3 ? "Home" : "Either"}</p>
    </>}
    <p className="my-2 text-xs text-slate-300">Last quiet moment · {moment.mood} {moment.expression.replaceAll("-", " ")}</p>
    <button type="button" className="my-2 min-h-11 rounded-xl border border-teal-200/50 px-4 text-teal-100"
      onClick={() => {
        if (memory || error) { onErase(); void store.change("erase"); }
        else void store.change("enable");
      }}>{memory || error ? "Erase and switch off habits" : "Remember pet habits"}</button>
    <p className="mb-3 text-xs text-slate-300">Greeting side has its own switch in Living interactions above.</p>
  </details>;
}
