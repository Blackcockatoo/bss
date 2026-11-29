"use client";

import { useEffect, useState } from "react";
import { Compass, Radio, Radar, Swords } from "lucide-react";
import type { SceneCue } from "@/pet/alive/sceneCue";
import { usePulsePlayback } from "@/pet/alive/usePulsePlayback";
import { PetPulseGroups } from "./PetPulseGroups";
import { BattleArena } from "./BattleArena";
import { LivingCompanion } from "./living-genome/LivingScene";
import { Button } from "./ui/button";

const routes = [
  { id: "drift", label: "Drift", description: "Fly through gaps in the storm", icon: Compass },
  { id: "signal", label: "Signal", description: "Decode the relay’s call", icon: Radio },
  { id: "rift", label: "Rift", description: "Duel the Mirror Warden", icon: Swords },
] as const;

type Route = (typeof routes)[number]["id"];
type Reward = "scanner" | "warden";
const panels = {
  drift: ["Left", "Centre", "Right"],
  signal: ["Short", "Long"],
} as const;
const paths = {
  drift: ["Left", "Right", "Centre"],
  signal: ["Short", "Short", "Long"],
} as const;
const pulseBeats = { Short: 1, Long: 2 } as const;
const signalGroups = paths.signal.map(pulse => pulseBeats[pulse]);
const signalTotal = signalGroups.reduce((total, count) => total + count, 0);
const lanes = { Left: -1, Centre: 0, Right: 1 } as const;
const laneLabel = (value: number) => value > 0 ? `+${value}` : String(value);
const checkpoint = "metapet:silent-relay";

