"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useFigureEight } from "./useFigureEight";
import { MoonlitGarden } from "./MoonlitGarden";
import { SoftSounds } from "./SoftSounds";
import { createRuntime } from "../unfathomable/runtime";
import { createMemory } from "../unfathomable/memory";
import { MemoryControls } from "../unfathomable/MemoryControls";
import { DreamLab } from "../unfathomable/DreamLab";
import { Observatory } from "../unfathomable/Observatory";
import { SocialPlay } from "./SocialPlay";
import { PhysicsEnvironments } from "./PhysicsEnvironments";
import { OLD_VIC_MANTLE_ID } from "@/lib/addons/oldVicMantle";
import { useWardrobeStore } from "@/lib/addons/wardrobeStore";
import { useStore } from "@/lib/store";
import type { PetRecordV2 } from "@/lib/registry";
import { usePetRegistryStore } from "@/lib/registry/runtime";
import type { PetForm } from "@/lib/petForms";
import { CreatureMath } from "@/components/living-math/CreatureMath";
import { companionSignature } from "@/lib/moss60/living/creature";
import { blank, favourite, habitat, rituals, type Activity } from "./genesis";
import { habitStore } from "./habits";
import { decide, mimic, signatureOf, start } from "./instinct";
import { Habitat, Habits } from "./Habitat";
import { deriveMoss60Embodiment } from "@/lib/moss60/embodiment";
import { seedFor } from "@/lib/expressions/studio";
import { getGenomeVisualFingerprint } from "@/visual-dna/bodyForgeAdapter";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { CUE_PRIORITY, createDirector, idleDelayMs, type Director } from "./director";
import { readGreetingHabit, rememberedGreetingSide, updateGreetingHabit, writeGreetingHabit } from "./greetingHabit";
import type { SceneCue } from "./sceneCue";
import { CARE_RESPONSE_MS, careCue, directorVoicesCare } from "./careCues";
import { weightedFrame } from "@/lib/expressions/take";
import { loadGuardianState } from "@/auralia/persistence";

const Context = createContext<Director | null>(null);
const SceneContext = createContext<{ garden: boolean; toggleGarden: () => void; setRhythmStatus: (status: string) => void } | null>(null);
export const useAliveScene = () => useContext(SceneContext);

const HabitContext = createContext<{ enabled: boolean; setEnabled: (value: boolean) => boolean; reset: () => boolean } | null>(null);
export const useGreetingHabit = () => useContext(HabitContext);
const empty = () => null;
const off = () => false;
const noSubscription = () => () => {};
const MotionContext = createContext<{ guardianReduced: boolean; setGuardianReduced: (reduced: boolean) => void } | null>(null);
/** Lets MetaPet's own Reduce Motion switch (the guardian setting) govern the living performance. */
export const useAliveMotionPreference = () => useContext(MotionContext)?.setGuardianReduced ?? null;
/** True when either the device or MetaPet's in-app Reduce Motion switch asks for stillness. */
export function useAliveReducedMotion() {
  const device = useReducedMotion();
  const guardian = useContext(MotionContext)?.guardianReduced ?? false;
  return device || guardian;
}
/** The saved in-app switch, so it also applies to forms that have no switch of their own. */
export function savedGuardianReduceMotion() {
  return loadGuardianState()?.accessibility?.reduceMotion === true;
}
export const useAlive = () => useContext(Context);
export function useAlivePaused() {
  const director = useAlive();
  return useSyncExternalStore(director?.subscribePolicy ?? noSubscription, director?.isPaused ?? off, off);
}
export function useAliveActive() {
  const director = useAlive();
  const active = useCallback(() => Boolean(director?.getFrame()), [director]);
  return useSyncExternalStore(director?.subscribe ?? noSubscription, active, off);
}
export function useAliveFrame(priority = 0) {
  const director = useAlive();
  const sample = useSyncExternalStore(director?.subscribe ?? noSubscription, director?.getFrame ?? empty, empty);
  return sample && CUE_PRIORITY[sample.cue.source] >= priority ? sample : null;
}
export { weightedFrame };

