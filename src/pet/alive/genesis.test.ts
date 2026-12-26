import { afterEach, expect, it, vi } from "vitest";
import { getExpression } from "@/lib/expressions/studio";
import { chooseWeighted, createMathSignature, sampleMath } from "@/lib/moss60/living/core";
import { createDirector, idleExpression } from "./director";
import { activities, blank, favourite, habitat, initial, learn, nextMoment, rituals, type Activity } from "./genesis";
import { decode, habitStore } from "./habits";

const signature = createMathSignature();
const personality = { curiosity: 64, playfulness: 72, energy: 75, affection: 60 };
const base = {
  personality, signature, energy: 70, mood: 65, memory: blank,
  evolution: "GENETICS", place: habitat(signature.seed, 12, 0, false),
  mode: "playful" as const, recent: null, resting: false, index: 0,
};

function train(activity: Activity) {
  return Array.from({length: 8}).reduce<typeof blank>(m => learn(m, activity, false), blank);
}
function replay(memory = blank, sig = signature, steps = 120) {
  let moment = initial;
  return Array.from({length: steps}, (_, index) => {
    moment = nextMoment(moment, { ...base, signature: sig, index, memory });
    return moment;
  });
}
it("replays exactly and separates identical genomes by preference without editing traits", () => {
  const prior = JSON.stringify(base);
  for (const key of activities) {
    expect(favourite(learn(blank, key, true))).toBeNull();
    expect(favourite(train(key))).toBe(key);
    for (const id of Object.values(rituals[key])) expect(getExpression(id)).toBeDefined();
  }
  expect(favourite({ ...blank, gentle: 9, play: 9 })).toBeNull();
  const quiet = replay(train("gentle"));
  const playful = replay(train("play"));
  expect(quiet).toEqual(replay(train("gentle")));
  expect(quiet.filter(m => m.mood === "playing").length).toBeLessThan(playful.filter(m => m.mood === "playing").length);
  expect(JSON.stringify(base)).toBe(prior);
});

it("rests before playing, wakes gently and respects calm, maturity and seasonal light", () => {
  const sleeping = nextMoment(initial, { ...base, recent: "play", mode: "dance", resting: true });
  expect(sleeping.mood).toBe("resting");
  expect(nextMoment(sleeping, base).expression).toBe("waking");
  const play = nextMoment(initial, { ...base, recent: "play" });
  expect(nextMoment(play, base).mood).toBe("settling");
  expect(nextMoment(initial, { ...base, mode: "calm", recent: "play" }).mood).toBe("settling");
  expect(nextMoment(initial, { ...base, evolution: "SPECIATION", recent: "play" }).duration).toBeGreaterThan(play.duration);
  expect(habitat(1, 0, 11, false)).toMatchObject({light:"moonlight", season:0});
  expect(habitat(1, 7, 6, false)).toMatchObject({light:"gold", season:2});
  expect(habitat(1, 12, 6, true).light).toBe("moonlight");
});

it("bounds 100,000 accepted turns over 20 signatures, without missing or adjacent duplicate cues", () => {
  const ids = new Set<string>();
  let maxBytes = 0;
  for (let seed = 0; seed < 20; seed++) {
    const sig = createMathSignature({ red: String(seed).repeat(60) });
    let last = initial;
    let memory = blank;
    for (let i = 0; i < 5000; i++) {
      const activity = activities[Math.floor(sampleMath(seed, i) * 4)];
      const place = habitat(sig.seed, i % 24, Math.floor(i / 24) % 12, i % 9 < 4);
      if (i % 3 === 0) memory = learn(memory, activity, place.garden);
      const energy = Math.floor(sampleMath(seed + 1, i) * 101);
      const next = nextMoment(last, { ...base, signature: sig, index: i, memory, energy, place,
        mode: i % 7 === 0 ? "dance" : i % 5 === 0 ? "calm" : "playful", recent: i % 3 === 0 ? activity : null });
      if (next.expression === last.expression || (energy < 40) !== (next.mood === "resting") ||
        !Number.isFinite(next.intensity) || next.duration <= 0) throw Error("invalid turn " + seed + "/" + i);
      ids.add(next.expression);
      const raw = JSON.stringify(memory);
      if (!decode(raw).memory) throw Error("bad memory");
      maxBytes = Math.max(maxBytes, raw.length);
      last = next;
    }
  }
  for (const id of ids) expect(getExpression(id), id).toBeDefined();
  expect(maxBytes).toBeLessThanOrEqual(128);
  if (process.env.GENESIS_TRACE) console.log({ maxBytes, catalogue: ids.size });
}, 20000);

