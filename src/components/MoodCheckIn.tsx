"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Moon, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { LivingCompanion } from "./living-genome/LivingScene";

const moods = ["Pretty good", "Okay", "A bit off", "Rough day", "Hard to tell"];
const feelings = ["Tired", "Worried", "Frustrated", "Excited", "Sad", "Full of energy"];
const options = [
  ["Hang out with my pet", "Take as long as you like. Your pet is here with you."],
  ["Take a quiet minute", "Look away from the screen or settle somewhere comfortable. Come back when you’re ready."],
  ["Help me find the words", "“Could I talk to you for a minute? I’d like some help with how I’m feeling.” You can say this or show it to a trusted adult."],
] as const;
const button = "inline-flex min-h-11 items-center justify-center rounded-xl border border-amber-200/40 bg-slate-950/85 px-3 py-2 text-center text-sm font-semibold text-white hover:border-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200";
const promptKey = "metapet:check-in-prompt";

export function MoodCheckIn({ daily = false, showCompanion = true, className }: {
  daily?: boolean;
  showCompanion?: boolean;
  className?: string;
}) {
  const [step, setStep] = useState<"closed" | "mood" | "feelings" | "choice" | "response">(daily ? "closed" : "mood");
  const [mood, setMood] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [response, setResponse] = useState("");
  const [promptOff, setPromptOff] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const openedByPlayer = useRef(false);
  const id = useId();

  useEffect(() => {
    if (!daily) return;
    try {
      const last = localStorage.getItem(promptKey);
      // Read the browser preference after hydration so the server markup stays deterministic.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPromptOff(last === "off");
      const today = new Date().toDateString();
      if (last === "off" || last === today) return;
      localStorage.setItem(promptKey, today);
      setStep("mood");
    } catch { /* Manual check-in is still available. */ }
  }, [daily]);

  useEffect(() => {
    if (openedByPlayer.current) title.current?.focus();
  }, [step]);

  function go(next: typeof step) {
    openedByPlayer.current = true;
    setStep(next);
  }

  function reset(next: typeof step) {
    setMood("");
    setPicked([]);
    setResponse("");
    go(next);
  }

  const heading = {
    closed: "Check in",
    mood: "How’s it going today?",
    feelings: "Anything else you want to add?",
    choice: "What would help right now?",
    response: response,
  }[step];

  return (
    <section aria-labelledby={id} className={cn("metapet-checkin overflow-hidden rounded-2xl border border-indigo-300/30 p-4 text-white sm:p-6", className)} data-quiet={response === options[1][0]}>
      <h2 id={id} ref={title} tabIndex={-1} className="text-lg font-bold">{heading}</h2>
      {showCompanion && step !== "closed" && response !== options[1][0] && <LivingCompanion movement={mood === "Pretty good" ? "wave" : "idle"} />}
      {step === "closed" && <button type="button" className={cn(button, "mt-3")} onClick={() => go("mood")}><Moon aria-hidden="true" className="mr-2 size-4" />Start check-in</button>}
      {step === "mood" && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {moods.map(label => <button type="button" key={label} className={button} onClick={() => { setMood(label); go("feelings"); }}>{label}</button>)}
          <button type="button" className={button} onClick={() => go("choice")}>Skip question</button>
        </div>
      )}
      {step === "feelings" && <>
        <p className="mt-2 text-sm text-slate-200">Pick up to two, or continue.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {feelings.map(label => <button type="button" key={label} aria-pressed={picked.includes(label)} disabled={picked.length === 2 && !picked.includes(label)} className={cn(button, "aria-pressed:border-cyan-200 aria-pressed:bg-cyan-950 disabled:opacity-50")} onClick={() => setPicked(previous => previous.includes(label) ? previous.filter(value => value !== label) : [...previous, label].slice(0, 2))}>{label}</button>)}
          <button type="button" className={button} onClick={() => go("choice")}>Continue</button>
        </div>
      </>}
      {step === "choice" && <>
        {mood && <p className="mt-2 text-sm text-slate-200">You picked {["“" + mood + "”", ...picked.map(feeling => feeling.toLowerCase())].join(" · ")}.</p>}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {options.map(([label]) => <button type="button" key={label} className={button} onClick={() => { setResponse(label); go("response"); }}>{label}</button>)}
          <Link href="/app/activities?tab=vimana" className={button}>Go flying</Link>
          <Link href="/app/battle" className={button}>Try a battle</Link>
          <Link href="/app/activities?tab=games" className={button}><Sparkles aria-hidden="true" className="mr-2 size-4" />Play a game</Link>
        </div>
      </>}
      {step === "response" && <>
        <p className="mt-3 max-w-prose text-sm text-slate-100">{options.find(([label]) => label === response)?.[1]}</p>
        <button type="button" className={cn(button, "mt-3")} onClick={() => { setResponse(""); go("choice"); }}>Choose something else</button>
      </>}
      {step !== "closed" && <button type="button" className="mt-2 min-h-11 px-2 text-sm text-cyan-100 underline underline-offset-4" onClick={() => reset("closed")}>{step === "mood" ? "Skip check-in" : "Done for now"}</button>}
      {daily && <label className="mt-2 flex min-h-11 w-fit items-center gap-3 text-sm text-slate-200">
        <input type="checkbox" checked={!promptOff} onChange={event => {
          const enabled = event.target.checked;
          setPromptOff(!enabled);
          try { localStorage.setItem(promptKey, enabled ? new Date().toDateString() : "off"); } catch { /* Preference lasts for this visit. */ }
        }} /> Ask me once a day
      </label>}
    </section>
  );
}
