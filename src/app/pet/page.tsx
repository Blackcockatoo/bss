"use client";

import { SYMBIOSIS_PATH } from "@/lib/symbiosis/surface";
import { CREEK_PATH } from "@/lib/moss60/living/habitat";
import { PetPhysicsPlayground } from "@/components/PetPhysicsPlayground";
import { PetMathRhythm } from "@/components/PetMathRhythm";
import { MoodCheckIn } from "@/components/MoodCheckIn";
import { EvolutionPanel } from "@/components/EvolutionPanel";
import { ForgeMemoryBadge } from "@/components/ForgeMemoryBadge";
import { HUD, HUDAdvancedStats } from "@/components/HUD";
import { PetResponseOverlay } from "@/components/PetResponseOverlay";
import { PetRuntimeStage } from "@/components/PetRuntimeStage";
import { BreedingChamber } from "@/components/BreedingChamber";
import { RouteProgressionCard } from "@/components/RouteProgressionCard";
import { RouteTutorialControls } from "@/components/RouteTutorialControls";
import { AddonInventoryPanel } from "@/components/addons/AddonInventoryPanel";
import { PetProfilePanel } from "@/components/addons/PetProfilePanel";
import { LivingWardrobe } from "@/components/wardrobe/LivingWardrobe";
import {
  CertificateButton,
  RegistrationCertificate,
} from "@/components/RegistrationCertificate";
import { WellnessSync } from "@/components/WellnessSync";
import { Button } from "@/components/ui/button";
import { ViewportDialog } from "@/components/ui/viewport-dialog";
import { initializeStarterAddons } from "@/lib/addons/starter";
import { useAppCopy } from "@/lib/appCopy";
import { useDnaImprint } from "@/lib/dnaImprint";
import { ENABLE_CHILD_SAFE_BASELINE, IS_SCHOOLS_PROFILE } from "@/lib/env/features";
import { useJourneyProgressTracker } from "@/lib/journeyProgress";
import { getRouteProgression } from "@/lib/routeProgression";
import { usePetRegistryStore } from "@/lib/registry";
import { useStore, type PetType } from "@/lib/store";
import {
  Activity,
  Beaker,
  ArrowLeft,
  ChevronRight,
  Shapes,
  SlidersHorizontal,
  Compass,
  Dna,
  Gamepad2,
  Rocket,
  Wrench,
  Move,
  Shield,
  Shirt,
  Sparkles,
  UserCircle,
  Zap,
} from "lucide-react";
import Link from "next/link";
import type { SceneCue } from "@/pet/alive/sceneCue";
import { CARE_RESPONSE_MS } from "@/pet/alive/careCues";
import { useCallback, useEffect, useRef, useState } from "react";

const PET_FORM_LABELS: Record<PetType, string> = {
  auralia: "Auralia Companion",
  evolved: "Evolved / Body Forge",
  geometry: "Geometry / Sri Yantra",
};

type AdvancedTab = "form" | "systems" | "stats" | "links";

const LAB_SECTIONS = [
  { id: "form", icon: Shapes },
  { id: "systems", icon: SlidersHorizontal },
  { id: "stats", icon: Activity },
  { id: "links", icon: Compass },
] as const;

// One neutral control style for the whole lab; a single cyan accent marks the
// active choice so the panel reads as one system instead of a colour grid.
const CONTROL_IDLE =
  "min-h-11 h-auto whitespace-normal gap-2 border-slate-700/70 bg-slate-900/70 text-slate-300 hover:border-slate-600 hover:bg-slate-800 hover:text-white";
const CONTROL_ACTIVE =
  "min-h-11 h-auto whitespace-normal gap-2 border-cyan-400/70 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25 hover:text-white";

const controlClass = (active: boolean) =>
  active ? CONTROL_ACTIVE : CONTROL_IDLE;

const SECTION_LABEL =
  "text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400";