export function SceneCuePlayer({ cue }: { cue?: SceneCue | null }) {
  const director = useAlive();
  useEffect(() => {
    if (!director || !cue) return;
    director.play(cue.expression, {
      source: "directed",
      // These reactions must never enter Expressions takes or learn habits.
      record: false,
      intensity: cue.intensity,
      duration: cue.duration,
      direction: cue.direction,
    });
    return () => director.stopCue(cue.expression);
  }, [director, cue]);
  return null;
}

/** Compact scenes use the same renderer director without the main stage controls. */
export function ScenePerformance({ form, cue, children }: {
  form: PetForm; cue: SceneCue | null; children: ReactNode;
}) {
  const record = usePetRegistryStore(state => state.activeRecord);
  const runtimeTraits = useStore(state => state.traits);
  const personality = record?.traits.personality ?? runtimeTraits?.personality;
  const runtimeGenome = useStore(state => state.genome);
  const genome = record?.genome ?? runtimeGenome;
  const director = useMemo(() => personality ? createDirector({
    form,
    personality,
    signature: companionSignature(genome),
    embodiment: genome ? deriveMoss60Embodiment(genome) : undefined,
    seed: seedFor(genome ? getGenomeVisualFingerprint(genome) : form),
    blocked: () => document.hidden || useStore.getState().systemState === "sealed",
    reduced: () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  }) : null, [form, personality, genome]);

  return <Context.Provider value={director}>
    <SceneCuePlayer cue={cue} />
    {children}
  </Context.Provider>;
}


