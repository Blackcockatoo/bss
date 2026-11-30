"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Annoyed, ArrowRight, Check, CircleAlert, CircleHelp, CloudRain, Frown, Gamepad2, Hand, HeartHandshake, Meh, MessageCircle, Moon, Music2, PawPrint, Rocket, Smile, Sparkles, Swords, Zap } from "lucide-react";
import { ReadAloud } from "./ReadAloud";
import { cn } from "@/lib/utils";
import type { SceneCue } from "@/pet/alive/sceneCue";
import { LivingCompanion } from "./living-genome/LivingScene";

const moods = {
  "Pretty good": { expression: "happy", description: "Your pet perks up and leans in." },
  "Okay": { expression: "hello", description: "Your pet gives you a small wave." },
  "A bit off": { expression: "peace", description: "Your pet settles beside you.", intensity: .55 },
  "Rough day": { expression: "hug", description: "Your pet moves closer and goes still.", intensity: .55 },
  "Hard to tell": { expression: "curious", description: "Your pet tilts its head and waits.", intensity: .65 },
} satisfies Record<string, SceneCue>;
const greeting: SceneCue = { expression: "hello", description: "Your pet is here with you." };
const feelings = {
  Tired: { expression: "peace", description: "Your pet lets its shoulders drop, ready for a slower pace.", intensity: .5 },
  Worried: { expression: "focus", description: "Your pet grows still and gives you its attention.", intensity: .55 },
  Frustrated: { expression: "ready", description: "Your pet plants itself beside you.", intensity: .6 },
  Excited: { expression: "cheer", description: "Your pet springs up with a cheer." },
  Sad: { expression: "hug", description: "Your pet curls up beside you.", intensity: .55 },
  "Full of energy": { expression: "dance", description: "Your pet breaks into a little dance." },
} satisfies Record<string, SceneCue>;
const moodIcons = { "Pretty good": Smile, Okay: Meh, "A bit off": CloudRain, "Rough day": Frown, "Hard to tell": CircleHelp };
const feelingIcons = { Tired: Moon, Worried: CircleAlert, Frustrated: Annoyed, Excited: Sparkles, Sad: Frown, "Full of energy": Zap };
const optionIcons = [PawPrint, Moon, MessageCircle];
const pictureButton = "min-h-20 flex-col gap-1.5";
const options = [
  ["Hang out with my pet", "Take as long as you like. Your pet is here with you."],
  ["Take a quiet minute", "Look away from the screen or settle somewhere comfortable. Come back when you’re ready."],
  ["Help me find the words", "“Could I talk to you for a minute? I’d like some help with how I’m feeling.” You can say this or show it to a trusted adult."],
] as const;
const button = "inline-flex min-h-11 items-center justify-center rounded-xl border border-amber-200/40 bg-slate-950/85 px-3 py-2 text-center text-sm font-semibold text-white hover:border-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200";
const promptKey = "metapet:check-in-prompt";

