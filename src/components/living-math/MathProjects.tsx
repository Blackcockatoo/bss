"use client";

import { DraftingCompass, Compass, FolderOpen, Grid3X3, Music2, Orbit, PawPrint, Printer, Save } from "lucide-react";
import { useState } from "react";
import { BridgePictureGuide } from "@/components/living-habitats/BridgePictures";
import { ReadAloud } from "@/components/ReadAloud";
import { rememberMath } from "@/lib/moss60/living/memory";
import { MATH_PROJECTS, modelProject, validProjectValues, type MathProject, type ProjectValues } from "@/lib/moss60/living/projects";
import { CREEK_PATH, readHabitat, updateHabitat } from "@/lib/moss60/living/habitat";
import { HearWave } from "./HearWave";
import styles from "./mathProjects.module.css";
import { companionSignature } from "@/lib/moss60/living/creature";

const options = Object.keys(MATH_PROJECTS) as MathProject[];
const projectIcons = { habitat: Grid3X3, bridge: DraftingCompass, orbit: Orbit, artwork: Compass, melody: Music2, motion: PawPrint };
const button = "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-teal-500/45 bg-slate-950 px-3 py-2 text-sm font-semibold text-slate-50 hover:border-teal-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-200 disabled:opacity-50";
const storageKey = (petId: string, id: MathProject) => `metapet:math-project:v1:${petId}:${id}`;

export function MathProjects({ petId, initial = "habitat" }: { petId: string | null; initial?: MathProject }) {
  const [selected, select] = useState<MathProject>(initial);
  return <section id="math-projects" className="rounded-3xl border border-teal-400/35 bg-slate-950/80 p-4 sm:p-6 print:border-0 print:bg-white print:text-black">
    <h2 className="text-2xl font-bold">Build with mathematics</h2>
    <div aria-label="Mathematics projects" className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 print:hidden">
      {options.map(id => {
        const Icon = projectIcons[id];
        return <button type="button" className={button} key={id} aria-pressed={selected === id} onClick={() => select(id)}>
          <Icon size={19} className="shrink-0 text-teal-200" aria-hidden="true" />{MATH_PROJECTS[id].name}
        </button>;
      })}
    </div>
    <ProjectBench key={`${petId}:${selected}`} id={selected} petId={petId} openPlacedBridge={initial === "bridge"} />
  </section>;
}

function ProjectBench({ id, petId, openPlacedBridge }: { id: MathProject; petId: string | null; openPlacedBridge: boolean }) {
  const project = MATH_PROJECTS[id];
  const [values, setValues] = useState<ProjectValues>(() =>
    openPlacedBridge && id === "bridge" && petId ? readHabitat(petId).bridge ?? [...project.initial] : [...project.initial]
  );
  const [status, setStatus] = useState("");
  const model = modelProject(id, values);
  const min = "min" in project ? project.min : [1, 1, 1];

  function change(index: number, delta: number) {
    setValues(current => current.map((n, i) => i === index ? Math.min(project.max[i], Math.max(min[i], n + delta)) : n) as ProjectValues);
    setStatus("");
  }
  function save() {
    if (!petId) return;
    try {
      localStorage.setItem(storageKey(petId, id), JSON.stringify(values));
      rememberMath(petId, {
        skill: project.skill, activity: "Project Forge", outcome: "built",
        observation: `${project.name}: ${project.labels.map((label, i) => `${label.toLowerCase()} ${values[i]}`).join(", ")}`,
      });
      setStatus("Design saved on this device.");
    } catch {
      setStatus("This device could not save the design.");
    }
  }
  function reopen() {
    if (!petId) return;
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey(petId, id)) ?? "null");
      if (validProjectValues(stored, id)) {
        setValues(stored);
        setStatus("Saved design opened.");
      } else setStatus("Save a design here to open it again.");
    } catch {
      setStatus("This device could not open the saved design.");
    }
  }
  function placeBridge() {
    if (!petId) return;
    if (updateHabitat(petId, { type: "place", bridge: values })) window.location.assign(CREEK_PATH);
    else setStatus("This device could not place the bridge.");
  }
  function print() {
    document.documentElement.classList.add(styles.printing);
    try { window.print(); } finally { document.documentElement.classList.remove(styles.printing); }
  }
  return <article className={`${styles.printRecord} grid items-start gap-4 md:grid-cols-2`}>
    <div>
      <h3 className="text-xl font-semibold text-teal-100">{project.name}</h3>
      <p className="mt-2 max-w-[52ch]">{project.prompt}</p>
      <div className="mt-2 print:hidden"><ReadAloud text={project.prompt + " " + project.learn} className={button} /></div>
      <div className="mt-3 space-y-2">
        {project.labels.map((label, i) => <div key={label} className="flex items-center gap-2">
          <button className={`${button} print:hidden`} type="button" aria-label={`Decrease ${label}`} disabled={values[i] <= min[i]} onClick={() => change(i, -1)}>−</button>
          <span className="min-w-28">{label} <strong>{values[i]}</strong></span>
          <button className={`${button} print:hidden`} type="button" aria-label={`Increase ${label}`} disabled={values[i] >= project.max[i]} onClick={() => change(i, 1)}>+</button>
        </div>)}
      </div>
      <details className="mt-4 print:hidden">
        <summary className="min-h-11 cursor-pointer text-teal-200">{id === "bridge" ? "Bridge picture guide" : "How the model works"}</summary>
        {id === "bridge" ? <BridgePictureGuide /> : <p>{project.learn}</p>}
      </details>
    </div>
    <div>
      <svg viewBox="0 0 300 172" className="w-full rounded-xl border border-slate-600 bg-slate-900 print:bg-white" role="img" aria-label={model.status}>
        {model.paths.map((path, i) => <polyline key={i} points={path.map(p => `${p.x},${p.y}`).join(" ")}
          fill={id === "habitat" ? "#175f61" : "none"} stroke={["#5eead4", "#c4b5fd", "#fbbf24"][id === "habitat" ? Math.round((path[0].y - 57) / 34) : i % 3]} strokeWidth={id === "habitat" ? 1.4 : 2.5} />)}
        {model.dots.map((point, i) => <circle key={i} cx={point.x} cy={point.y} r={id === "bridge" ? 3 : 5} fill={i === 0 ? "#fbbf24" : "#e2e8f0"} />)}
      </svg>
      <p aria-live="polite" className="my-3 min-h-12 text-sm text-teal-100">{model.status}</p>
      <div className="flex flex-wrap gap-2 print:hidden">
        {id === "melody" && <HearWave first={values[0]} second={values[1]} signature={companionSignature()} className={button} mix={values[2] / 8} />}
        {id === "bridge" && <button className={button} type="button" disabled={!petId} onClick={placeBridge}><PawPrint size={17} aria-hidden="true" />Place at the creek</button>}
        <button className={button} type="button" disabled={!petId} onClick={save}><Save size={17} aria-hidden="true" />Save design</button>
        <button className={button} type="button" disabled={!petId} onClick={reopen}><FolderOpen size={17} aria-hidden="true" />Open saved design</button>
        <button className={button} type="button" onClick={print}><Printer size={17} aria-hidden="true" />Print project</button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm">{status}</p>
    </div>
  </article>;
}
