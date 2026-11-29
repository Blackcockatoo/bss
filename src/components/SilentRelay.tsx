"use client";

import { useEffect, useState } from "react";
import { Compass, Radio, Radar, Swords } from "lucide-react";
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
const panels = [
  ["Left", "Centre", "Right"],
  ["Short", "Long"],
] as const;
const paths = {
  drift: ["Left", "Right", "Centre"],
  signal: ["Short", "Short", "Long"],
};
const checkpoint = "metapet:silent-relay";

export function SilentRelay({ scanner, setScanner }: {
  scanner: boolean;
  setScanner: (unlocked: boolean) => void;
}) {
  const [route, setRoute] = useState<Route | null>(null);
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
    setRoute(next);
    setProgress(0);
    setFeedback("");
  }

  function advance(choice: string, path: readonly string[]) {
    if (choice !== path[progress]) {
      setFeedback("That didn’t line up. Try another choice.");
      return;
    }
    const next = progress + 1;
    setProgress(next);
    if (next === path.length) {
      unlock("scanner");
      setFeedback("Relay restored. Pulse Scanner unlocked.");
    } else {
      setFeedback("Signal matched. Keep going.");
    }
  }

  return (
    <section id="silent-relay" aria-label="The Silent Relay" className="scroll-mt-20 overflow-hidden rounded-2xl border border-cyan-300/25 bg-slate-950">
      <div className="relay-window relative flex min-h-[235px] items-end justify-between gap-2 rounded-t-2xl px-3 sm:px-5">
        <div className="min-w-0 pb-5">
          <h3 className="text-xl font-black text-white sm:text-2xl">The Silent Relay</h3>
          <p className="mt-1 text-sm text-cyan-100">A signal is repeating inside the storm.</p>
        </div>
        {route !== "rift" && <div className="w-1/2 shrink-0 sm:w-2/5"><LivingCompanion movement={route ? "idle" : "wave"} /></div>}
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
        {(route === "drift" || route === "signal") && <>
          {progress < 3 && <>
            <p className="text-sm text-slate-100">{route === "drift" ? `Gap ${progress + 1} of 3 · Your pet points ${paths.drift[progress].toLowerCase()}.` : `Pulse ${progress + 1} of 3 · Repeat Short, Short, Long.`}</p>
            <div className="flex flex-wrap gap-2">
              {panels[route === "drift" ? 0 : 1].map(choice => <Button key={choice} variant="outline" onClick={() => advance(choice, paths[route])}>{choice}</Button>)}
            </div>
          </>}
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
