"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { METAPET_HOME } from "@/lib/metapetFeatures";
import { SCENES } from "./scenes";

const controlClass = "inline-flex min-h-11 items-center rounded-lg border border-slate-600 bg-slate-900 px-4 py-2 text-left font-medium text-cyan-100 hover:border-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300";

type View =
  | { stage: "map" }
  | { stage: "scene"; scene: number }
  | { stage: "result"; scene: number; choice: number; repaired: boolean };

export function MirrorWorld() {
  const [view, setView] = useState<View>({ stage: "map" });
  const heading = useRef<HTMLHeadingElement>(null);
  const repairHeading = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    if (!moveFocus.current) return;
    const target = view.stage === "result" && view.repaired ? repairHeading : heading;
    target.current?.focus();
  }, [view]);

  function show(next: View) {
    moveFocus.current = true;
    setView(next);
  }

  const scene = view.stage === "map" ? null : SCENES[view.scene];
  const choice = view.stage === "result" ? scene?.choices[view.choice] : null;

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 pb-28 pt-8 text-slate-100">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-amber-200">Adult review preview</p>
        <h1 className="text-3xl font-semibold text-white">Mirror World</h1>
        <p className="text-slate-300">Try choices in short fictional stories. Each scene is optional.</p>
      </header>

      <div className="flex flex-wrap gap-2">
        <Link href={METAPET_HOME} className={controlClass}>Leave Mirror World</Link>
        {view.stage !== "map" && (
          <button className={controlClass} onClick={() => show({ stage: "map" })}>Choose another scene</button>
        )}
      </div>

      <section className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900/80 p-4 sm:p-6">
        <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold text-white">
          {choice ? "What happened" : scene?.title ?? "Choose a story"}
        </h2>

        {view.stage === "map" && (
          <ul className="grid gap-3">
            {SCENES.map(({ id, title, topic }, index) => (
              <li key={id}>
                <button className={`${controlClass} w-full flex-col items-start`} onClick={() => show({ stage: "scene", scene: index })}>
                  {title}
                  <span className="text-sm font-normal text-slate-300">{topic}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {view.stage === "scene" && scene && (
          <>
            <p className="leading-relaxed text-slate-200">{scene.story}</p>
            <ul className="grid gap-3">
              {scene.choices.map(({ label }, index) => (
                <li key={label}>
                  <button className={`${controlClass} w-full`} onClick={() => show({ stage: "result", scene: view.scene, choice: index, repaired: false })}>
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {view.stage === "result" && choice && (
          <>
            <p className="leading-relaxed text-slate-200">{choice.consequence}</p>
            <div className="rounded-xl border border-cyan-900 bg-cyan-950/40 p-3">
              <h3 className="font-semibold text-cyan-100">Think it through</h3>
              <p className="mt-1 text-slate-200">{choice.reflection}</p>
            </div>
            {choice.repair && (
              view.repaired ? (
                <div className="space-y-1">
                  <h3 className="font-semibold" tabIndex={-1} ref={repairHeading}>After you took action</h3>
                  <p>{choice.repair.outcome}</p>
                </div>
              ) : (
                <button className={controlClass} onClick={() => show({ ...view, repaired: true })}>{choice.repair.label}</button>
              )
            )}
            <div>
              <button className={controlClass} onClick={() => show({ stage: "scene", scene: view.scene })}>Try another choice</button>
            </div>
          </>
        )}
      </section>

      <details className="rounded-xl border border-slate-700 bg-slate-900/80 px-4">
        <summary className="min-h-11 cursor-pointer py-3 font-semibold text-cyan-100">Discernment Compass</summary>
        <ul className="list-disc space-y-2 pb-4 pl-5 text-slate-200">
          <li>Can I pause, say no or leave?</li>
          <li>What did I see or hear myself? What can I check?</li>
          <li>How might my choice affect someone else?</li>
          <li>Who could help me think this through?</li>
        </ul>
      </details>

      <details className="rounded-xl border border-slate-700 bg-slate-900/80 px-4">
        <summary className="min-h-11 cursor-pointer py-3 font-semibold text-cyan-100">Get help</summary>
        <p className="pb-4 text-slate-200">If a story reminds you of something that feels unsafe, you can stop and speak to a trusted adult. If the first person can’t help, you can ask another trusted adult. You don’t have to enter any personal information here.</p>
      </details>
    </main>
  );
}
