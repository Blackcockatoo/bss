import { it, expect } from "vitest";
import { getExpression } from "@/lib/expressions/studio";
import { activities, blank, habitat, learn, rituals } from "./genesis";
import { decide, mimic, start, signatureOf } from "./instinct";
import { experiment, fixture, horizons } from "./twins";

it("recognises three categorical replies without needing coordinates or a stored history", () => {
  const {signature} = fixture(60);
  for (const a of activities) expect(mimic([a,a,a],signature)).toBe(rituals[a].reply);
  expect(mimic(["play","gentle","play"],signature)).toBeTruthy();
  expect(mimic(["play","play","gentle"],signature)).toBeUndefined();
  expect(mimic(["gentle"],signature)).toBeUndefined();
});

it("bounds drives and keeps sleep, recovery and cooldown coherent across 100,000 turns", () => {
  const seen = new Set<string>();
  for(let seed=1;seed<=20;seed++) {
    const {signature,personality}=fixture(seed);
    const traits=signatureOf(signature);
    let last=start, memory=blank;
    for(let index=0;index<5000;index++) {
      const place=habitat(signature.seed,index%24,index%12,index%7===0);
      const recent=index%5===0 ? activities[Math.floor(index/5)%4] : null;
      if(recent) memory=learn(memory,recent,place.garden);
      const input={signature,personality,place,index,recent,memory,energy:(index*13)%101,mood:index%101,
        resting:index%23===0,evolution:"GENETICS",mode:"playful" as const};
      const m=decide(last,input);
      if (Object.values(m.drives).some(d=>!Number.isFinite(d)||d<0||d>100) ||
          (m.intent==="rest")!==(input.resting||input.energy<40) ||
          (m.mood==="resting")!==(m.intent==="rest") ||
          (last.quietTurns && (m.intent==="play"||m.intent==="ritual")) ||
          m.expression===last.expression || Math.abs(m.travel)>traits.stride)
        throw Error(JSON.stringify({seed,index,last,m}));
      seen.add(m.expression);
      last=m;
    }
    expect(signatureOf(signature)).toEqual(traits);
  }
  for(const cue of seen) expect(getExpression(cue)?.id).toBe(cue);
  if(process.env.INSTINCT_TRACE) console.info("Catalogue",seen.size);
}, 30000);

it("keeps the twin control identical through neutral probes and trace replay",()=>{
  const lab=experiment(60);
  expect(lab.trace).toBe(experiment(60).trace);
  expect(lab.trace.split("\n")).toHaveLength(6181);
  expect(lab.results.map(r=>r.day)).toEqual(horizons);
  for(const r of lab.results){
    expect(r.probes[0]).toEqual(r.probes[2]);
    expect(r.probes.every(p=>p.bytes<=128)).toBe(true);
  }
  const switched=experiment(60,true,true);
  expect(switched.results.slice(0,3)).toEqual(lab.results.slice(0,3));
  expect(switched.results.at(-1)?.divergence).toBe(0);
  if(process.env.INSTINCT_TRACE) for(const run of [lab,switched]) console.info(JSON.stringify(run.results.map(r=>
    [r.day,r.divergence,r.control,r.cueGap,r.probes.slice(0,2).map(p=>[p.favourite,p.play,p.distinct,p.bytes,p.drift,p.memory])])));
});
it("benchmarks the signature against seeded variation with the same decision policy",()=>{
  const totals=[0,0].map(()=>({direction:0,durations:0,expressions:0,divergence:0,control:0}));
  for(let seed=60;seed<80;seed++){
    const runs=[experiment(seed,true),experiment(seed,false)];
    for(const [i,run] of runs.entries()){
      const r=run.results.at(-1)!;
      const sum=totals[i];
      sum.divergence+=r.divergence;
      sum.control+=r.control;
      for(const [j,p] of r.probes.slice(0,2).entries()){
        expect(p.intents).toEqual(runs[0].results.at(-1)!.probes[j].intents);
        sum.direction+=p.repeat60;
        sum.durations+=p.distinctDurations;
        sum.expressions+=p.distinct;
      }
    }
  }
  expect(totals.map(t=>t.control)).toEqual([0,0]);
  if(process.env.INSTINCT_TRACE) console.info("Motif / conventional",JSON.stringify(totals));
},30000);
