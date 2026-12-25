"use client";
import { useMemo, useState } from "react";
import { experiment,horizons } from "./twins";

export default function TwinLab() {
  const [seed,setSeed]=useState(60);
  const [days,setDays]=useState(365);
  const [swap,setSwap]=useState(false);
  const [motif,setMotif]=useState(true);
  const lab=useMemo(()=>experiment(seed,motif,swap),[seed,motif,swap]);
  const step=lab.results.find(r=>r.day===days)!;
  function download() {
    const url=URL.createObjectURL(new Blob([lab.trace],{type:"text/csv"}));
    const link=document.createElement("a");
    link.href=url;
    link.download="twins-"+seed+"-"+(motif?"moss":"standard")+(swap?"-switch":"")+".csv";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <section aria-label="Twin experiment" className="my-3 grid min-w-0 gap-3 rounded-xl bg-slate-900 p-3">
    <h3 className="text-lg font-semibold">One genome, two routines</h3>
    <p>Three simulated pets share a seed. A and control C get gentle contact. B starts with play and rhythm. Each day has four encounters. Your pet stays untouched.</p>
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="min-h-11 rounded-xl border border-teal-300/30 px-3" onClick={()=>setSeed(s=>s+1)}>New twins · {seed}</button>
      <label>Day <select className="min-h-11 rounded-lg bg-slate-800 px-2" value={days} onChange={e=>setDays(Number(e.target.value))}>
        {horizons.map(n=><option key={n}>{n}</option>)}</select></label>
    </div>
    <label><input type="checkbox" checked={swap} onChange={e=>setSwap(e.target.checked)} /> Give B the gentle routine after day 30</label>
    <label><input type="checkbox" checked={motif} onChange={e=>setMotif(e.target.checked)} /> MOSS60 motion, timing and poses</label>
    <p>During 120 identical quiet turns, A and B chose different actions <strong className="text-amber-200">{step.divergence}</strong> times. A and C differed {step.control} times.</p>
    {step.probes.map((p,i)=><div key={i} className="min-w-0">
      <strong className="capitalize">{"ABC"[i]} · {p.favourite ?? "undecided"}</strong>
      <svg role="img" viewBox="0 0 300 48" style={{width:"100%",display:"block",margin:"6px 0"}}
        aria-label={p.play+" play turns in 120 choices, read left to right"}>
        {p.intents.map((v,j)=><rect key={j} x={(j%20)*15} y={Math.floor(j/20)*8} width="13" height="6" rx="1.5"
          fill={v==="play"?"#fcb869":v==="ritual"?"#c3a5ff":["approach","investigate"].includes(v)?"#52dfc0":"#566985"}>
          <title>{j+1} · {v}</title>
        </rect>)}
      </svg>
      <p className="text-xs text-slate-300">{p.play} play · {p.distinct} cues · {p.bytes} bytes · {p.drift===null?"first sample":p.drift+" changed since previous sample"}</p>
    </div>)}
    <p className="text-xs">Amber · play　Violet · ritual　Mint · explore　Slate · other</p>
    <p>Each probe resets short-term drives. Fast plateaus reveal where learning stops. Recognition by people remains untested.</p>
    <button type="button" style={{backgroundColor:"#99f6e4",color:"#0f172a"}} className="min-h-11 rounded-xl font-semibold" onClick={download}>Save all simulated turns · CSV</button>
  </section>;
}
