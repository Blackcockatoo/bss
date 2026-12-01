"use client";

import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import { useState } from "react";
import { testBridge, type ProjectValues } from "@/lib/moss60/living/projects";
import { BridgeLoadBlocks, BridgePictureGuide } from "./BridgePictures";
import { CreekBridge } from "./CreekBridge";

const predictions = [
  ["a", "Only bridge A holds"],
  ["b", "Only bridge B holds"],
  ["both", "Both bridges hold"],
  ["neither", "Both bridges bend"],
] as const;
type Prediction = (typeof predictions)[number][0];
const labelFor = (id: Prediction) => predictions.find(([key]) => key === id)?.[1];
type Trial = {
  bays: number;
  load: number;
  a: { braces: number; index: number; holds: boolean };
  b: { braces: number; index: number; holds: boolean };
  prediction: Prediction;
  result: Prediction;
};
const button = "inline-flex min-h-11 items-center gap-2 rounded-xl border border-teal-800 bg-teal-900 px-4 py-2 font-semibold text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 disabled:opacity-50";

export function BridgeLab() {
  const [bays, setBays] = useState(4);
  const [load, setLoad] = useState(5);
  const [braceA, setBraceA] = useState(2);
  const [braceB, setBraceB] = useState(4);
  const [prediction, setPrediction] = useState<Prediction | "">("");
  const [trials, setTrials] = useState<Trial[]>([]);
  const last = trials.at(-1);
  const [showResult, setShowResult] = useState(false);
  function change(set: (n: number) => void, number: number) {
    set(number);
    setPrediction("");
    setShowResult(false);
  }
  function test() {
    if (!prediction) return;
    const a = testBridge([bays, braceA, load]);
    const b = testBridge([bays, braceB, load]);
    const result = a.holds ? b.holds ? "both" : "a" : b.holds ? "b" : "neither";
    setTrials(previous => [...previous.slice(-11), {
      bays, load, prediction, result,
      a: { braces: a.activeBraces, index: a.demand, holds: a.holds },
      b: { braces: b.activeBraces, index: b.demand, holds: b.holds },
    }]);
    setShowResult(true);
  }
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, activity: "Bridge Lab", trials }, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "metapet-bridge-investigation.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <main className="mx-auto grid max-w-5xl gap-5 px-4 pb-14 pt-6 text-slate-950 sm:px-6">
    <Link className="flex min-h-11 w-fit items-center gap-2 font-semibold text-teal-900 underline" href="/schools/field/play"><ArrowLeft size={17} aria-hidden="true" /> Classroom activities</Link>
    <header>
      <h1 className="text-4xl font-extrabold">Bridge Lab</h1>
      <p className="mt-2 max-w-prose text-slate-700">Build two bridges with the same number of bays and the same load. Change the braces, predict what will happen, then test both bridges.</p>
    </header>
    <section className="grid gap-4 rounded-2xl border border-teal-800/30 bg-white p-4 sm:p-5">
      <h2 className="text-xl font-bold">Shared test conditions</h2>
      <div className="flex flex-wrap gap-4">
        <NumberChoice label="Bays" max={8} value={bays} set={n => {
          change(setBays, n);
          setBraceA(Math.min(braceA, n));
          setBraceB(Math.min(braceB, n));
        }} />
        <NumberChoice label="Load units" max={12} value={load} set={n => change(setLoad, n)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {([
          ["A", braceA, setBraceA, last?.a],
          ["B", braceB, setBraceB, last?.b],
        ] as const).map(([name, braces, set, outcome]) => {
          const design: ProjectValues = [bays, braces, load];
          return <div key={name} className="rounded-xl border border-slate-300 bg-slate-50 p-3">
            <h3 className="font-bold">Bridge {name}</h3>
            <svg viewBox="78 70 244 78" className="my-2 w-full rounded-lg bg-slate-900" aria-hidden="true">
              <CreekBridge bridge={design} bending={showResult && outcome?.holds === false} />
              <BridgeLoadBlocks count={load} bending={showResult && outcome?.holds === false} />
            </svg>
            <NumberChoice label={`Braced bays for bridge ${name}`} max={bays} value={braces} set={n => change(set, n)} />
            {showResult && outcome && <p className="mt-3 font-medium">{outcome.holds ? "Holds" : "Bends"} · Load index {outcome.index.toFixed(1)}</p>}
          </div>;
        })}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-semibold">Your prediction
          <select className="min-h-11 rounded-lg border border-slate-500 bg-white px-2" value={prediction} onChange={event => {
            setPrediction(event.target.value as Prediction | "");
            setShowResult(false);
          }}>
            <option value="">Choose an outcome</option>
            {predictions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <button className={button} disabled={!prediction || showResult} onClick={test}>Test both bridges</button>
      </div>
      <p role="status" className="min-h-6 text-teal-900">{showResult && last ? `${labelFor(last.result)}. Prediction ${last.prediction === last.result ? "matched the result" : `was: ${labelFor(last.prediction)}`}.` : ""}</p>
      <details>
        <summary className="min-h-11 cursor-pointer content-center font-semibold text-teal-900 underline underline-offset-4">Bridge picture guide</summary>
        <BridgePictureGuide />
      </details>
    </section>
    <section className="grid gap-3">
      <h2 className="text-xl font-bold">Session observations</h2>
      <p className="text-sm text-slate-700">Export your trials before leaving the page.</p>
      {trials.length > 0 && <ul className="grid gap-2">
        {trials.map((trial, i) => <li className="rounded-lg border border-slate-300 bg-white p-3 text-sm" key={i}>
          {trial.bays} bays · load {trial.load} · A braced {trial.a.braces}, B braced {trial.b.braces} · {labelFor(trial.result)}
        </li>)}
      </ul>}
      <button className={`${button} w-fit`} disabled={trials.length === 0} onClick={download}><Download size={18} aria-hidden="true" />Export comparison</button>
    </section>
  </main>;
}

function NumberChoice({ label, max, value, set }: { label: string; max: number; value: number; set: (n: number) => void }) {
  return <label className="grid gap-1 text-sm font-semibold">{label}
    <select className="min-h-11 rounded-lg border border-slate-500 bg-white px-2" value={value} onChange={event => set(Number(event.target.value))}>
      {Array.from({ length: max }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
    </select>
  </label>;
}
