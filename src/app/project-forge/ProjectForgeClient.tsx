"use client";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronRight,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  FlaskConical,
  FolderOpen,
  Minus,
  Music2,
  Play,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Square,
} from "lucide-react";
import { MathProjects } from "@/components/living-math/MathProjects";
import { ReadAloud } from "@/components/ReadAloud";
import { forgeActivities } from "./forgeActivities";
import styles from "./projectForge.module.css";
import {
  ForgeResultDetails,
  ForgeRobotRoute,
} from "@/components/ForgeResultDetails";
import { useEffect, useRef, useState } from "react";
import { usePetRegistryStore, getPetRepository } from "@/lib/registry";
import {
  exportForgePetBundle,
  importForgePetBundle,
  MAX_PET_BUNDLE_BYTES,
} from "@/lib/tools/petBundle";
import { FORGE_TOOLS, type ForgeToolId } from "@/lib/tools/registry";
import {
  DEFAULT_INPUT,
  runActivity,
  validInput,
  type ActivityInput,
  type Project,
  type Spark,
} from "@/lib/tools/activities";
import { useForgeLearningStore } from "@/lib/tools/learningStore";
import {
  exportForge,
  parseForge,
  MAX_FORGE_BACKUP_BYTES,
} from "@/lib/tools/forgePersistence";
import { parseNumberList } from "@/lib/tools/numberList";
import { rememberMath, type Competency } from "@/lib/moss60/living/memory";
import { useForgeAudio } from "@/lib/tools/useForgeAudio";
const control =
  "min-h-11 w-full rounded-lg border border-slate-500 bg-slate-950 p-3 text-white";
const button =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-teal-300/45 bg-slate-950/55 px-4 py-2 font-semibold hover:border-teal-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200 disabled:opacity-40";
const projectSkills: Partial<Record<ForgeToolId, Competency>> = {
  "pattern-forge": "patterns",
  "sound-studio": "functions",
  "discovery-lab": "measurement",
  "maker-bench": "geometry",
};

type DropTry = { height: number; gravity: number; seconds: number };