it("compares a 60-turn motif with conventional seeded directions and neutral activity weights", () => {
  const traces = [train("gentle"), train("play")].map(memory => replay(memory, signature, 1200));
  const conventional = replay(blank, { ...signature, behaviourWeights: [5.5,5.5,5.5,5.5] }, 1200)
    .map((m,i) => ({ ...m, direction: sampleMath(signature.seed + 1, i) < .5 ? -1 : 1 }));
  const moss = replay(blank, signature, 1200);
  const before = moss.map((_,i) => idleExpression(81, 4*i + chooseWeighted(signature.behaviourWeights,
    sampleMath(signature.seed,i)), "playful", false, personality.curiosity));
  const stats = (trace: typeof conventional) => ({
    match60: trace.slice(60).filter((m,i) => m.direction === trace[i].direction).length,
    distinct: new Set(trace.map(m => m.expression)).size,
    playing: trace.filter(m => m.mood === "playing").length,
    first: trace.slice(0,8).map(m => m.expression).join(" "),
  });
  expect(stats(moss).match60).toBe(1140);
  expect(new Set(moss.map(m => m.direction)).size).toBe(2);
  if (process.env.GENESIS_TRACE) console.log({ before: before.slice(0,8).join(" "),
    repeatsBefore: before.slice(1).filter((id,i) => id === before[i]).length,
    repeatsAfter: moss.slice(1).filter((m,i) => m.expression === moss[i].expression).length,
    moss: stats(moss), conventional: stats(conventional), gentle: stats(traces[0]), play: stats(traces[1]) });
});

it("does not learn from blocked, paused, recording, ambient or directed cues", () => {
  const onActivity = vi.fn();
  let blocked = true;
  const d = createDirector({ onActivity, blocked: () => blocked, reduced: () => false,
    form: "geometry", seed: 1, personality: { ...personality, social: 50, loyalty: 50, independence: 0,
      discipline: 0, temperament: "", quirks: [] }, learnedReply: () => "hug",
    clock: { now: () => 0, request: () => 1, cancel: () => {} } });
  const stroke = { kind:"stroke" as const, intensity:1, direction:1 as const };
  d.gesture(stroke);
  blocked = false;
  d.setPaused(true);
  d.experience("play");
  d.setPaused(false);
  d.startTake();
  d.gesture(stroke);
  expect(d.finishTake()?.cues[0].expressionId).not.toBe("hug");
  d.stop();
  d.play("sleepy", {source:"ambient"});
  d.play("peace", {source:"directed"});
  d.gesture(stroke);
  expect(onActivity).not.toHaveBeenCalled();
  d.stop();
  d.gesture(stroke);
  expect(onActivity).toHaveBeenCalledWith("gentle");
});

it("rejects corrupt, out-of-range, oversize and unknown data", () => {
  for (const raw of ["{", "null", "0".repeat(129), "[]", ...[{play:13},{play:-1},{garden:-7},
    {rhythm:1.1},{explore:"2"},{history:[]}].map(o => JSON.stringify({...blank,...o}))])
    expect(decode(raw).error).toBeTruthy();
});

afterEach(() => vi.unstubAllGlobals());
it("reads inside the lock, honours erase and survives interrupted storage writes", async () => {
  const data = new Map<string,string>();
  let fail = false;
  vi.stubGlobal("localStorage", {
    getItem: (k:string) => data.get(k) ?? null, removeItem: (k:string) => data.delete(k),
    setItem(k:string, v:string) { if (fail) throw Error("quota"); data.set(k,v); },
  });
  vi.stubGlobal("navigator", { locks: { request: async (_: string, task: () => void) => task() } });
  const a = habitStore("test"), b = habitStore("test");
  await a.change("enable");
  await b.change("enable");
  const action = {activity:"gentle" as const, garden:false};
  await a.change(action);
  await b.change(action);
  expect(b.read().memory?.gentle).toBe(6);
  fail = true;
  await a.change(action);
  expect(a.read().error).toBeTruthy();
  expect(decode([...data.values()][0]).memory?.gentle).toBe(6);
  await a.change("erase");
  await b.change(action);
  expect(data.size).toBe(0);
  expect(b.read().memory).toBeNull();
});

it("keeps the last saved habits visible after a failed update and allows retry", async () => {
  let raw=JSON.stringify({...blank,play:6});
  let full=true;
  vi.stubGlobal("localStorage",{
    getItem:()=>raw, setItem:(_:string,v:string)=>{if(full)throw Error("quota");raw=v;},
  });
  vi.stubGlobal("navigator",{locks:{request:async(_:string,task:()=>void)=>task()}});
  const store=habitStore("synthetic");
  await store.change("enable");
  await store.change({activity:"play",garden:false});
  expect(store.read().error).toBeTruthy();
  expect(store.read().memory?.play).toBe(6);
  full=false;
  await store.change({activity:"play",garden:false});
  expect(store.read().memory?.play).toBe(9);
  expect(store.read().error).toBe("");
});
