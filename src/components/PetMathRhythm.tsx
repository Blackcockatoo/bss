"use client";

import { useState } from "react";
import { Button } from "./ui/button";
import { LivingCompanion } from "./living-genome/LivingScene";
import { PetPulseGroups } from "./PetPulseGroups";
import type { SceneCue } from "@/pet/alive/sceneCue";
import { usePulsePlayback } from "@/pet/alive/usePulsePlayback";

const choices = [1, 2, 3, 4];

export function PetMathRhythm() {
  const [open, setOpen] = useState(false);
  return (
    <details className="mt-3 rounded-xl border border-cyan-300/30 bg-slate-950/80 px-4"
      onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 text-sm font-semibold text-cyan-100">
        Make a rhythm with your pet
      </summary>
      {open && <RhythmControls />}
    </details>
  );
}

function RhythmControls() {
  const [groups, setGroups] = useState(3);
  const [beats, setBeats] = useState(2);
  const [cue, setCue] = useState<SceneCue | null>(null);
  const { played, playing, play, stop } = usePulsePlayback(setCue);
  const rhythm = Array.from({ length: groups }, () => beats);
  const total = groups * beats;
  return (
    <div className="space-y-3 pb-4">
      <div className="metapet-checkin overflow-hidden rounded-xl">
        <LivingCompanion cue={cue} movement="idle" />
      </div>
      <div className="flex flex-wrap gap-4">
        <label className="grid gap-1 text-sm text-slate-100">Groups
          <select value={groups} className="min-h-11 rounded-lg border border-cyan-300/40 bg-slate-950 px-3" onChange={event => {
            stop();
            setGroups(Number(event.target.value));
          }}>
            {choices.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm text-slate-100">Beats in each group
          <select value={beats} className="min-h-11 rounded-lg border border-cyan-300/40 bg-slate-950 px-3" onChange={event => {
            stop();
            setBeats(Number(event.target.value));
          }}>
            {choices.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
      </div>
      <p className="text-sm text-cyan-100">
        {groups} {groups === 1 ? "group" : "groups"} of {beats} = <strong>{total} {total === 1 ? "beat" : "beats"}</strong>
        <span className="ml-2 tabular-nums">{rhythm.join(" + ")} = {groups} × {beats}</span>
      </p>
      <PetPulseGroups groups={rhythm} played={played} />
      <Button className="min-h-11" onClick={() => playing ? stop() : play(rhythm)}>
        {playing ? "Stop rhythm" : "Play with your pet"}
      </Button>
      <p role="status" className="text-sm text-cyan-100 empty:hidden">
        {playing ? `Playing ${total} beats in ${groups} ${groups === 1 ? "group" : "groups"}.` : played === total ? `${total} beats played.` : ""}
      </p>
    </div>
  );
}