export function AliveProvider({ record, form, editing, children, controls, resting = false }: {
  record: PetRecordV2; form: PetForm; editing: boolean; children: ReactNode; controls: ReactNode; resting?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!navigator.serviceWorker || !navigator.onLine || process.env.NODE_ENV !== "production") return;
    let active = true;
    void navigator.serviceWorker.ready.then(reg => {
      if (!active || !navigator.onLine) return;
      const assets = performance.getEntriesByType("resource").map(entry => new URL(entry.name))
        .filter(url => url.origin === location.origin && url.pathname.startsWith("/_next/static/"))
        .map(url => url.href);
      reg.active?.postMessage({ type: "PREPARE_PET", assets });
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  const habit = useRef<number | null>(null);
  const [habitEnabled, setHabitEnabled] = useState(false);
  const [garden, setGarden] = useState(false);
  const [physicsOpen, setPhysicsOpen] = useState(false);
  const [stageVisible, setStageVisible] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [stageStatus, setStageStatus] = useState("");
  const visible = useRef(true);
  const [guardianReduced, setGuardianReduced] = useState(savedGuardianReduceMotion);
  const guardian = useRef(guardianReduced);
  useEffect(() => { guardian.current = guardianReduced; }, [guardianReduced]);
  useEffect(() => {
    habit.current = readGreetingHabit(record.petId);
    setHabitEnabled(habit.current !== null);
  }, [record.petId]);

  function setHabit(enabled: boolean, score = 0) {
    habit.current = enabled ? score : null;
    setHabitEnabled(enabled);
    return writeGreetingHabit(record.petId, habit.current);
  }
  const clock = useRef({ stage: record.evolution.state, ceremonyUntil: 0, editing });
  const signature = companionSignature(record.genome);
  const [store] = useState(() => habitStore(record.petId));
  const [memory] = useState(() => createMemory(record.petId));
  const [runtime] = useState(() => createRuntime({ signature, personality: record.traits.personality, memory }));
  useEffect(() => memory.subscribe(() => { if (!memory.read()) runtime.reset(); }), [memory, runtime]);
  const recent = useRef<Activity | null>(null);
  const scene = useRef({ garden, drawing, resting });
  useEffect(() => { scene.current = { garden, drawing, resting }; }, [garden, drawing, resting]);
  const sequence = useRef<Activity[]>([]);
  const [moment, setMoment] = useState(start);
  const previous = useRef(start);
  const resetEpisode = useCallback(() => {
    sequence.current = [];
    recent.current = null;
    previous.current = start;
    setMoment(start);
  }, []);
  useEffect(() => store.subscribe(() => {
    if (!store.read().memory) resetEpisode();
  }), [store, resetEpisode]);
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const update = () => { if (!document.hidden) setTime(new Date()); };
    const timer = window.setInterval(update, 60_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  const place = habitat(signature.seed, time.getHours(), time.getMonth(), garden);
  const [director] = useState(() => createDirector({
    signature, runtime,
    form, personality: record.traits.personality, embodiment: deriveMoss60Embodiment(record.genome), seed: seedFor(getGenomeVisualFingerprint(record.genome)),
    blocked: () => {
      const state = useStore.getState();
      const now = Date.now();
      return document.hidden || clock.current.editing || state.systemState === "sealed" ||
        state.vitals.isSick || state.vitals.hunger >= 90 || state.vitals.energy <= 8 ||
        now < clock.current.ceremonyUntil ||
        // Evolved and Geometry perform care natively; Auralia's care reply comes from this director.
        (!directorVoicesCare(form) && !!state.lastAction && now - state.lastActionAt < CARE_RESPONSE_MS);
    },
    reduced: () => guardian.current || matchMedia("(prefers-reduced-motion: reduce)").matches,
    socialContext: () => {
      const { vitals } = useStore.getState();
      return { energy: vitals.energy, mood: vitals.mood, resting: scene.current.resting || scene.current.drawing };
    },
    onActivity: activity => {
      if (scene.current.resting || scene.current.drawing) return;
      recent.current = activity;
      sequence.current = [...sequence.current.slice(-2), activity];
      void store.change({ activity, garden: scene.current.garden });
    },
    learnedReply: activity => {
      if (scene.current.resting || useStore.getState().vitals.energy < 40) return;
      return favourite(store.read().memory ?? blank) === activity ? rituals[activity].reply : undefined;
    },
    onGreeting: side => {
      const score = habit.current;
      if (score === null) return;
      const next = updateGreetingHabit(score, side);
      if (next !== score) {
        habit.current = next;
        writeGreetingHabit(record.petId, next);
      }
    },
  }));
  const paused = useSyncExternalStore(director.subscribePolicy, director.isPaused, off);
  const trace = useFigureEight(matched => {
    if (!matched) {
      setStageStatus("Draw two sideways eights in one stroke, starting near the centre.");
      return;
    }
    const played = director.play("mirror-eight", { source: "touch", intensity: .68, stimulus: { signal: "shape", learn: true } });
    setStageStatus(played ? "Your companion echoed the figure eight." : "Figure eight recognised. Your companion is resting.");
    setDrawing(false);
  }, drawing && !editing);
  const reduced = useReducedMotion() || guardianReduced;
  useEffect(() => useWardrobeStore.subscribe((state, previous) => {
    if (state.previewForm !== form && previous.previewForm !== form) return;
    if (state.previewAddon === previous.previewAddon &&
      state.committedPreviewId === previous.committedPreviewId) return;
    const id = state.previewAddon?.id ?? state.committedPreviewId;
    if (id === OLD_VIC_MANTLE_ID) director.play("mantle-bow", { source: "directed", intensity: .76, record: false });
    else if ((previous.previewAddon?.id ?? previous.committedPreviewId) === OLD_VIC_MANTLE_ID) director.stopCue("mantle-bow");
  }), [director, form]);
  useEffect(() => {
    clock.current.editing = editing;
    if (editing) director.stop();
  }, [director, editing]);
  useEffect(() => {
    if (!directorVoicesCare(form)) return;
    return useStore.subscribe((state, previous) => {
      if (state.lastActionAt === previous.lastActionAt) return;
      const cue = careCue(state.lastAction);
      if (!cue) return;
      // A care reply is a direct answer to the player, so it outranks idle and touch motion.
      director.play(cue.expression, { source: "directed", intensity: cue.intensity, record: false });
    });
  }, [director, form]);
  useEffect(() => useStore.subscribe(state => {
    if (state.evolution.state !== clock.current.stage) {
      clock.current.stage = state.evolution.state;
      clock.current.ceremonyUntil = Date.now() + 5500;
      director.stop();
    }
  }), [director]);
  const welcome = useCallback(() => {
    const direction = rememberedGreetingSide(habit.current);
    const playful = director.personality.playfulness >= 60;
    if (scene.current.resting || useStore.getState().vitals.energy < 40) return;
    const best = director.getMode() === "playful" && favourite(store.read().memory ?? blank);
    director.play(best ? rituals[best].greeting : direction ? "curious" : playful ? "hello" : "peace", {
      source: "ambient", stimulus: { signal: "hello" }, intensity: playful ? .77 : .57,
      duration: direction ? 910 : playful ? 1350 : 1700,
      direction: direction || undefined,
    });
  }, [director, store]);
  useEffect(() => {

    let warmed = false;
    let away = 0;
    let index = 0;
    let timeout = 0;
    const instance = stage.current;
    visible.current = !instance || typeof IntersectionObserver !== "function";
    if (visible.current) setStageVisible(true);

    function schedule() {
      window.clearTimeout(timeout);
      if (!visible.current || document.hidden || reduced || director.isPaused()) return;
      timeout = window.setTimeout(() => {
        if (!scene.current.resting && !scene.current.drawing && director.offerSocialTurn()) {
          schedule();
          return;
        }
        const { vitals } = useStore.getState();
        const now = new Date();
        const next = decide(previous.current, {
          personality: director.personality, signature, memory: store.read().memory ?? blank,
          place: habitat(signature.seed, now.getHours(), now.getMonth(), scene.current.garden),
          mode: director.getMode(), energy: vitals.energy, mood: vitals.mood, resting: scene.current.resting,
          evolution: clock.current.stage, recent: recent.current, index,
        });
        const echo = mimic(sequence.current, signature);
        if (echo && next.intent !== "retreat" && next.mood !== "resting" && previous.current.mood !== "resting" &&
            next.drives.stimulation < 69 && !previous.current.quietTurns &&
            director.getMode() === "playful" && vitals.mood >= 35 && echo !== previous.current.expression) {
          next.expression = echo;
          next.intent = "ritual";
          next.travel = 0;
          next.quietTurns = 1;
          next.mood = "playing";
        }
        const improvise = !scene.current.resting && next.intent !== "ritual" && next.intent !== "retreat" &&
          next.intent !== "rest" && !previous.current.quietTurns && previous.current.mood !== "resting" &&
          next.drives.stimulation < 69 && director.getMode() === "playful" && vitals.mood >= 35;
        const recovering = next.intent === "retreat" || next.intent === "rest" ||
          !!previous.current.quietTurns || previous.current.mood === "resting";
        const object = next.object === "firefly" ? "light" : next.object === "raindrop" ? "rain" : "seed";
        if (!scene.current.drawing && director.play(next.expression, {
          stimulus: { signal: recovering ? "quiet" : next.object !== previous.current.object ? object : "still",
            object, improvise, stimulation: next.drives.stimulation },
          travel: next.travel,
          source: "ambient", intensity: next.intensity, direction: next.direction, duration: next.duration,
        })) {
          const live = runtime.last();
          if (live && improvise) {
            const intent = live.pose.intent;
            next.expression = live.played;
            next.intent = intent === "settle" ? "rest" : intent === "echo" ? "ritual" : intent === "share" ? "approach" : intent;
            next.mood = intent === "settle" ? "settling" : intent === "echo" || intent === "play" ? "playing" : "watching";
            next.direction = live.pose.side;
            next.quietTurns = intent === "play" || intent === "echo" ? 1 : 0;
          }
          index++;
          previous.current = next;
          sequence.current = [];
          setMoment(next);
          recent.current = null;
        }
        schedule();
      }, idleDelayMs(director.seed, index, director.getMode()) * (director.embodiment?.idleRest ?? 1));
    }

    const observer = typeof IntersectionObserver === "function" && instance ? new IntersectionObserver(([entry]) => {
      const next = entry.isIntersecting && entry.intersectionRatio >= .12;
      const wasVisible = visible.current;
      visible.current = next;
      setStageVisible(next);
      if (!next && wasVisible) {
        away = Date.now();
        director.stop();
      }
      if (next && (!warmed || (!wasVisible && Date.now() - away > 12_000)) && !reduced) welcome();
      warmed ||= next;
      schedule();
    }, { threshold: .12 }) : null;
    if (observer && instance) observer.observe(instance);
    function onVisibility() {
      if (document.hidden) { away = Date.now(); director.stop(); }
      else if (visible.current && !reduced && Date.now() - away > 12_000) welcome();
      schedule();
    }
    const unsubscribe = director.subscribePolicy(schedule);
    document.addEventListener("visibilitychange", onVisibility);
    schedule();
    return () => {
      window.clearTimeout(timeout);
      unsubscribe();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      director.stop();
    };
  }, [director, reduced, runtime, signature, store, welcome]);
  return <Context.Provider value={director}>
    <MotionContext.Provider value={{ guardianReduced, setGuardianReduced }}>
    <SceneContext.Provider value={{ garden, toggleGarden: () => setGarden(open => !open), setRhythmStatus: setStageStatus }}>
      <HabitContext.Provider value={{
        enabled: habitEnabled,
        setEnabled: enabled => setHabit(enabled),
        reset: () => setHabit(habitEnabled),
      }}>
        <div className="min-w-0" data-alive-stage={form}>
          <div className="flex flex-wrap items-center gap-x-3 px-3 text-sm text-slate-200">
            <span>{drawing ? "Draw two sideways eights on the pet." : "Tap your pet three times for a rhythm reply."}</span>
            <button type="button" aria-pressed={drawing} disabled={editing}
              className="min-h-11 rounded-lg px-2 underline underline-offset-4 focus-visible:outline focus-visible:outline-2"
              onClick={() => {
                director.clearStageTaps();
                setStageStatus("");
                setDrawing(!drawing);
              }}>{drawing ? "Cancel drawing" : "Draw on pet"}</button>
            <button type="button" aria-expanded={physicsOpen && !editing}
              className="min-h-11 rounded-lg px-2 font-semibold text-cyan-100 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 disabled:opacity-50"
              disabled={editing} onClick={() => setPhysicsOpen(open => !open)}>
              {physicsOpen && !editing ? "Close interactive environments" : "Interactive environments"}
            </button>
            <span role="status" data-stage-gesture-status>{stageStatus}</span>
          </div>
          {!editing && <SoftSounds director={director} />}
          <div className={physicsOpen && !editing ? "grid items-start gap-3 px-3 xl:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]" : undefined}>
            <div ref={stage} className="relative min-w-0" style={drawing && !editing ? { touchAction: "none" } : undefined}
              onPointerDownCapture={event => {
                if (!drawing || editing || !(event.target instanceof Element)) return;
                const surface = event.target.closest("[data-alive-touch]");
                if (!surface || event.target.closest("button, a, input, select, [data-alive-interactive]")) return;
                event.stopPropagation();
                trace.start(event, surface);
              }}
              onPointerMoveCapture={trace.move}
              onPointerUpCapture={trace.end}
              onPointerCancel={trace.cancel}
              onLostPointerCapture={trace.cancel}>
              <CreatureMath signature={signature} form={form} petId={record.petId} inert={editing} resting={resting} reduced={reduced || paused || !stageVisible || drawing}>{children}</CreatureMath>
              {!resting && !editing && !drawing && <Habitat place={place} moment={moment}
                still={paused || reduced || !stageVisible} inspect={() => {
                  const cue = place.rain ? "splash" : place.light === "moonlight" ? "stargazing" : "discovery";
                  const played = director.play(cue, { source: "touch", direction: moment.direction, record: false,
                    stimulus: { signal: place.rain ? "rain" : place.light === "moonlight" ? "light" : "seed",
                      x: moment.direction * .82, y: -.25, learn: true } });
                  if (played) director.experience("explore");
                  setStageStatus(played ? (place.rain ? "A little splash!" : place.light === "moonlight"
                    ? "Your pet followed the firefly." : "Your pet inspected the seed.") : "Your pet is settling.");
                }} />}
              {garden && !resting && stageVisible && <MoonlitGarden director={director} />}
            </div>
            {physicsOpen && !editing && <PhysicsEnvironments director={director} />}
          </div>
          {!editing && <SocialPlay director={director} disabled={paused || resting || drawing} />}
          {!editing && <DreamLab seed={signature.seed} personality={director.personality}
            paused={paused || resting || drawing} reduced={reduced} onSignal={(signal, x, y) => {
              director.play(signal === "rain" ? "splash" : "social-inspect", {
                source: "touch", record: false, direction: x < 0 ? -1 : 1,
                stimulus: { signal, x, y, learn: true },
              });
            }}/>}
          <MemoryControls store={memory} />
          {process.env.NODE_ENV === "development" && <Observatory runtime={runtime}/>}
          {controls}
          <Habits store={store} moment={moment} favouriteObject={signatureOf(signature).object} onErase={resetEpisode} />
        </div>
      </HabitContext.Provider>
    </SceneContext.Provider>
    </MotionContext.Provider>
  </Context.Provider>;
}