export function SilentRelay({ scanner, setScanner }: {
  scanner: boolean;
  setScanner: (unlocked: boolean) => void;
}) {
  const [cue, setCue] = useState<SceneCue | null>(null);
  const playback = usePulsePlayback(setCue);
  const [route, setRoute] = useState<Route | null>(null);
  const [showSignal, setShowSignal] = useState(false);
  const [progress, setProgress] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [beatWarden, setBeatWarden] = useState(false);

  useEffect(() => {
    try {
      const reward = localStorage.getItem(checkpoint);
      setScanner(reward === "scanner" || reward === "warden");
      // Restore the browser-only checkpoint after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setBeatWarden(reward === "warden");
    } catch { /* The flight can still be played. */ }
  }, [setScanner]);

  function unlock(reward: Reward) {
    setScanner(true);
    if (reward === "warden") setBeatWarden(true);
    try {
      const best = localStorage.getItem(checkpoint) === "warden" ? "warden" : reward;
      localStorage.setItem(checkpoint, best);
    } catch { /* Keep progress for the current visit. */ }
  }

  function select(next: Route | null) {
    playback.stop();
    setRoute(next);
    setCue(next === "rift" ? null : {
      expression: next ? "curious" : "hello",
      description: next ? "Your pet leans toward the cockpit window." : "Your pet looks back at you.",
    });
    setProgress(0);
    setShowSignal(false);
    setFeedback("");
  }

  function advance(choice: string, path: readonly string[]) {
    playback.stop();
    if (choice !== path[progress]) {
      setFeedback("That didn’t line up. Try another choice.");
      setCue({ expression: "wobbly", description: "Your pet wobbles, then steadies itself." });
      return;
    }
    const next = progress + 1;
    setProgress(next);
    if (next === path.length) {
      unlock("scanner");
      setFeedback(scanner ? "Relay restored. Pulse Scanner ready." : "Relay restored. Pulse Scanner unlocked.");
      setCue({ expression: "proud", description: "Your pet stretches tall as the relay lights up." });
    } else {
      setFeedback("Signal matched. Keep going.");
      setCue({ expression: "cheer", description: "Your pet gives an eager little bounce." });
    }
  }

  return (
    <section id="silent-relay" aria-label="The Silent Relay" className="scroll-mt-20 overflow-hidden rounded-2xl border border-cyan-300/25 bg-slate-950">
      <div className="relay-window relative flex min-h-[235px] items-end justify-between gap-2 rounded-t-2xl px-3 sm:px-5">
        <div className="min-w-0 pb-5">
          <h3 className="text-xl font-black text-white sm:text-2xl">The Silent Relay</h3>
          <p className="mt-1 text-sm text-cyan-100">A signal is repeating inside the storm.</p>
        </div>
        {route !== "rift" && <div className="w-1/2 shrink-0 sm:w-2/5"><LivingCompanion cue={cue} movement={route ? "idle" : "wave"} /></div>}
      </div>
      <div className="space-y-3 p-3 sm:p-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {routes.map(({ id, label, description, icon: Icon }) => (
            <button type="button" key={id} aria-pressed={route === id} onClick={() => select(id)} disabled={route === id}
              className="flex items-center gap-2 rounded-xl border border-amber-300/35 bg-slate-900 p-3 text-left text-white hover:border-cyan-300 aria-pressed:border-cyan-200 aria-pressed:bg-blue-950">
              <Icon aria-hidden="true" className="size-5 text-cyan-200" />
              <span><strong className="block">{label}</strong><span className="block text-xs text-slate-200">{description}</span></span>
            </button>
          ))}
        </div>
        <p role="status" className="text-sm text-cyan-100 empty:hidden">{cue?.duration ? "" : cue?.description}</p>
        {(route === "drift" || route === "signal") && <>
          {progress < paths[route].length && <>
            <p className="text-sm text-slate-100">{route === "drift" ? `Gap ${progress + 1} of ${paths.drift.length} · Pick a lane. Left is −1, centre is 0, right is +1.` : `Pulse ${progress + 1} of ${paths.signal.length} · Enter the next pulse. Short is one beat, long is two.`}</p>
            <Button variant="ghost" onClick={() => {
              if (route === "signal") {
                setShowSignal(true);
                playback.play(signalGroups);
                return;
              }
              const gap = paths.drift[progress];
              const current = progress === 0 ? 0 : lanes[paths.drift[progress - 1]];
              const offset = lanes[gap] - current;
              setCue({
                expression: offset === 0 ? "focus" : "curious",
                direction: offset < 0 ? -1 : 1,
                description: `Your pet looks toward the ${gap.toLowerCase()} gap. From ${laneLabel(current)}, move ${laneLabel(offset)} to reach ${laneLabel(lanes[gap])}.`,
              });
            }}>Ask your pet for a clue</Button>
            {route === "signal" && showSignal && <div className="space-y-2">
              <p className="text-sm text-cyan-100">{signalGroups.join(" + ")} = {signalTotal} beats.</p>
              <PetPulseGroups groups={signalGroups} played={playback.played} />
            </div>}
            <div className="flex flex-wrap gap-2">
              {panels[route].map(choice => <Button key={choice} variant="outline" onClick={() => advance(choice, paths[route])}>{choice}
                {route === "drift" && <span aria-hidden="true" className="ml-2 text-cyan-200">{laneLabel(lanes[choice as keyof typeof lanes])}</span>}
              </Button>)}
            </div>
          </>}
          {route === "signal" && progress === paths.signal.length && <p className="text-sm text-cyan-100">
            You sent {paths.signal.length} pulses using {signalTotal} beats.
          </p>}
          <p role="status" className="text-sm text-cyan-100">{feedback}</p>
          <Button variant="ghost" onClick={() => select(null)}>Return to cockpit</Button>
        </>}
        {route === "rift" && <BattleArena relay onExit={() => select(null)} onWin={() => unlock("warden")} />}
        {scanner && <p className="flex items-center gap-2 rounded-lg bg-cyan-950/70 p-3 text-sm text-cyan-100"><Radar aria-hidden="true" className="size-4" />Pulse Scanner online · Scans reveal more field data.</p>}
        {beatWarden && <p className="text-sm text-amber-200">Mirror Warden challenge complete.</p>}
      </div>
    </section>
  );
}