export default function PetPage() {
  const copy = useAppCopy();
  const t = copy.pet;
  const startTick = useStore((s) => s.startTick);
  const stopTick = useStore((s) => s.stopTick);
  const evolution = useStore((s) => s.evolution);
  const lastAction = useStore((s) => s.lastAction);
  const lastActionAt = useStore((s) => s.lastActionAt);
  const petType = useStore((s) => s.petType);
  const setPetType = useStore((s) => s.setPetType);
  const activeRecord = usePetRegistryStore((state) => state.activeRecord);
  const dnaImprint = useDnaImprint();
  const petStep = getRouteProgression("pet");
  const [showAddonPanel, setShowAddonPanel] = useState(false);
  const [showProfilePanel, setShowProfilePanel] = useState(false);
  const [showEvolutionPanel, setShowEvolutionPanel] = useState(false);
  const [showBreedingPanel, setShowBreedingPanel] = useState(false);
  const [addonEditMode, setAddonEditMode] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [shopItem, setShopItem] = useState<string | null>(null);
  useEffect(() => {
    const item = new URLSearchParams(window.location.search).get("wardrobe");
    if (!item) return;
    const frame = requestAnimationFrame(() => {
      setShopItem(item === "open" ? null : item);
      setWardrobeOpen(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const [addonsInitialized, setAddonsInitialized] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [advancedTab, setAdvancedTab] = useState<AdvancedTab | null>(null);
  const [showStageTools, setShowStageTools] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const labBodyRef = useRef<HTMLDivElement>(null);
  const labBackRef = useRef<HTMLButtonElement>(null);
  const [showCertificate, setShowCertificate] = useState(false);
  const [checkInCue, setCheckInCue] = useState<SceneCue | null>(null);
  const [showWellnessSync, setShowWellnessSync] = useState(false);
  useJourneyProgressTracker("pet", { completeOnVisit: true });

  const imprintAccentClass =
    dnaImprint?.selectedSeed === "red"
      ? "via-rose-950/50"
      : dnaImprint?.selectedSeed === "blue"
        ? "via-cyan-950/45"
        : dnaImprint?.selectedSeed === "black"
          ? "via-emerald-950/35"
          : "via-purple-950/30";

  useEffect(() => {
    startTick();
    return () => stopTick();
  }, [startTick, stopTick]);

  // Caring for the pet gently prompts the user's own self-care, at most
  // once per hour. The prompt waits until the pet has finished reacting to
  // the care action, so its dialog never covers that reaction.
  useEffect(() => {
    if (!lastAction || !lastActionAt) return;
    const PROMPT_KEY = "metapet-wellness-sync-prompted-at";
    const lastPrompt = Number(window.localStorage.getItem(PROMPT_KEY) ?? 0);
    if (lastActionAt - lastPrompt < 60 * 60 * 1000) return;
    const id = window.setTimeout(() => {
      window.localStorage.setItem(PROMPT_KEY, String(lastActionAt));
      setShowWellnessSync(true);
    }, CARE_RESPONSE_MS);
    return () => window.clearTimeout(id);
  }, [lastAction, lastActionAt]);

  // Initialize starter addons on first load.
  useEffect(() => {
    if (!addonsInitialized) {
      initializeStarterAddons().then((result) => {
        if (result.success) {
          console.log(
            `Addon system initialized! Created ${result.addonsCreated} starter addons.`,
          );
          setAddonsInitialized(true);
        }
      });
    }
  }, [addonsInitialized]);

  const openFamily = useCallback(() => {
    setShowAdvanced(true);
    setAdvancedTab("systems");
    setShowProfilePanel(false);
    setShowAddonPanel(false);
    setShowEvolutionPanel(false);
    setShowBreedingPanel(true);
  }, []);

  // Deep links reveal existing panels; they never switch or replace the pet.
  useEffect(() => {
    const reveal = () => {
      if (window.location.hash === "#family") openFamily();
      else if (window.location.hash === "#certificate") setShowCertificate(true);
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [openFamily]);

  useEffect(() => {
    if (!showAdvanced) return;
    labBodyRef.current?.scrollTo(0, 0);
    labBackRef.current?.focus({ preventScroll: true });
  }, [advancedTab, showAdvanced]);

  const handleToggleProfilePanel = () => {
    setShowProfilePanel((prev) => {
      const next = !prev;
      if (next) {
        setShowAddonPanel(false);
        setShowEvolutionPanel(false);
        setShowBreedingPanel(false);
      }
      return next;
    });
  };

  const handleToggleAddonPanel = () => {
    setShowAddonPanel((prev) => {
      const next = !prev;
      if (next) {
        setShowProfilePanel(false);
        setShowEvolutionPanel(false);
        setShowBreedingPanel(false);
      }
      return next;
    });
  };

  const handleToggleEvolutionPanel = () => {
    setShowEvolutionPanel((prev) => {
      const next = !prev;
      if (next) {
        setShowProfilePanel(false);
        setShowAddonPanel(false);
        setShowBreedingPanel(false);
      }
      return next;
    });
  };

  const handleToggleBreedingPanel = () => {
    setShowBreedingPanel((prev) => {
      const next = !prev;
      if (next) {
        setShowProfilePanel(false);
        setShowAddonPanel(false);
        setShowEvolutionPanel(false);
      }
      return next;
    });
  };

  const closePanels = () => {
    setShowAddonPanel(false);
    setShowProfilePanel(false);
    setShowEvolutionPanel(false);
    setShowBreedingPanel(false);
  };

  const closeLab = () => {
    setShowAdvanced(false);
    setAdvancedTab(null);
    closePanels();
  };

  const openStageTools = (edit: boolean) => {
    setAddonEditMode(edit);
    setShowStageTools(true);
    closeLab();
    requestAnimationFrame(() => {
      stageRef.current?.scrollIntoView({ block: "start" });
      stageRef.current?.focus({ preventScroll: true });
    });
  };

  const selectPetRuntime = (nextPetType: PetType) => {
    setPetType(nextPetType);
    if (nextPetType !== "auralia") {
      setAddonEditMode(false);
      setShowAddonPanel(false);
    }
  };

  // Switching form changes the renderer, never the companion identity.
  const petName = activeRecord?.name ?? t.awakening;
  const petId = activeRecord?.petId ?? "registration-pending";

  return (
    <div
      className={`phone-pet min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-slate-950 ${imprintAccentClass} to-slate-900 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-[calc(6rem+env(safe-area-inset-bottom))]`}
    >
      <div
        className={`flex min-h-[calc(100dvh-11rem)] flex-col items-center justify-start p-3 transition-[padding] sm:p-4 ${wardrobeOpen ? "lg:pr-[480px]" : ""}`}
      >
        <div className="flex h-full w-full max-w-4xl flex-col overflow-hidden rounded-[1.75rem] border border-slate-700/50 bg-slate-900/80 shadow-2xl backdrop-blur-sm sm:rounded-3xl">
          <div className="border-b border-slate-800/80 bg-slate-950/70 px-4 py-4 sm:px-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/75">
                  {t.bondLayer} · {t.forms[petType] ?? PET_FORM_LABELS[petType]}
                </p>
                <p className="text-sm text-zinc-200">{t.summary}</p>
                {dnaImprint ? (
                  <div className="rounded-2xl border border-cyan-400/20 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-100">
                    {t.dnaLatest}{" "}
                    <strong>{dnaImprint.resonanceClass}</strong> {t.dnaFrom}{" "}
                    <strong>{dnaImprint.selectedSeed}</strong> {t.dnaStrand}{" "}
                    <strong>{dnaImprint.completedMode}</strong> {t.dnaMode}
                    <Link
                      href="/digital-dna"
                      className="ml-2 font-semibold text-cyan-200 underline underline-offset-4"
                    >
                      {t.dnaReopen}
                    </Link>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    {t.dnaNone}
                  </p>
                )}
              </div>

              <div className="flex flex-shrink-0 flex-col items-stretch gap-2 sm:items-end">
                <Button
                  type="button"
                  onClick={() => setWardrobeOpen(true)}
                  className="gap-2 border border-cyan-400/40 bg-gradient-to-r from-cyan-600 to-fuchsia-600 text-white hover:from-cyan-500 hover:to-fuchsia-500"
                >
                  <Shirt className="h-4 w-4" />
                  {t.wardrobe}
                </Button>
                {activeRecord && (
                  <Button asChild variant="outline" className="min-h-11 border-amber-300/40 text-amber-200">
                    <Link href="/expressions">Open Expressions</Link>
                  </Button>
                )}
                <RouteTutorialControls
                  scope="pet"
                  buttonLabel={t.replayTutorial}
                  className="self-start text-cyan-200 hover:text-white sm:self-end"
                />
              </div>
            </div>
          </div>

          <div
            ref={stageRef}
            tabIndex={-1}
            className={`relative scroll-mt-4 flex-1 bg-gradient-to-br from-slate-900 ${imprintAccentClass} to-slate-900 ${wardrobeOpen ? "max-h-[38vh] overflow-hidden lg:max-h-none" : ""}`}
          >
            {showStageTools && (
              <div className="flex justify-end p-2">
                <Button variant="outline" onClick={() => {
                  setShowStageTools(false);
                  setAddonEditMode(false);
                }}>
                  Close pet tools
                </Button>
              </div>
            )}
            <PetRuntimeStage
              interactivePerformance
              sceneCue={checkInCue}
              addonEditMode={addonEditMode}
              onAddonEditModeChange={setAddonEditMode}
              showAdvanced={showStageTools}
            />
          </div>

          <div className="flex-shrink-0 border-t border-slate-700/50 bg-slate-900/90 p-4 sm:p-6">
            {/* Care buttons sit directly under the stage so the pet stays in view while it reacts. */}
            <HUD mode="simple" />
            <PetResponseOverlay enableAudio={true} enableAnticipation={true} />
            <MoodCheckIn daily showCompanion={false} onCue={setCheckInCue} className="mt-4" />
            <div className="mt-4 space-y-3"><PetMathRhythm /><PetPhysicsPlayground /></div>
            <nav aria-label={t.adventures} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Link href="/app/activities?tab=games" className={`${CONTROL_IDLE} flex items-center justify-center rounded-lg border px-3 py-2 font-semibold`}><Gamepad2 aria-hidden="true" className="size-5 shrink-0 text-cyan-200" />{t.playGame}</Link>
              <Link href="/app/activities?tab=vimana" className={`${CONTROL_IDLE} flex items-center justify-center rounded-lg border px-3 py-2 font-semibold`}><Rocket aria-hidden="true" className="size-5 shrink-0 text-cyan-200" />{t.exploreTogether}</Link>
              <Link href="/project-forge" className={`${CONTROL_IDLE} flex items-center justify-center rounded-lg border px-3 py-2 font-semibold`}><Wrench aria-hidden="true" className="size-5 shrink-0 text-cyan-200" />{t.makeSomething}</Link>
              {!IS_SCHOOLS_PROFILE && <a href={SYMBIOSIS_PATH} className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-cyan-400/75 bg-cyan-950 px-3 py-2 font-semibold tracking-wider text-cyan-100 hover:bg-cyan-900 sm:col-span-3"><Shield aria-hidden="true" className="size-5" />SYMBIOSIS</a>}
            </nav>
            <div className="mt-3 flex flex-wrap gap-2">
              {!IS_SCHOOLS_PROFILE && <Link href="/app/world-lab" className={`${CONTROL_IDLE} inline-flex items-center rounded-lg border px-3 py-2`}><Beaker aria-hidden="true" className="size-5 shrink-0 text-teal-200" /> Mathematical World Lab</Link>}
              {!IS_SCHOOLS_PROFILE && <Link href={CREEK_PATH} className={`${CONTROL_IDLE} inline-flex items-center rounded-lg border px-3 py-2`}>Creek Crossing</Link>}
              <Link href="/pet#family" onClick={openFamily} className={`${CONTROL_IDLE} inline-flex items-center rounded-lg border px-3 py-2`}>{t.family}</Link>
              <CertificateButton variant="outline" onClick={() => setShowCertificate(true)} className={CONTROL_IDLE} />
            </div>
            <div className="mt-6 border-t border-slate-800/80 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAdvanced(true)}
                className="min-h-11 w-full justify-between border-slate-700 bg-slate-900/70 text-slate-200 hover:bg-slate-800"
                aria-haspopup="dialog"
              >
                <span className="font-semibold">{t.lab}</span>
                <span className="sr-only">
                  {" "}
                  {t.labHint}
                </span>
                <ChevronRight className="h-4 w-4" aria-hidden />
              </Button>

              {showAdvanced && (
                <ViewportDialog label={t.lab} onClose={closeLab}>
                  <header className="flex shrink-0 items-center gap-3 border-b border-slate-800 px-3 py-2">
                    <Button
                      ref={labBackRef}
                      type="button"
                      variant="ghost"
                      className="min-h-11 gap-2"
                      onClick={() => {
                        if (!advancedTab) {
                          closeLab();
                          return;
                        }
                        closePanels();
                        setAdvancedTab(null);
                      }}
                    >
                      <ArrowLeft className="size-4" aria-hidden />
                      {advancedTab ? copy.nav.back : "Back to Pet"}
                    </Button>
                    <h2 className="min-w-0 text-sm font-semibold sm:text-base">
                      {advancedTab ? t.tabs[advancedTab].label : t.labSections}
                    </h2>
                    {advancedTab && (
                      <Button variant="ghost" className="ml-auto min-h-11" onClick={closeLab}>
                        Close
                      </Button>
                    )}
                  </header>
                  <div ref={labBodyRef} className="min-h-0 overflow-y-auto overscroll-contain p-4">
                    {!advancedTab && (
                      <div className="grid grid-cols-2 gap-3">
                        {LAB_SECTIONS.map(({ id, icon: Icon }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setAdvancedTab(id)}
                            className="flex min-h-20 flex-col items-start justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-left font-semibold hover:border-cyan-500 hover:bg-cyan-950 focus-visible:outline-2 focus-visible:outline-cyan-300"
                          >
                            <Icon className="size-5 text-cyan-300" aria-hidden />
                            {t.tabs[id].label}
                          </button>
                        ))}
                      </div>
                    )}

                    {advancedTab === "form" && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <p className={SECTION_LABEL}>{t.activeEngine}</p>
                          <div className="grid gap-2 sm:grid-cols-3">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => selectPetRuntime("auralia")}
                              aria-pressed={petType === "auralia"}
                              className={controlClass(petType === "auralia")}
                            >
                              Auralia Companion
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => selectPetRuntime("evolved")}
                              aria-pressed={petType === "evolved"}
                              className={controlClass(petType === "evolved")}
                            >
                              Evolved / Body Forge
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => selectPetRuntime("geometry")}
                              aria-pressed={petType === "geometry"}
                              className={controlClass(petType === "geometry")}
                            >
                              Geometry / Sri Yantra
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-2 border-t border-slate-800/80 pt-4">
                          <p className={SECTION_LABEL}>{t.buildBody}</p>
                          <Button asChild variant="outline" size="sm" className={CONTROL_IDLE}>
                            <Link href="/body-forge">Open Body Forge</Link>
                          </Button>
                        </div>
                      </div>
                    )}

                    {advancedTab === "systems" && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleToggleProfilePanel}
                            className={controlClass(showProfilePanel)}
                          >
                            <Shield className="h-4 w-4" />
                            Profile
                          </Button>
                          {petType === "auralia" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleToggleAddonPanel}
                              className={controlClass(showAddonPanel)}
                            >
                              <Sparkles className="h-4 w-4" />
                              Addons
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleToggleEvolutionPanel}
                            className={controlClass(showEvolutionPanel)}
                          >
                            <Zap className="h-4 w-4" />
                            Evolution
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleToggleBreedingPanel}
                            className={controlClass(showBreedingPanel)}
                          >
                            <Dna className="h-4 w-4" />
                            Breed Geometry
                          </Button>
                          {petType === "auralia" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openStageTools(true)}
                              className={controlClass(addonEditMode)}
                            >
                              <Move className="h-4 w-4" />
                              Edit Auralia
                            </Button>
                          )}
                          <CertificateButton
                            variant="outline"
                            size="sm"
                            onClick={() => setShowCertificate(true)}
                            className={CONTROL_IDLE}
                          />
                          <Button variant="outline" className={CONTROL_IDLE} onClick={() => openStageTools(false)}>
                            <Sparkles className="size-4" aria-hidden />
                            Pet tools
                          </Button>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                          {showProfilePanel && (
                            <PetProfilePanel
                              petId={petId}
                              petName={petName}
                              record={activeRecord}
                              editMode={petType === "auralia" && addonEditMode}
                              onEditModeChange={(edit) => {
                                if (edit) openStageTools(true);
                                else setAddonEditMode(false);
                              }}
                            />
                          )}
                          {petType === "auralia" && showAddonPanel && (
                            <AddonInventoryPanel />
                          )}
                          {showEvolutionPanel && (
                            <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-4 md:col-span-2">
                              <EvolutionPanel />
                            </div>
                          )}
                          {showBreedingPanel && (
                            <div id="companion-family" className="scroll-mt-20 md:col-span-2">
                              <BreedingChamber />
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {advancedTab === "stats" && (
                      <HUDAdvancedStats />
                    )}

                    {advancedTab === "links" && (
                      <div className="flex flex-wrap gap-2">
                        {!ENABLE_CHILD_SAFE_BASELINE && (
                          <>
                            <Link href="/app/activities">
                              <Button
                                variant="outline"
                                size="sm"
                                className={CONTROL_IDLE}
                              >
                                <Compass className="h-4 w-4" />
                                Compass Wheel
                              </Button>
                            </Link>
                            <Link href="/identity">
                              <Button
                                variant="outline"
                                size="sm"
                                className={CONTROL_IDLE}
                              >
                                <UserCircle className="h-4 w-4" />
                                Identity
                              </Button>
                            </Link>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </ViewportDialog>
              )}

              <div className="mt-4 space-y-3">
                <Link href="/project-forge" className="inline-flex min-h-11 items-center rounded-lg border border-teal-400/60 bg-teal-950/30 px-4 py-2 font-semibold text-teal-100 hover:bg-teal-900/50"><Wrench aria-hidden="true" className="mr-2 size-5 shrink-0" />{t.projectForge}</Link>
                <ForgeMemoryBadge petId={petId} />
              </div>
              <RouteProgressionCard route="pet" className="mt-4" />
            </div>
          </div>
        </div>
      </div>

      <RegistrationCertificate
        record={activeRecord}
        petId={petId}
        petName={petName}
        crest={activeRecord?.crest ?? null}
        heptaCode={activeRecord?.heptaCode?.digits ?? null}
        createdAt={activeRecord?.createdAt ?? evolution.birthTime}
        evolutionState={activeRecord?.evolution.state ?? evolution.state}
        isOpen={showCertificate}
        onClose={() => setShowCertificate(false)}
      />

      <WellnessSync
        isOpen={showWellnessSync}
        onClose={() => setShowWellnessSync(false)}
        lastAction={lastAction}
      />

      <LivingWardrobe
        key={activeRecord?.petId}
        isOpen={wardrobeOpen}
        initialItem={shopItem}
        onClose={() => { setWardrobeOpen(false); setShopItem(null); }}
        form={petType}
      />
    </div>
  );
}
