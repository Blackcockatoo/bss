"use client";

import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Beaker, BookOpen, ChevronDown, Download, RotateCcw } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ReadAloud } from "@/components/ReadAloud";
import { chooseWeighted, isPrime, sampleMath } from "@/lib/moss60/living/core";
import { companionSignature } from "@/lib/moss60/living/creature";
import { COMPETENCIES, exportMathRecord, practiceLevel, readMathMemory, rememberMath, relatedCurriculum, suggestPractice, type Competency, type EvidenceInput } from "@/lib/moss60/living/memory";
import { CHALLENGE_WORLDS, coordinateTarget, crystalDen, fractionOrder, isPuzzleWorld, WORLDS, type PuzzleWorld, type WorldId } from "@/lib/moss60/living/worlds";
import { usePetRegistryStore } from "@/lib/registry/runtime";
import { useStore } from "@/lib/store";
import { HearWave } from "./HearWave";
import { PuzzleStage } from "./PuzzleStage";
import { WorldStage } from "./WorldStage";
import styles from "./worldLab.module.css";

const worlds = Object.fromEntries(WORLDS.map(world => [world.id, world])) as Record<WorldId, (typeof WORLDS)[number]>;
const button = "min-h-11 rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 font-semibold text-slate-100 hover:border-teal-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-200 disabled:opacity-50";

function Stepper({ label, value, min, max, set, step = 1 }: {
  label: string; value: number; min: number; max: number; set: (n: number) => void; step?: number;
}) {
  return <div className={styles.stepper} role="group" aria-label={label}>
    <button className={button} aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => set(Math.max(min, value - step))}>−</button>
    <span>{label} <b className="tabular-nums text-teal-200">{value}</b></span>
    <button className={button} aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => set(Math.min(max, value + step))}>+</button>
  </div>;
}