const stepIcons = {
  forward: ArrowUp,
  left: CornerUpLeft,
  right: CornerUpRight,
};
const stepLabels = {
  forward: "Go forward",
  left: "Turn left",
  right: "Turn right",
};
function download(name: string, body: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function ProjectForgeClient({ startWithBridge = false }: { startWithBridge?: boolean } = {}) {
  const petId = usePetRegistryStore((s) => s.activeRecord?.petId ?? null);
  // Remount editor per identity: no text or draft leaks when switching pets.
  return <ForgeEditor key={petId ?? "unregistered"} petId={petId} startWithBridge={startWithBridge} />;
}
function ForgeEditor({ petId, startWithBridge }: { petId: string | null; startWithBridge: boolean }) {
  const store = useForgeLearningStore();
  const editorGeneration = useRef(0);
  useEffect(
    () => () => {
      editorGeneration.current++;
    },
    [],
  );
  const record = usePetRegistryStore((s) => s.activeRecord);
  const hydrate = store.hydrate;
  const [toolId, setTool] = useState<ForgeToolId>("pattern-forge");
  const [input, setInput] = useState<ActivityInput>(() => ({
    ...structuredClone(DEFAULT_INPUT),
    title: "",
  }));
  const [sequenceText, setSequenceText] = useState(
    DEFAULT_INPUT.sequence.join(", "),
  );
  const [rhythmText, setRhythmText] = useState(
    (DEFAULT_INPUT.rhythm ?? [1]).join(", "),
  );
  const [spark, setSpark] = useState<Spark>({
    spot: "",
    prediction: "",
    reflection: "",
  });
  const [editing, setEditing] = useState<Project | null>(null);
  const [result, setResult] = useState<ReturnType<typeof runActivity> | null>(
    null,
  );
  const [message, setMessage] = useState("");
  const { playing, play, stop } = useForgeAudio();
  const [lastDrop, setLastDrop] = useState<DropTry | null>(null);
  const [previousDrop, setPreviousDrop] = useState<DropTry | null>(null);
  const [drop, setDrop] = useState(0);
  const [saving, setSaving] = useState(false);
  const activityHeading = useRef<HTMLHeadingElement>(null);
  const projectNotes = useRef<HTMLDetailsElement>(null);
  const resultHeading = useRef<HTMLParagraphElement>(null);
  const activity = forgeActivities[toolId];
  const tool = FORGE_TOOLS[toolId];
  const memory = store.memory?.petId === petId ? store.memory : null;
  const sequenceValid = parseNumberList(sequenceText, "sequence") !== null;
  const rhythmValid = parseNumberList(rhythmText, "rhythm") !== null;
  const draftValid =
    validInput(input) &&
    ((toolId !== "pattern-forge" && toolId !== "sound-studio") ||
      (sequenceValid && (toolId !== "sound-studio" || rhythmValid)));
  useEffect(() => {
    if (petId) void hydrate(petId);
  }, [petId, hydrate]);
  const change = (patch: Partial<ActivityInput>) => {
    if (playing) stop();
    setMessage("");
    if (patch.sequence) setSequenceText(patch.sequence.join(", "));
    if (patch.rhythm) setRhythmText(patch.rhythm.join(", "));
    setInput({ ...input, ...patch });
    setResult(null);
  };
  const select = (id: ForgeToolId) => {
    stop();
    editorGeneration.current++;
    const next = {
      ...structuredClone(DEFAULT_INPUT),
      ...structuredClone(forgeActivities[id].first),
      title: "",
    };
    setInput(next);
    setSequenceText(next.sequence.join(", "));
    setRhythmText((next.rhythm ?? [1]).join(", "));
    setSaving(false);
    setDrop(0);
    setSpark({ spot: "", prediction: "", reflection: "" });
    setTool(id);
    setEditing(null);
    setResult(null);
    setLastDrop(null);
    setPreviousDrop(null);
    setMessage("");
    requestAnimationFrame(() => activityHeading.current?.focus());
  };
  const reopen = (p: Project) => {
    stop();
    editorGeneration.current++;
    setTool(p.toolId);
    setInput({ ...structuredClone(p.input), title: p.input.title || p.title });
    setSequenceText(p.input.sequence.join(", "));
    setRhythmText((p.input.rhythm ?? [1]).join(", "));
    setSpark({ ...p.spark });
    setSaving(false);
    setDrop(0);
    setEditing(p);
    setResult(null);
    setLastDrop(null);
    setPreviousDrop(null);
    requestAnimationFrame(() => activityHeading.current?.focus());
    setMessage(
      `Opened revision ${p.revision}. Change, test and save to revise.`,
    );
  };
  const save = async () => {
    if (!result || !draftValid || saving) return;
    setSaving(true);
    const token = editorGeneration.current;
    const now = Date.now();
    const project: Project = {
      version: 1,
      id: editing?.id ?? crypto.randomUUID(),
      toolId,
      title: input.title.trim() || activity.title,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
      revision: (editing?.revision ?? 0) + 1,
      input: structuredClone(input),
      spark: { ...spark },
    };
    try {
      await store.saveProject(project);
      const skill = projectSkills[toolId];
      if (skill) rememberMath(petId, {
        skill, activity: "Project Forge", outcome: "built",
        observation: `Saved ${activity.title}, revision ${project.revision}`,
      });
      if (token !== editorGeneration.current) return;
      setEditing(project);
      setMessage(`Saved revision ${project.revision} on this device.`);
    } catch (e) {
      if (token === editorGeneration.current) setMessage(String(e));
    } finally {
      if (token === editorGeneration.current) setSaving(false);
    }
  };
  const playCurrent = () => {
    const token = editorGeneration.current;
    void play(input.sequence, input.tempo, input.repeats, input.rhythm).catch(
      () => {
        if (token === editorGeneration.current)
          setMessage("Sound is unavailable. You can still save your work.");
      },
    );
  };
  const run = () => {
    try {
      const next = runActivity(toolId, input);
      setResult(next);
      setMessage("");
      if (toolId === "discovery-lab") {
        if (
          lastDrop &&
          (lastDrop.height !== input.height ||
            lastDrop.gravity !== input.gravity)
        ) {
          setPreviousDrop(lastDrop);
        }
        setLastDrop({
          height: input.height,
          gravity: input.gravity,
          seconds: next.values[0],
        });
        setDrop((previous) => previous + 1);
      }
      if (toolId === "sound-studio") playCurrent();
    } catch (e) {
      setMessage(String(e));
    }
  };
  const stopSound = playing && (
    <button className={button} onClick={stop}>
      <Square size={16} aria-hidden="true" /> Stop sound
    </button>
  );
  const runPanel = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={styles.primary}
          disabled={!draftValid || (toolId === "sound-studio" && playing)}
          onClick={run}
        >
          {toolId === "discovery-lab" ? (
            <FlaskConical size={20} aria-hidden="true" />
          ) : toolId === "sound-studio" ? (
            <Music2 size={20} aria-hidden="true" />
          ) : (
            <Play size={20} aria-hidden="true" />
          )}{" "}
          {activity.action}
        </button>
        {toolId === "sound-studio" && stopSound}
      </div>
      {result && (
        <div className={`${styles.result} space-y-3 rounded-xl p-4`}>
          <p
            ref={resultHeading}
            tabIndex={-1}
            role="status"
            className="text-lg font-bold text-teal-100"
          >
            {toolId === "story-workshop"
              ? "Your story is ready."
              : toolId === "maker-bench"
                ? result.values[0] === 2 && result.values[1] === 2
                  ? "Made it to the flag!"
                  : "Try another move to reach the flag."
                : toolId === "discovery-lab" && lastDrop
                  ? `This drop: ${lastDrop.height} m · ${lastDrop.seconds.toFixed(3)} seconds`
                  : toolId === "life-compass"
                    ? `Plan ready · ${result.values[0]} min total`
                    : result.summary}
          </p>
          {toolId === "discovery-lab" && previousDrop && (
            <p className="rounded-xl border border-slate-600 p-3 text-slate-100">
              <strong>Last drop:</strong> {previousDrop.height} m ·{" "}
              {previousDrop.seconds.toFixed(3)} seconds
              {previousDrop.gravity !== input.gravity &&
                ` · gravity ${previousDrop.gravity} m/s²`}
            </p>
          )}
          {toolId === "story-workshop" && (
            <div
              role="group"
              aria-label="Your story"
              className="space-y-3 whitespace-pre-wrap break-words"
            >
              <p>{input.paragraphs[0]}</p>
              <p>{input.paragraphs[input.choice]}</p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={styles.primary}
              disabled={saving || !petId || store.status !== "ready"}
              onClick={() => void save()}
            >
              <Save size={20} aria-hidden="true" />{" "}
              {saving ? "Saving…" : editing ? "Save changes" : "Save project"}
            </button>
            <button
              type="button"
              className={button}
              onClick={() => {
                if (projectNotes.current) {
                  projectNotes.current.open = true;
                  projectNotes.current.querySelector("input")?.focus();
                }
              }}
            >
              Name project
            </button>
          </div>
          <details>
            <summary className="min-h-11 cursor-pointer content-center">
              How does it work?
            </summary>
            {result.writingReview && <ForgeResultDetails result={result} />}
            <p>{result.explanation}</p>
            <p>
              Numbers from this try:{" "}
              {result.values.map((v) => Number(v.toFixed(3))).join(", ")}
            </p>
          </details>
        </div>
      )}
    </div>
  );
  return (
    <main
      className={`${styles.page} min-h-screen px-3 pb-24 pt-4 text-white sm:px-8 sm:pt-7`}
    >
      <div className="mx-auto max-w-6xl space-y-6 sm:space-y-8">
        <div className={styles.topBar}>
          <Link href="/pet" className={button}>
            <ArrowLeft size={18} aria-hidden="true" /> My pet
          </Link>
          <a href="#my-projects" className={button}>
            <FolderOpen size={18} aria-hidden="true" /> My projects
          </a>
        </div>

        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <h1 className={styles.heroTitle}>
              Project <span>Forge</span>
            </h1>
            <p className="max-w-[29ch] text-base leading-relaxed text-slate-100 sm:text-lg">
              Make a tune, tell a story or see what happens when you drop a
              ball.
            </p>
            <a href="#math-projects" className={button}>Build with maths <ArrowDown size={18} aria-hidden="true" /></a>
            <a href="#forge-gallery" className={styles.primary}>
              Choose an activity <ArrowDown size={19} aria-hidden="true" />
            </a>
          </div>
          <div className={styles.heroArt}>
            <Image
              src="/project-forge/workshop.webp"
              alt=""
              fill
              preload
              unoptimized
              sizes="(min-width: 720px) 660px, 100vw"
            />
          </div>
        </header>

        <MathProjects petId={petId} initial={startWithBridge ? "bridge" : "habitat"} />
        <nav
          id="forge-gallery"
          tabIndex={-1}
          aria-labelledby="forge-gallery-title"
          className={styles.gallery}
        >
          <h2
            id="forge-gallery-title"
            className="mb-3 text-xl font-extrabold sm:text-2xl"
          >
            Pick an activity
          </h2>
          <div className={styles.tiles}>
            {Object.values(FORGE_TOOLS).map((t) => {
              const card = forgeActivities[t.id];
              const selected = t.id === toolId;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={styles.card}
                  data-activity={t.id}
                  aria-pressed={selected}
                  onClick={() => {
                    if (!selected) select(t.id);
                    else activityHeading.current?.focus();
                  }}
                >
                  <span className={styles.cardArt}>
                    <Image
                      src={`/project-forge/${t.id}.webp`}
                      alt=""
                      width={320}
                      height={320}
                      unoptimized
                    />
                  </span>
                  <span className={styles.cardLabel}>
                    {card.label}
                    {selected ? (
                      <Check size={17} aria-hidden="true" />
                    ) : (
                      <ChevronRight size={16} aria-hidden="true" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <section
          className={`${styles.bench} space-y-5`}
          data-activity={toolId}
          aria-labelledby="forge-activity"
        >
          <div className={styles.benchHeader}>
            <div className={styles.benchIntro}>
              <span className={styles.benchIcon} aria-hidden="true">
                <activity.icon size={24} />
              </span>
              <div>
                <h2
                  id="forge-activity"
                  ref={activityHeading}
                  tabIndex={-1}
                  className="text-2xl font-extrabold sm:text-3xl"
                >
                  {tool.title}
                </h2>
                <p className="mt-1 max-w-prose text-slate-100">
                  {activity.prompt}
                </p>
              </div>
            </div>
            <ReadAloud key={toolId} text={activity.prompt} className={button} />
          </div>
          <div
            className={`${styles.exampleGroup} flex flex-wrap items-center gap-2`}
            role="group"
            aria-label="Start with an example"
          >
            <span
              className={`${styles.exampleLabel} basis-full text-sm font-bold`}
            >
              Try an example
            </span>
            <button
              className={button}
              onClick={() => change(structuredClone(activity.first))}
            >
              {activity.start}
            </button>
            <button
              className={button}
              onClick={() => change(structuredClone(activity.second))}
            >
              {activity.another}
            </button>
            {toolId === "pattern-forge" && (
              <button
                className={button}
                onClick={() =>
                  change({ sequence: [2, 1, 3, 4, 7, 1, 8, 9, 7, 6, 3, 9] })
                }
              >
                Moss60 digits
              </button>
            )}
          </div>
          {(toolId === "pattern-forge" || toolId === "sound-studio") && (
            <>
              <div
                className="grid grid-cols-4 gap-2 sm:grid-cols-8"
                aria-label={
                  toolId === "sound-studio" ? "Tune notes" : "Number blocks"
                }
                role="group"
              >
                {input.sequence.map((n, i) => (
                  <div
                    key={i}
                    className="flex min-w-0 flex-col items-center rounded-xl bg-slate-950 p-1 text-center"
                  >
                    <button
                      type="button"
                      className={`${button} w-full px-1`}
                      aria-label={`Raise block ${i + 1}`}
                      disabled={n === 24}
                      onClick={() =>
                        change({
                          sequence: input.sequence.map((value, index) =>
                            index === i ? value + 1 : value,
                          ),
                        })
                      }
                    >
                      <Plus size={18} aria-hidden="true" />
                    </button>
                    <div className="flex h-[96px] w-full items-end px-1">
                      <div
                        className={`${styles.numberBlock} w-full rounded-t-md py-0.5 text-base font-extrabold`}
                        style={{ height: 24 + n * 3 }}
                      >
                        {n}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`${button} w-full px-1`}
                      aria-label={`Lower block ${i + 1}`}
                      disabled={n === 0}
                      onClick={() =>
                        change({
                          sequence: input.sequence.map((value, index) =>
                            index === i ? value - 1 : value,
                          ),
                        })
                      }
                    >
                      <Minus size={18} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={button}
                  disabled={input.sequence.length >= 16}
                  onClick={() =>
                    change({
                      sequence: [...input.sequence, input.sequence.at(-1)!],
                    })
                  }
                >
                  <Plus size={18} aria-hidden="true" />{" "}
                  {toolId === "sound-studio" ? "Add note" : "Add block"}
                </button>
                <button
                  type="button"
                  className={button}
                  disabled={input.sequence.length <= 2}
                  onClick={() =>
                    change({ sequence: input.sequence.slice(0, -1) })
                  }
                >
                  <Minus size={18} aria-hidden="true" /> Remove last
                </button>
              </div>
              {toolId === "pattern-forge" && runPanel}
              <details className="rounded-xl border border-slate-600 px-3">
                <summary className="min-h-11 cursor-pointer content-center">
                  Type numbers{toolId === "sound-studio" ? " and beats" : ""}
                </summary>
                <div className="space-y-2 pb-3">
                  <label className="block">
                    Sequence (2–16 whole numbers, 0–24)
                    <input
                      className={control}
                      value={sequenceText}
                      aria-invalid={!sequenceValid}
                      aria-describedby={
                        !sequenceValid ? "forge-sequence-error" : undefined
                      }
                      onChange={(e) => {
                        if (playing) stop();
                        setSequenceText(e.target.value);
                        setResult(null);
                        const sequence = parseNumberList(
                          e.target.value,
                          "sequence",
                        );
                        if (sequence) setInput({ ...input, sequence });
                      }}
                    />
                  </label>
                  {!sequenceValid && (
                    <p id="forge-sequence-error" role="alert">
                      Enter 2 to 16 numbers from 0 to 24, with commas between
                      them.
                    </p>
                  )}
                  {toolId === "sound-studio" && (
                    <label className="block">
                      Beat lengths (0.25, 0.5, 1 or 2)
                      <input
                        className={control}
                        value={rhythmText}
                        aria-invalid={!rhythmValid}
                        aria-describedby={
                          !rhythmValid ? "forge-rhythm-error" : undefined
                        }
                        onChange={(e) => {
                          if (playing) stop();
                          setRhythmText(e.target.value);
                          setResult(null);
                          const rhythm = parseNumberList(
                            e.target.value,
                            "rhythm",
                          );
                          if (rhythm) setInput({ ...input, rhythm });
                        }}
                      />
                    </label>
                  )}
                  {toolId === "sound-studio" && !rhythmValid && (
                    <p id="forge-rhythm-error" role="alert">
                      Enter 1 to 16 beats. Use 0.25, 0.5, 1 or 2.
                    </p>
                  )}
                </div>
              </details>
              {toolId === "sound-studio" && (
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Choose beats"
                >
                  <button
                    className={`${button} aria-pressed:bg-teal-800`}
                    aria-pressed={
                      input.rhythm?.length === 1 && input.rhythm[0] === 1
                    }
                    onClick={() => change({ rhythm: [1] })}
                  >
                    <Music2 size={18} aria-hidden="true" /> Even beat
                  </button>
                  <button
                    className={`${button} aria-pressed:bg-teal-800`}
                    aria-pressed={input.rhythm?.join(",") === "0.5,0.5,2"}
                    onClick={() => change({ rhythm: [0.5, 0.5, 2] })}
                  >
                    <Music2 size={18} aria-hidden="true" /> Quick, quick, long
                  </button>
                </div>
              )}
              {toolId === "sound-studio" && (
                <label className="block">
                  Speed: {input.tempo} beats per minute
                  <input
                    className="min-h-11 w-full accent-teal-300"
                    type="range"
                    min="50"
                    max="160"
                    value={input.tempo}
                    onChange={(e) => change({ tempo: Number(e.target.value) })}
                  />
                  <span
                    aria-hidden="true"
                    className="flex justify-between text-sm text-slate-300"
                  >
                    <span>Slow</span>
                    <span>Fast</span>
                  </span>
                </label>
              )}
              {toolId === "sound-studio" && runPanel}
              <details className="rounded-xl border border-slate-600 px-3">
                <summary className="min-h-11 cursor-pointer content-center">
                  {toolId === "pattern-forge"
                    ? "Hear this pattern"
                    : "Repeat the tune"}
                </summary>
                <div className="space-y-3 pb-3">
                  {toolId === "pattern-forge" && (
                    <label className="block">
                      Speed: {input.tempo} beats per minute
                      <input
                        className="min-h-11 w-full accent-teal-300"
                        type="range"
                        min="50"
                        max="160"
                        value={input.tempo}
                        onChange={(e) =>
                          change({ tempo: Number(e.target.value) })
                        }
                      />
                    </label>
                  )}
                  <label className="block">
                    Play this many times
                    <select
                      className={control}
                      value={input.repeats}
                      onChange={(e) =>
                        change({ repeats: Number(e.target.value) })
                      }
                    >
                      {[1, 2, 3, 4].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  {toolId === "pattern-forge" && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={button}
                        disabled={playing || !draftValid}
                        onClick={playCurrent}
                      >
                        <Music2 size={18} aria-hidden="true" /> Play sounds
                      </button>
                      {stopSound}
                    </div>
                  )}
                </div>
              </details>
            </>
          )}
          {toolId === "discovery-lab" && (
            <>
              <div
                role="img"
                aria-label={`Drop model. Height ${input.height} metres.`}
                className="relative mx-auto h-52 max-w-lg overflow-hidden rounded-xl border border-slate-600 bg-gradient-to-b from-sky-950 to-slate-950"
              >
                <div className="absolute inset-x-0 bottom-0 flex h-8 items-center justify-center border-t-2 border-teal-300 bg-teal-950 text-sm">
                  Ground
                </div>
                <div
                  className="absolute bottom-8 left-1/2 -translate-x-1/2"
                  key={drop}
                >
                  <div
                    className={`size-8 rounded-full border-2 border-white bg-amber-300 ${result ? "motion-safe:animate-[forge-ball-drop_ease-in_both]" : ""}`}
                    style={
                      {
                        animationDuration: `${Math.sqrt((2 * input.height) / input.gravity)}s`,
                        "--forge-ball-height": `-${input.height * 13}px`,
                        transform: result
                          ? undefined
                          : "translateY(var(--forge-ball-height))",
                      } as React.CSSProperties
                    }
                  />
                </div>
              </div>
              <label className="block">
                Height: {input.height} m
                <input
                  className="min-h-11 w-full accent-teal-300"
                  type="range"
                  min="0.1"
                  max="10"
                  step="0.1"
                  value={input.height}
                  onChange={(e) => change({ height: Number(e.target.value) })}
                />
              </label>
              {runPanel}
              <details className="rounded-xl border border-slate-600 px-3">
                <summary className="min-h-11 cursor-pointer content-center">
                  Change gravity
                </summary>
                <label className="block pb-3">
                  Gravity: {input.gravity} m/s²
                  <input
                    className="min-h-11 w-full accent-teal-300"
                    type="range"
                    min="1"
                    max="20"
                    step="0.1"
                    value={input.gravity}
                    onChange={(e) =>
                      change({ gravity: Number(e.target.value) })
                    }
                  />
                </label>
              </details>
            </>
          )}
          {toolId === "story-workshop" && (
            <>
              <p className="rounded-xl border border-slate-600 bg-slate-950 px-4 py-3 text-lg font-semibold">
                {input.paragraphs[0] || "Write a beginning in Edit story."}
              </p>
              <div
                className="grid gap-2 sm:grid-cols-2"
                role="group"
                aria-label="Choose an ending"
              >
                {[1, 2].map((choice) => (
                  <button
                    key={choice}
                    className={`${button} min-h-20 flex-col items-start text-left aria-pressed:border-teal-200 aria-pressed:bg-teal-800`}
                    aria-pressed={input.choice === choice}
                    onClick={() => change({ choice })}
                  >
                    <span className="flex items-center gap-2">
                      {input.choice === choice && (
                        <Check size={18} aria-hidden="true" />
                      )}
                      Ending {choice === 1 ? "A" : "B"}
                    </span>
                    <span className="font-normal">
                      {input.paragraphs[choice] ||
                        "Write an ending in Edit story."}
                    </span>
                  </button>
                ))}
              </div>
              {runPanel}
              <details className="rounded-xl border border-slate-600 px-3">
                <summary className="min-h-11 cursor-pointer content-center">
                  Edit story
                </summary>
                <div className="space-y-3 pb-3">
                  {input.paragraphs.map((p, i) => (
                    <label className="block" key={i}>
                      {["Beginning", "Ending A", "Ending B"][i]}
                      <textarea
                        className={control}
                        rows={4}
                        maxLength={2000}
                        value={p}
                        onChange={(e) =>
                          change({
                            paragraphs: input.paragraphs.map((old, j) =>
                              j === i ? e.target.value : old,
                            ),
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
              </details>
              <button
                className={button}
                onClick={() =>
                  download(
                    "my-story.txt",
                    `${input.title || activity.title}\n\n${input.paragraphs[0]}\n\n${input.paragraphs[input.choice]}`,
                    "text/plain",
                  )
                }
              >
                Export my writing
              </button>
            </>
          )}
          {toolId === "maker-bench" && (
            <>
              <ForgeRobotRoute path={result?.robotPath ?? [{ x: 0, y: 0 }]} />
              <p className="text-sm text-slate-200">
                The robot starts facing up. The{" "}
                <Flag className="inline size-4" aria-hidden="true" /> flag marks
                the finish.
              </p>
              <div className="flex flex-wrap gap-2">
                {(["forward", "left", "right"] as const).map((step) => {
                  const Icon = stepIcons[step];
                  return (
                    <button
                      key={step}
                      className={button}
                      disabled={input.steps.length >= 30}
                      onClick={() => change({ steps: [...input.steps, step] })}
                    >
                      <Icon size={20} aria-hidden="true" /> {stepLabels[step]}
                    </button>
                  );
                })}
                <button
                  className={button}
                  disabled={!input.steps.length}
                  onClick={() => change({ steps: input.steps.slice(0, -1) })}
                >
                  <RotateCcw size={18} aria-hidden="true" /> Undo
                </button>
                <button
                  className={button}
                  disabled={!input.steps.length}
                  onClick={() => change({ steps: [] })}
                >
                  Clear moves
                </button>
              </div>
              {input.steps.length > 0 && (
                <ol className="flex flex-wrap gap-2" aria-label="Robot moves">
                  {input.steps.map((step, i) => {
                    const Icon = stepIcons[step];
                    return (
                      <li
                        key={i}
                        className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-600 px-2"
                      >
                        {i + 1}. <Icon size={18} aria-hidden="true" />
                        <span className="sr-only">{stepLabels[step]}</span>
                      </li>
                    );
                  })}
                </ol>
              )}
              {!input.steps.length && (
                <p className="text-slate-300">
                  Tap an arrow to add your first move.
                </p>
              )}
              {runPanel}
            </>
          )}
          {toolId === "life-compass" && (
            <>
              <p>
                Plan a small real-world project. Use task descriptions, never
                names, addresses or passwords.
              </p>
              <p id="forge-minutes-hint" className="text-sm text-slate-300">
                Each job can take 1 to 120 minutes.
              </p>
              {input.tasks.map((t, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-3">
                  <label>
                    Task {i + 1}
                    <input
                      className={control}
                      maxLength={100}
                      value={t.text}
                      onChange={(e) =>
                        change({
                          tasks: input.tasks.map((old, j) =>
                            i === j ? { ...old, text: e.target.value } : old,
                          ),
                        })
                      }
                    />
                  </label>
                  <label>
                    Minutes
                    <input
                      className={control}
                      type="number"
                      min="1"
                      max="120"
                      aria-invalid={
                        !Number.isInteger(t.minutes) ||
                        t.minutes < 1 ||
                        t.minutes > 120
                      }
                      aria-describedby="forge-minutes-hint"
                      value={t.minutes || ""}
                      onChange={(e) =>
                        change({
                          tasks: input.tasks.map((old, j) =>
                            i === j
                              ? { ...old, minutes: Number(e.target.value) }
                              : old,
                          ),
                        })
                      }
                    />
                  </label>
                  <button
                    className={button}
                    onClick={() =>
                      change({ tasks: input.tasks.filter((_, j) => i !== j) })
                    }
                  >
                    Remove task {i + 1}
                  </button>
                </div>
              ))}
              <button
                className={button}
                disabled={input.tasks.length >= 20}
                onClick={() =>
                  change({
                    tasks: [...input.tasks, { text: "", minutes: 5 }],
                  })
                }
              >
                <Plus size={18} aria-hidden="true" /> Add job
              </button>
              <p className="text-lg font-bold text-lime-200">
                Total time:{" "}
                {input.tasks.reduce((sum, task) => sum + task.minutes, 0)} min
              </p>
              {runPanel}
              <details className="rounded-xl border border-slate-600 px-3">
                <summary className="min-h-11 cursor-pointer content-center">
                  Check my sources
                </summary>
                <label className="block pb-3">
                  How sure are you about the information you need?
                  <select
                    className={control}
                    value={input.source}
                    onChange={(e) =>
                      change({
                        source: e.target.value as ActivityInput["source"],
                      })
                    }
                  >
                    <option value="uncertain">Still need to check</option>
                    <option value="verified">
                      I checked a reliable source
                    </option>
                  </select>
                </label>
              </details>
            </>
          )}
          <details
            key={toolId}
            ref={projectNotes}
            className="rounded-xl border border-slate-600 px-3"
          >
            <summary className="min-h-11 cursor-pointer content-center">
              <SlidersHorizontal
                size={16}
                className="mr-2 inline"
                aria-hidden="true"
              />{" "}
              Name it or add notes
            </summary>
            <div className="space-y-3 pb-3">
              <label className="block">
                Project title
                <input
                  className={control}
                  maxLength={100}
                  value={input.title}
                  placeholder={activity.title}
                  onChange={(e) =>
                    setInput({ ...input, title: e.target.value })
                  }
                />
              </label>
              {result && (
                <button
                  type="button"
                  className={button}
                  onClick={() => resultHeading.current?.focus()}
                >
                  <ArrowUp size={16} aria-hidden="true" /> Back to result
                </button>
              )}
              <p className="text-sm text-slate-300">
                Leave out private details.
              </p>
              {(["spot", "prediction", "reflection"] as const).map((key) => (
                <label className="block" key={key}>
                  {
                    {
                      spot: "What are you trying?",
                      prediction: "What do you think will happen?",
                      reflection: "What changed?",
                    }[key]
                  }
                  <textarea
                    className={control}
                    maxLength={500}
                    value={spark[key]}
                    onChange={(e) =>
                      setSpark({ ...spark, [key]: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
          </details>
          {!petId && (
            <p>
              <Link href="/pet" className="text-teal-200 underline">
                Open your pet
              </Link>{" "}
              to save projects.
            </p>
          )}
          <p role="status">{message}</p>
          {store.error && (
            <p role="alert">
              Local storage: {store.error}{" "}
              <button
                className={button}
                onClick={() => petId && void store.hydrate(petId)}
              >
                Retry storage
              </button>
            </p>
          )}
        </section>
        <section
          id="my-projects"
          className="scroll-mt-24 space-y-3 rounded-3xl border border-slate-600 bg-slate-900/70 p-4 sm:p-6"
          aria-label="My projects"
        >
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <FolderOpen
              size={24}
              aria-hidden="true"
              className="text-amber-200"
            />{" "}
            My projects
          </h2>
          <p className="text-sm text-slate-300">
            Your projects stay on this device.
          </p>
          {!memory?.projects?.length && (
            <p className="text-slate-300">Saved work will show up here.</p>
          )}
          {(memory?.projects ?? []).map((p) => (
            <article className="rounded border p-3" key={p.id}>
              <h3>
                {p.title} · {FORGE_TOOLS[p.toolId].title} · revision{" "}
                {p.revision}
              </h3>
              <div className="flex flex-wrap gap-2">
                <button className={button} onClick={() => reopen(p)}>
                  Reopen {p.title}
                </button>
                <button
                  className={button}
                  disabled={store.status !== "ready"}
                  onClick={() => {
                    const token = editorGeneration.current;
                    if (
                      confirm(`Delete ${p.title} and its companion influence?`)
                    )
                      void store
                        .deleteProject(p.id)
                        .then(() => {
                          if (
                            token === editorGeneration.current &&
                            editing?.id === p.id
                          )
                            setEditing(null);
                        })
                        .catch((e) => setMessage(String(e)));
                  }}
                >
                  Delete {p.title}
                </button>
              </div>
            </article>
          ))}
          {(record || memory) && (
            <details className="space-y-3 rounded-xl border border-slate-600 p-3">
              <summary className="min-h-11 cursor-pointer content-center">
                Back up or restore projects
              </summary>
              {record && (
                <div className="space-y-2">
                  <button
                    className={button}
                    onClick={() =>
                      void exportForgePetBundle(record)
                        .then((body) =>
                          download("metapet-with-forge.json", body),
                        )
                        .catch((e) => setMessage(String(e)))
                    }
                  >
                    Export pet identity and Forge work
                  </button>
                  <label className="block">
                    Restore pet + Forge bundle
                    <input
                      className={control}
                      type="file"
                      accept=".json"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          if (file.size > MAX_PET_BUNDLE_BYTES)
                            throw new Error("Bundle too large.");
                          if (
                            confirm(
                              "Restore pet and its Forge work? Existing Forge work for that identity will be replaced.",
                            )
                          ) {
                            const restored = await importForgePetBundle(
                              await file.text(),
                              getPetRepository(),
                            );
                            await getPetRepository().saveRecord(restored, {
                              activate: true,
                            });
                            // A fresh boot hydrates every companion renderer from the restored identity.
                            window.location.reload();
                            setMessage("Pet and Forge work restored locally.");
                          }
                        } catch (err) {
                          setMessage(String(err));
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              )}
              {memory && (
                <>
                  <button
                    className={button}
                    onClick={() =>
                      download(
                        "metapet-forge.json",
                        exportForge({
                          ...memory,
                          projects: memory.projects ?? [],
                        }),
                      )
                    }
                  >
                    Export all Forge work
                  </button>
                  <label className="block">
                    Restore Forge backup for this pet (replaces current Forge
                    work)
                    <input
                      className={control}
                      type="file"
                      accept="application/json,.json"
                      disabled={store.status !== "ready"}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file || !petId) return;
                        try {
                          if (file.size > MAX_FORGE_BACKUP_BYTES)
                            throw new Error("Backup too large.");
                          const restored = parseForge(await file.text(), petId);
                          if (
                            confirm(
                              "Replace this pet’s Forge work with this backup?",
                            )
                          ) {
                            await store.replaceMemory(restored);
                            setEditing(null);
                            setMessage("Restored locally.");
                          }
                        } catch (err) {
                          setMessage(String(err));
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <button
                    className={button}
                    disabled={store.status !== "ready"}
                    onClick={() => {
                      if (
                        confirm(
                          "Delete all Forge projects and discoveries for this pet?",
                        )
                      )
                        void store
                          .clearDiscoveries()
                          .then(() => setEditing(null))
                          .catch((e) => setMessage(String(e)));
                    }}
                  >
                    Delete all Forge work
                  </button>
                </>
              )}
            </details>
          )}
        </section>
        <details className="rounded border p-4">
          <summary className="min-h-11 cursor-pointer">
            Teacher guidance
          </summary>
          <p>
            Optional 15-minute activity: choose one question (2 min), predict (2
            min), change one input and run two trials (5 min), compare and
            explain verbally, in writing or with the visual (4 min), save or
            delete and close (2 min). Objective: explain cause and effect using
            evidence from a model or creation. Review only work the child
            chooses to show on this device. No automated assessment or classroom
            roster is accessed. These consumer instruments are not yet approved
            for Field Mode; the existing seven lessons remain separate.
          </p>
        </details>
      </div>
    </main>
  );
}
