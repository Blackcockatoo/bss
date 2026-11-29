"use client";

import { useMemo, useState } from "react";
import { deriveMoss60Embodiment } from "@/lib/moss60/embodiment";
import { usePetRegistryStore } from "@/lib/registry/runtime";
import { useStore } from "@/lib/store";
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
  const registeredGenome = usePetRegistryStore(state => state.activeRecord?.genome);
  const runtimeGenome = useStore(state => state.genome);
  const genome = registeredGenome ?? runtimeGenome;
  const embodiment = useMemo(() => genome ? deriveMoss60Embodiment(genome) : null, [genome]);
  const [signature, setSignature] = useState(false);
  const profile = signature ? embodiment : null;
  const [groups, setGroups] = useState(3);
  const [beats, setBeats] = useState(2);
  const [cue, setCue] = useState<SceneCue | null>(null);
  const { played, playing, play, stop } = usePulsePlayback(setCue);
  const rhythm = profile?.motif ?? Array.from({ length: groups }, () => beats);
  const total = rhythm.reduce((sum, count) => sum + count, 0);
  return (
    <div className="space-y-3 pb-4">
      <div className="metapet-checkin overflow-hidden rounded-xl">
        <LivingCompanion cue={cue} movement="idle" />
      </div>
      {embodiment && <Button type="button" variant="outline" className="min-h-11" aria-pressed={Boolean(profile)}
        onClick={() => { stop(); setSignature(!signature); }}>
        {profile ? "Build your own rhythm" : "Use your pet’s Moss60 rhythm"}
      </Button>}
      {profile ? <div className="space-y-2 text-sm text-slate-200">
        <p>The first digit of each strand sets its group size. Take the remainder after dividing by 4, then add 1.</p>
        <dl className="grid gap-2 sm:grid-cols-3">
          <div><dt className="font-semibold text-rose-200">Red</dt><dd>{profile.motif[0]} beats · {Math.round(profile.expressionStrength * 100)}% expression strength</dd></div>
          <div><dt className="font-semibold text-sky-200">Blue</dt><dd>{profile.motif[1]} beats · {profile.beatMs} ms between beats</dd></div>
          <div><dt className="font-semibold text-slate-100">Black</dt><dd>{profile.motif[2]} beats · {profile.restMs} ms extra rest between groups</dd></div>
        </dl>
      </div> : <div className="flex flex-wrap gap-4">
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
      </div>}
      {profile ? <p className="text-sm text-cyan-100">{rhythm.join(" + ")} = <strong>{total} beats</strong></p>
      : <p className="text-sm text-cyan-100">
        {groups} {groups === 1 ? "group" : "groups"} of {beats} = <strong>{total} {total === 1 ? "beat" : "beats"}</strong>
        <span className="ml-2 tabular-nums">{rhythm.join(" + ")} = {groups} × {beats}</span>
      </p>}
      <PetPulseGroups groups={rhythm} played={played} />
      <Button className="min-h-11" onClick={() => playing ? stop() : play(rhythm, profile ?? undefined)}>
        {playing ? "Stop rhythm" : "Play with your pet"}
      </Button>
      <p role="status" className="text-sm text-cyan-100 empty:hidden">
        {playing ? `Playing ${total} beats in ${rhythm.length} ${rhythm.length === 1 ? "group" : "groups"}.` : played === total ? `${total} beats played.` : ""}
      </p>
    </div>
  );
}
