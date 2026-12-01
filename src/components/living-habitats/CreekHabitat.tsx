"use client";

import Link from "next/link";
import { ArrowLeft, Hammer, Leaf, Sprout } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LivingCompanion } from "@/components/living-genome/LivingScene";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { usePetRegistryStore } from "@/lib/registry/runtime";
import { companionSignature } from "@/lib/moss60/living/creature";
import { BRIDGE_FORGE_PATH, CREEK_GARDEN_PATH, creekWalk, readHabitat, updateHabitat } from "@/lib/moss60/living/habitat";
import { rememberMath } from "@/lib/moss60/living/memory";
import { testBridge } from "@/lib/moss60/living/projects";
import { CreekPictureMap } from "./BridgePictures";
import { CreekBridge } from "./CreekBridge";
import styles from "./creek.module.css";

export function CreekHabitat() {
  const record = usePetRegistryStore(state => state.activeRecord);
  const status = usePetRegistryStore(state => state.status);
  return <main className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] gap-5 px-4 pb-24 pt-6 text-slate-50 sm:px-6">
    <Link href="/pet" className="flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-teal-200 hover:underline">
      <ArrowLeft size={17} aria-hidden="true" /> Back to companion
    </Link>
    <header>
      <p className="text-sm font-semibold text-teal-200">Living Habitats</p>
      <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">Creek Crossing</h1>
    </header>
    {record ? <Crossing key={record.petId} petId={record.petId} signature={companionSignature(record.genome)} /> :
      <p role="status">{status === "error" || status === "ready" ? "Open the pet room to choose a companion for this habitat." : "Getting your companion ready…"}</p>}
  </main>;
}

