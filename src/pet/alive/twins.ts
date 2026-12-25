import { decodeGenome, generateRandomGenome } from "@/lib/genome";
import { companionSignature } from "@/lib/moss60/living/creature";
import { sampleMath } from "@/lib/moss60/living/core";
import { blank, favourite, habitat, learn, type Activity, type Affinities } from "./genesis";
import { decide, start, type Instinct } from "./instinct";

export const horizons = [1,7,30,90,365];
const routines: Record<string,Activity[]> = {
  quiet: ["gentle","explore","gentle","gentle"],
  active: ["play","explore","rhythm","play"],
};

export function fixture(seed:number) {
  let cursor = 0;
  const genome = generateRandomGenome(() => sampleMath(seed,cursor++));
  return { genome, signature: companionSignature(genome), personality:decodeGenome(genome).personality };
}

function distance(a:string[], b:string[]) {
  return a.filter((value,i)=>value!==b[i]).length;
}
export function experiment(seed:number, motif=true, swap=false) {
  const { genome, signature, personality } = fixture(seed);
  const routinesByPet = [routines.quiet, routines.active, routines.quiet];
  const pets = routinesByPet.map(()=>({memory:{...blank}, last:start, previousProbe:[] as string[]}));
  const trace: string[] = ["day,turn,pet,stimulus,intent,expression,direction,duration,affinities_rhythm_gentle_explore_play_garden"];
  const results: Array<{day:number; probes:ReturnType<typeof measure>[]; divergence:number; control:number; cueGap:number}> = [];
  for(let day=1;day<=365;day++) {
    for(let slot=0;slot<4;slot++) {
      const index=(day-1)*4+slot;
      const place=habitat(signature.seed, 8+slot*4, Math.floor((day-1)/31), slot===2);
      pets.forEach((pet,k)=>{
        const activity = swap && k===1 && day>30 ? routines.quiet[slot] : routinesByPet[k][slot];
        pet.memory = learn(pet.memory,activity,place.garden);
        pet.last = decide(pet.last,{ signature,personality,memory:pet.memory,index,mode:"playful",
          energy:[85,74,61,35][slot],mood:70,resting:false,evolution:"GENETICS",recent:activity,place },motif);
        const m = pet.last;
        trace.push([day,slot,"ABC"[k],activity,m.intent,m.expression,m.direction,m.duration,
          Object.values(pet.memory).join("/")].join(","));
      });
    }
    if(!horizons.includes(day)) continue;
    // Identical neutral probe. Only learned values carry over, no recent cue or carry-over drive.
    const probes=pets.map((p,k)=>{
      const values = probe(signature,personality,p.memory,motif);
      const intents = values.map(v=>v.intent);
      const drift = p.previousProbe.length ? distance(p.previousProbe,intents) : null;
      p.previousProbe=intents;
      values.forEach((m,i)=>trace.push([day,i,"ABC"[k],"probe",m.intent,m.expression,m.direction,m.duration,
        Object.values(p.memory).join("/")].join(",")));
      return measure(values,intents,drift,p.memory);
    });
    results.push({day, probes, divergence:distance(probes[0].intents,probes[1].intents),
      control:distance(probes[0].intents,probes[2].intents), cueGap:distance(probes[0].cues,probes[1].cues)});
  }
  return {genome,results,trace:trace.join("\n")};
}

function probe(signature:ReturnType<typeof companionSignature>,personality:ReturnType<typeof decodeGenome>["personality"],
  memory:Affinities,motif:boolean) {
  let last:Instinct=start;
  return Array.from({length:120},(_,index)=>{
    last=decide(last,{signature,personality,memory,mode:"playful",index,energy:75,mood:70,
      resting:false,evolution:"GENETICS",recent:null,place:habitat(signature.seed,12,0,false)},motif);
    return last;
  });
}

function measure(values: Instinct[], intents: Instinct["intent"][], drift: number | null, memory: Affinities) {
      return { intents, drift, favourite:favourite(memory), memory:memory, bytes:JSON.stringify(memory).length,
        distinct:new Set(values.map(v=>v.expression)).size, play:intents.filter(v=>v==="play").length,
        distinctDurations:new Set(values.map(v=>v.duration)).size,
        repeat60:values.slice(60).filter((v,i)=>values[i].direction===v.direction).length,
        cues:values.map(v=>v.expression) };
}