export function MoodCheckIn({ daily = false, showCompanion = true, className, onCue }: {
  daily?: boolean;
  showCompanion?: boolean;
  className?: string;
  onCue?: (cue: SceneCue | null) => void;
}) {
  const [step, setStep] = useState<"closed" | "mood" | "feelings" | "choice" | "response">(daily ? "closed" : "mood");
  const [cue, setCue] = useState<SceneCue | null>(null);
  const [beat, setBeat] = useState(0);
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

  function react(next: SceneCue | null) {
    setCue(next);
    onCue?.(next);
  }

  function echoBeat() {
    const next = beat + 1;
    setBeat(next === 3 ? 0 : next);
    react(next === 3
      ? { expression: "dance", description: "Your pet echoes all three beats and finishes with a flourish." }
      : { expression: "resonance", description: `Your pet catches beat ${next} of 3.`, intensity: .55 });
  }

  function reset(next: typeof step) {
    react(null);
    setBeat(0);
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
      {step !== "closed" && <ReadAloud key={step + response} text={
        step === "mood" ? `${heading} ${Object.keys(moods).join(". ")}.`
          : step === "feelings" ? `${heading} Pick up to two. ${Object.keys(feelings).join(". ")}.`
          : step === "choice" ? `${heading} ${options.map(([label]) => label).join(". ")}.`
          : options.find(([label]) => label === response)?.[1] ?? heading
      }
        className={cn(button, "mt-2 gap-2")} />}
      {showCompanion && step !== "closed" && response !== options[1][0] && <LivingCompanion cue={cue} movement="idle" />}
      {step === "closed" && <button type="button" className={cn(button, "mt-3")} onClick={() => { react(greeting); go("mood"); }}><Moon aria-hidden="true" className="mr-2 size-4" />Start check-in</button>}
      {step === "mood" && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(Object.keys(moods) as (keyof typeof moods)[]).map((label) => {
            const Icon = moodIcons[label];
            return <button type="button" key={label} className={cn(button, pictureButton)} onClick={() => { setMood(label); react(moods[label]); go("feelings"); }}>
              <Icon aria-hidden="true" className="size-7 text-amber-200" /> {label}
            </button>;
          })}
          <button type="button" className={button} onClick={() => { react(null); go("choice"); }}>Skip question</button>
        </div>
      )}
      {step === "feelings" && <>
        <p className="mt-2 text-sm text-slate-200">Pick up to two, or continue.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(Object.keys(feelings) as (keyof typeof feelings)[]).map((label) => {
            const Icon = feelingIcons[label];
            return <button type="button" key={label} aria-pressed={picked.includes(label)} disabled={picked.length === 2 && !picked.includes(label)} className={cn(button, pictureButton, "aria-pressed:border-cyan-200 aria-pressed:bg-cyan-950 disabled:opacity-50")} onClick={() => {
            const selected = picked.includes(label);
            setPicked(selected ? picked.filter(value => value !== label) : [...picked, label].slice(0, 2));
            react(selected ? null : feelings[label]);
          }}><Icon aria-hidden="true" className="size-7 text-amber-200" /><span>{label}{picked.includes(label) && <Check aria-hidden="true" className="ml-1 inline size-4" />}</span></button>;
          })}
          <button type="button" className={button} onClick={() => go("choice")}><ArrowRight aria-hidden="true" className="mr-2 size-4" />Continue</button>
        </div>
      </>}
      {step === "choice" && <>
        {mood && <p className="mt-2 text-sm text-slate-200">You picked {["“" + mood + "”", ...picked.map(feeling => feeling.toLowerCase())].join(" · ")}.</p>}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {options.map(([label], index) => {
            const Icon = optionIcons[index];
            return <button type="button" key={label} className={cn(button, pictureButton)} onClick={() => { setBeat(0); setResponse(label);
            react(label === options[0][0] ? { expression: "peace", description: "Your pet settles in and waits for your cue." }
              : label === options[2][0] ? { expression: "focus", description: "Your pet sits with you while you find the words.", intensity: .55 }
              : null);
            go("response"); }}><Icon aria-hidden="true" className="size-7 text-amber-200" /> {label}</button>;
          })}
          <Link href="/app/activities?tab=vimana" className={cn(button, pictureButton)}><Rocket aria-hidden="true" className="size-7 text-cyan-200" />Go flying</Link>
          <Link href="/app/battle" className={cn(button, pictureButton)}><Swords aria-hidden="true" className="size-7 text-cyan-200" />Try a battle</Link>
          <Link href="/app/activities?tab=games" className={cn(button, pictureButton)}><Gamepad2 aria-hidden="true" className="size-7 text-cyan-200" />Play a game</Link>
        </div>
      </>}
      {step === "response" && <>
        <p className="mt-3 max-w-prose text-sm text-slate-100">{options.find(([label]) => label === response)?.[1]}</p>
        {response === options[0][0] && <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={button} onClick={() => { setBeat(0); react({ expression: "high-five", description: "Your pet reaches up for a high five." }); }}><Hand aria-hidden="true" className="mr-2 size-4" />High five</button>
          <button type="button" className={button} onClick={echoBeat}><Music2 aria-hidden="true" className="mr-2 size-4" />Tap a beat ({beat}/3)</button>
          <button type="button" className={button} onClick={() => { setBeat(0); react({ expression: "peace", description: "Your pet settles into a quiet rest beside you.", intensity: .5 }); }}><HeartHandshake aria-hidden="true" className="mr-2 size-4" />Sit together</button>
        </div>}
        <button type="button" className={cn(button, "mt-3")} onClick={() => { react(null); setResponse(""); go("choice"); }}>Choose something else</button>
      </>}
      <p role="status" className="mt-2 text-sm text-cyan-100 empty:hidden">{cue?.description}</p>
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