function Crossing({ petId, signature }: { petId: string; signature: ReturnType<typeof companionSignature> }) {
  const [habitat, setHabitat] = useState(() => readHabitat(petId));
  const [phase, setPhase] = useState<"bank" | "testing" | "crossing" | "bent" | "across">("bank");
  const [notice, setNotice] = useState("");
  const [autoReplay, setAutoReplay] = useState(() => habitat.familiar);
  const pet = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const animation = useRef<Animation | undefined>(undefined);
  const reducedMotion = useReducedMotion();
  const bridge = habitat.bridge;
  const busy = phase === "testing" || phase === "crossing";
  const walk = creekWalk(signature);

  useEffect(() => {
    return () => {
      window.clearTimeout(timer.current);
      animation.current?.cancel();
    };
  }, []);

  useEffect(() => {
    if (!autoReplay || reducedMotion || !pet.current || !("animate" in pet.current)) return;
    // A familiar route is an ambient animation. Trials and rewards are explicit.
    const sprite = pet.current;
    const crossing = creekWalk(signature);
    const idle = sprite.animate(crossing.steps, {
      duration: crossing.duration, delay: 1900, direction: "alternate", iterations: 2,
    });
    animation.current = idle;
    return () => idle.cancel();
  }, [autoReplay, reducedMotion, signature]);

  function tryBridge() {
    if (!bridge || busy) return;
    setAutoReplay(false);
    animation.current?.cancel();
    const result = testBridge(bridge);
    setNotice(result.holds ? (walk.bounces ? "Your pet lines up a hop." : "Your pet checks the first plank.") : "Your pet tests the first plank.");
    setPhase("testing");
    const finish = () => {
      if (!result.holds) {
        setPhase("bent");
        setNotice("The bridge bends. Your pet steps back onto the bank.");
        return;
      }
      const updated = updateHabitat(petId, { type: "cross", bridge });
      setPhase("across");
      if (!updated?.familiar) {
        setNotice("Your pet crossed. The crossing could not be saved on this device.");
        return;
      }
      if (!habitat.familiar) rememberMath(petId, {
        activity: "Creek Crossing", skill: "modelling", outcome: "solved",
        observation: `Crossed with ${bridge[0]} bays, ${result.activeBraces} braced and ${bridge[2]} load units`,
      });
      setHabitat(updated);
      setNotice(updated.seed === "unseen" ? "The bridge holds. Your pet has spotted a seed on the far bank." : "The bridge holds. Your pet remembers the way.");
    };
    if (reducedMotion) { finish(); return; }
    timer.current = window.setTimeout(() => {
      if (!result.holds) { finish(); return; }
      setPhase("crossing");
      animation.current = pet.current?.animate?.(walk.steps, { duration: walk.duration, fill: "forwards" });
      timer.current = window.setTimeout(finish, walk.duration);
    }, 650);
  }

  function collect() {
    const next = updateHabitat(petId, { type: "collect" });
    if (!next || next.seed === "unseen") { setNotice("The seed could not be saved. Try again after crossing."); return; }
    setHabitat(next);
    setNotice("Creek seed collected. Plant it in Geometry Garden.");
  }

  function clearDiscoveries() {
    setAutoReplay(false);
    animation.current?.cancel();
    const next = updateHabitat(petId, { type: "clear-discoveries" });
    if (!next) { setNotice("The discoveries could not be cleared on this device."); return; }
    setHabitat(next);
    setPhase("bank");
    setNotice("Creek discoveries cleared. Your bridge is still in place.");
  }

  return <>
    <div className={styles.scene} data-bridge-phase={phase}>
      <svg viewBox="0 0 400 150" className={styles.landscape} aria-hidden="true" preserveAspectRatio="none">
        <path d="M0 72 61 28 110 60 175 19 225 52 290 29 400 68V116H0Z" fill="#234a54" />
        <path d="M0 78Q44 62 106 82L140 150H0ZM400 74Q352 64 289 84L265 150H400Z" fill="#1c5a4a" />
        <path d="M0 101Q52 80 103 99L133 150H0ZM400 94Q346 88 295 98L269 150H400Z" fill="#25463c" />
        <path d="M93 115Q194 99 307 116L277 150H123Z" fill="#20687a" />
        <path d="M119 120q36-7 66 0t81 0m-113 14q39-8 77 0t44 0" fill="none" stroke="#79cfcf" strokeWidth="1.5" opacity=".6" />
        {bridge && <CreekBridge bridge={bridge} bending={phase === "bent"} />}
      </svg>
      <div ref={pet} className={styles.companion} data-across={phase === "across"}>
        <LivingCompanion cue={phase === "testing" ? { expression: walk.bounces ? "happy" : "curious", description: "The pet checks the bridge." } : null} />
      </div>
      {habitat.seed === "unseen" && habitat.familiar && <span className={styles.seed} aria-hidden="true"><Sprout size={22} /></span>}
    </div>
    <section className="grid gap-3 rounded-2xl border border-teal-300/25 bg-slate-900 p-4 sm:p-5">
      {bridge ? <p className="text-sm text-slate-300">{bridge[0]} bays · {testBridge(bridge).activeBraces} braced · {bridge[2]} load units</p> :
        <p>Build a bridge in Project Forge and place it here for your pet to try.</p>}
      <div className="flex flex-wrap gap-2">
        {bridge && <button disabled={busy} className={styles.button} onClick={tryBridge}>Test the crossing</button>}
        <Link className={styles.button} href={BRIDGE_FORGE_PATH}><Hammer size={17} aria-hidden="true" />{bridge ? "Edit bridge in Forge" : "Build a bridge"}</Link>
        {habitat.familiar && habitat.seed === "unseen" && <button disabled={busy} className={styles.button} onClick={collect}><Sprout size={17} aria-hidden="true" />Collect creek seed</button>}
        {habitat.seed !== "unseen" && <Link className={styles.button} href={CREEK_GARDEN_PATH}><Leaf size={17} aria-hidden="true" />{habitat.seed === "found" ? "Take seed to Geometry Garden" : "Visit Geometry Garden"}</Link>}
      </div>
      <p className="min-h-6 text-teal-100" role="status">{notice || (habitat.familiar ? "Your pet remembers this crossing." : "")}</p>
      <details>
        <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold text-teal-200 underline underline-offset-4">Picture map of the creek trip</summary>
        <CreekPictureMap />
      </details>
      {(habitat.familiar || habitat.seed !== "unseen") && <details>
        <summary className="min-h-11 cursor-pointer content-center text-sm text-slate-300">Creek discoveries</summary>
        <button disabled={busy} className={styles.button} onClick={clearDiscoveries}>Clear seed and familiar route</button>
      </details>}
    </section>
  </>;
}