function downloadRecord(events: ReturnType<typeof readMathMemory>) {
  const url = URL.createObjectURL(new Blob([exportMathRecord(events)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "metapet-maths-evidence.json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function WorldLab({ initial }: { initial: WorldId }) {
  const record = usePetRegistryStore(state => state.activeRecord);
  const genome = useStore(state => state.genome);
  const [id, setId] = useState<WorldId>(initial);
  const [showRecord, setShowRecord] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [revision, setRevision] = useState(0);
  const [reset, setReset] = useState(0);
  const petId = record?.petId ?? null;
  const signature = companionSignature(record?.genome ?? genome);
  const world = worlds[id];
  function choose(id: WorldId) {
    setId(id);
    setShowRecord(false);
  }
  function remember(input: EvidenceInput) {
    const saved = rememberMath(petId, input);
    if (saved) setRevision(value => value + 1);
    return saved;
  }
  return <main className={styles.lab}>
    <header className={styles.header}>
      <Link href="/pet" className={styles.back} aria-label="Back to companion"><ArrowLeft size={19} /></Link>
      <div className="min-w-0">
        <p className={styles.overline}><Beaker size={13} aria-hidden="true" /> Living Mathematics</p>
        <h1>Mathematical World Lab</h1>
      </div>
      <button className={styles.back} aria-label={showRecord ? "Back to the lab" : "Open learning record"} title="Learning record" aria-pressed={showRecord} onClick={() => setShowRecord(open => !open)}><BookOpen size={19} /></button>
    </header>

    <div className={styles.workspace}>
      <aside className={styles.dock} aria-label="Lab tools">
        <label className={styles.picker}>
          <span className="sr-only">Choose a laboratory</span>
          <select value={id} onChange={event => choose(event.target.value as WorldId)}>
            <optgroup label="Laboratories">{WORLDS.slice(0, 10).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</optgroup>
            <optgroup label="Games">{WORLDS.slice(10).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</optgroup>
          </select>
          <ChevronDown size={17} aria-hidden="true" />
        </label>
        <div className={styles.worldList}>
          {WORLDS.slice(0, 10).map(item => <button key={item.id} aria-pressed={!showRecord && id === item.id} onClick={() => choose(item.id)}>{item.name}</button>)}
          <label className={styles.gamesPicker}>
            <span className="sr-only">Choose a game</span>
            <select value={WORLDS.slice(10).some(item => item.id === id) ? id : ""} onChange={event => choose(event.target.value as WorldId)}>
              <option value="" disabled>Games</option>
              {WORLDS.slice(10).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        </div>
      </aside>
      {showRecord ? <LearningRecord key={`${petId}:${revision}`} petId={petId} onPractice={next => { setId(next); setShowRecord(false); }} /> :
        <Experiment key={`${petId}:${signature.seed}:${world.id}:${reset}`} world={world} signature={signature} petId={petId} remember={remember}
          help={showHelp} toggleHelp={() => setShowHelp(open => !open)} reset={() => setReset(value => value + 1)} />}
    </div>
  </main>;
}

function LearningRecord({ petId, onPractice }: { petId: string | null; onPractice: (world: WorldId) => void }) {
  const [events] = useState(() => readMathMemory(petId));
  const [openedAt] = useState(() => Date.now());
  const suggestion = suggestPractice(events.filter(event => CHALLENGE_WORLDS[event.skill]), openedAt);
  const next = suggestion ? CHALLENGE_WORLDS[suggestion] : undefined;
  const observed = (Object.keys(COMPETENCIES) as Competency[]).filter(skill => events.some(event => event.skill === skill));
  return <section className={styles.record} aria-label="Local learning record">
    <h2 className="text-xl font-bold">Local learning record</h2>
    <p className="text-sm text-slate-300">See experiments, solutions and constructions saved on this device.</p>
    {next && <button className={button} onClick={() => onPractice(next)}>Revisit {worlds[next].name}</button>}
    <div className="flex flex-wrap gap-2 print:hidden">
      <button className={button} disabled={!events.length} onClick={() => downloadRecord(events)}><Download className="mr-2 inline" size={17} aria-hidden="true" />Export maths evidence</button>
      <button className={button} disabled={!events.length} onClick={() => window.print()}>Print record</button>
    </div>
    {!petId && <p>Choose a companion to save a record across sessions.</p>}
    {!observed.length && petId && <p>Your experiments will appear here as you play.</p>}
    {observed.map(skill => {
      const competency = COMPETENCIES[skill];
      const matching = events.filter(event => event.skill === skill);
      const connected = competency.requires.map(previous => COMPETENCIES[previous].name).join(", ");
      return <article key={skill} className="rounded-xl border border-slate-700 p-3">
        <h3 className="font-semibold text-teal-200">{competency.name}</h3>
        <p className="text-sm text-slate-300">{competency.strand} · {matching.length} observations{connected && ` · Connects to ${connected}`}</p>
        <ul className="mt-2 list-disc pl-5 text-sm">{matching.slice(-3).reverse().map((event, i) => <li key={i}>{event.activity} · {event.observation}{relatedCurriculum(event.activity) && ` · ${relatedCurriculum(event.activity)}`}</li>)}</ul>
      </article>;
    })}
  </section>;
}

type Signature = ReturnType<typeof companionSignature>;
const defaults: Record<Exclude<WorldId, PuzzleWorld>, [number, number]> = {
  garden: [3, 0], harmonics: [2, 0], chance: [1, 0], gravity: [3, 3], recursion: [3, 29],
  coordinates: [0, 0], numbers: [12, 0], logic: [30, 0], ecosystem: [5, 0], observatory: [1, 0],
  fractions: [0, 0], prime: [0, 0],
};
function Experiment({ world, signature, petId, remember, help, toggleHelp, reset }: {
  world: (typeof WORLDS)[number];
  signature: Signature;
  petId: string | null;
  remember: (input: EvidenceInput) => boolean;
  help: boolean;
  toggleHelp: () => void;
  reset: () => void;
}) {
  const id = world.id;
  const [value, setValue] = useState(isPuzzleWorld(id) ? 0 : defaults[id][0]);
  const [second, setSecond] = useState(isPuzzleWorld(id) ? 0 : defaults[id][1]);
  const [heading, setHeading] = useState(12);
  const [reveal, setReveal] = useState(false);
  const [status, setStatus] = useState("");
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [round, setRound] = useState(() => readMathMemory(petId).filter(event => event.activity === world.name && event.outcome === "solved").length);
  const [level, setLevel] = useState(() => practiceLevel(readMathMemory(petId), world.skill));
  const [success, setSuccess] = useState(0);
  const [chances, setChances] = useState([0, 0, 0, 0]);
  const [sampleIndex, setSampleIndex] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const seed = signature.seed;
  const target = coordinateTarget(seed, round, level);
  const { parts, requested } = fractionOrder(seed, round, level);
  const crystals = crystalDen(seed, round, level);
  const state = { value, second, heading, reveal, position, target, chances, parts, selected, crystals };
  const feed = useStore(state => state.feed);

  function log(observation: string, outcome: EvidenceInput["outcome"] = "explored") {
    const saved = remember({ skill: world.skill, activity: world.name, outcome, observation });
    return saved ? " Saved on this device." : "";
  }
  function solve(observation: string) {
    log(observation, "solved");
    setLevel(practiceLevel(readMathMemory(petId), world.skill));
    setRound(round + 1);
    setSuccess(success + 1);
  }
  function move(dx: number, dy: number) {
    const bounds = id === "prime" ? 2 : 2 + level;
    const next = { x: Math.max(-bounds, Math.min(bounds, position.x + dx)), y: Math.max(id === "prime" ? 0 : -bounds, Math.min(id === "prime" ? 1 : bounds, position.y + dy)) };
    if (id === "prime" && next.y === 1 && next.x % 2 === 0) {
      const crystal = crystals[next.x / 2 + 1];
      if (isPrime(crystal)) {
        solve(`Reached prime crystal ${crystal}`);
        setStatus((success + 1) % 3 === 0 ? "Den opened. New crystals ahead!" : `${crystal} is prime. Crystal collected!`);
        setPosition({ x: 0, y: 0 });
        return;
      }
      log(`Tried crystal ${crystal}`);
      setStatus(`${crystal} has other factors. Try another crystal.`);
      setPosition({ ...next, y: 0 });
      return;
    }
    if (id === "coordinates" && next.x === target.x && next.y === target.y) {
      solve(`Reached (${next.x}, ${next.y})`);
      setPosition({ x: 0, y: 0 });
      setStatus(`You reached (${next.x}, ${next.y}). A new point is glowing!`);
      return;
    }
    setPosition(next);
  }
  function serve() {
    if (selected.length !== requested) {
      log(`Served ${selected.length}/${parts} for an order of ${requested}/${parts}`);
      setStatus("Count the pieces in your order, then adjust your plate.");
      return;
    }
    solve(`Served ${requested}/${parts} of a fruit`);
    if (petId) feed();
    setSelected([]);
    setStatus(`You served ${requested}/${parts}. A new order is ready!`);
  }
  function sample(count: number) {
    const weights = [value, 2, 2, 1];
    const next = [...chances];
    for (let i = 0; i < count; i++) next[chooseWeighted(weights, sampleMath(seed, sampleIndex + i))]++;
    setChances(next);
    setSampleIndex(sampleIndex + count);
    setStatus(`${next.reduce((sum, n) => sum + n, 0)} seeds released. Mint has a ${value} in ${value + 5} chance.`);
  }
  function selectSlice(i: number) {
    setSelected(selected.includes(i) ? selected.filter(index => index !== i) : [...selected, i]);
  }

  const steppers = {
    garden: <><Stepper label="Rings" value={value} min={1} max={18} set={setValue} /><button className={button} onClick={() => setStatus(`Garden recorded.${log(`${value} outer rings with one centre ring`, "built")}`)}>Keep pattern</button></>,
    harmonics: <><Stepper label="Frequency" value={value} min={1} max={9} set={setValue} /><Stepper label="Second wave" value={second} min={0} max={7} set={setSecond} /><HearWave first={value} second={second} signature={signature} className={button} /></>,
    chance: <><Stepper label="Mint weight" value={value} min={1} max={8} set={next => { setValue(next); setChances([0, 0, 0, 0]); setStatus(""); }} /><button className={button} onClick={() => sample(1)}>Release 1</button><button className={button} onClick={() => sample(25)}>Release 25</button></>,
    gravity: <><Stepper label="Angle" value={heading} min={-60} max={80} step={5} set={next => { setHeading(next); setReveal(false); }} /><Stepper label="Pull" value={value} min={1} max={7} set={next => { setValue(next); setReveal(false); }} /><Stepper label="Speed" value={second} min={1} max={6} set={next => { setSecond(next); setReveal(false); }} /><button className={button} onClick={() => { setReveal(true); setStatus(`Launched at ${heading}° with pull ${value} and speed ${second}.${log(`Launched at ${heading} degrees, pull ${value}, speed ${second}`)}`); }}>Launch seed</button></>,
    recursion: <><Stepper label="Layers" value={value} min={1} max={7} set={setValue} /><Stepper label="Spread" value={second} min={14} max={59} step={5} set={setSecond} /></>,
    numbers: <Stepper label="Number" value={value} min={2} max={90} set={setValue} />,
    logic: <><Stepper label="Rule" value={value} min={0} max={255} set={setValue} /><button className={button} aria-pressed={!!second} onClick={() => setSecond(second ? 0 : 1)}>{second ? "Use one starting cell" : "Use companion pattern"}</button></>,
    ecosystem: <Stepper label="Resources" value={value} min={1} max={10} set={setValue} />,
    observatory: <Stepper label="Position" value={value} min={1} max={60} set={setValue} />,
    fractions: <><button className={button} disabled={selected.length >= parts} onClick={() => selectSlice(Array.from({ length: parts }, (_, i) => i).find(i => !selected.includes(i))!)}>Add slice</button><button className={button} disabled={!selected.length} onClick={() => setSelected(selected.slice(0, -1))}>Remove slice</button><button className={button} disabled={!selected.length} onClick={serve}>Serve {selected.length}/{parts}</button></>,
    coordinates: null, prime: null,
  } satisfies Record<Exclude<WorldId, PuzzleWorld>, ReactNode>;
  const directionButtons = [
    { x: -1, y: 0, name: "Left", Icon: ArrowLeft }, { x: 0, y: 1, name: "Up", Icon: ArrowUp },
    { x: 0, y: -1, name: "Down", Icon: ArrowDown }, { x: 1, y: 0, name: "Right", Icon: ArrowRight },
  ];
  const observations: Partial<Record<WorldId, string>> = {
    harmonics: `Compared frequencies ${value} and ${second}`, chance: `Released ${chances.reduce((sum, count) => sum + count, 0)} seeds at mint weight ${value}`,
    recursion: `Grew ${2 ** value - 1} segments across ${value} layers`, numbers: `Inspected the factors of ${value}`,
    logic: `Generated cellular automaton rule ${value}`, ecosystem: `Ran 10 seasons with resource level ${value}`,
    observatory: `Inspected strand position ${value}`,
  };

  return <section className={styles.experiment} aria-label={world.name}>
    <div className={styles.experimentHead}>
      <div><h2>{world.name}</h2><p>{world.instruction}</p></div>
      <button className={styles.back} onClick={reset} aria-label="Reset experiment" title="Reset experiment"><RotateCcw size={17} /></button>
    </div>
    {isPuzzleWorld(id) ? <PuzzleStage id={id} seed={seed} signature={signature} round={round} level={level}
      button={button} result={(correct, observation, feedback) => {
        if (correct) solve(observation);
        else log(observation);
        setStatus(feedback);
      }} success={success} /> : <>
    <div className={styles.canvas}>
      <WorldStage id={id} state={state} signature={signature} onSlice={selectSlice} />
      <div className={styles.caption}>
        {id === "fractions" && <>Order <strong>{requested}/{parts}</strong><span>Plate {selected.length}/{parts}</span></>}
        {id === "coordinates" && <>Target <strong>({target.x}, {target.y})</strong><span>You ({position.x}, {position.y})</span></>}
        {id === "prime" && <>Crystals <strong>{success % 3}/3</strong><span>Den {1 + Math.floor(success / 3)} · {crystals.join(" / ")}</span></>}
        {id === "recursion" && <>{2 ** value - 1} segments</>}
        {id === "garden" && <>{value + 1} circles{value === 6 && " · Seed of Life"}{value === 18 && " · Flower of Life"}</>}
      </div>
    </div>
    <div className={styles.controls}>
      {steppers[id] ?? directionButtons.map(({ x, y, name, Icon }) => <button key={name} className={button} aria-label={`Move ${name.toLowerCase()}`} onClick={() => move(x, y)}><Icon size={20} aria-hidden="true" /></button>)}
      {observations[id] && <button className={button} disabled={id === "chance" && !chances.some(Boolean)} onClick={() => setStatus(`Observation recorded.${log(observations[id]!)}`)}>Record</button>}
    </div>
    </>}
    <div className={styles.feedback}>
      <p role="status">{status}</p>
      <button className="min-h-11 shrink-0 text-sm font-semibold text-teal-200 underline underline-offset-4" aria-expanded={help} onClick={toggleHelp}>How it works</button>
    </div>
    {help && <aside className={styles.explanation}>
      <p>{world.concept}</p><ReadAloud text={world.concept} className={button} />
      {id === "observatory" && <Link href="/app/moss60-lab" className="text-sm text-teal-200 underline">Open advanced Observatory</Link>}
    </aside>}
  </section>;
}
