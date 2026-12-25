'use client';

import { LearnedCompanionMotion } from './LearnedCompanionMotion';
import AuraliaMetaPet from '@/components/AuraliaMetaPet';
import { GeometryAvatarRenderer } from '@/components/GeometryAvatarRenderer';
import { VisualDNAPet } from '@/components/VisualDNAPet';
import { PetRuntimeDiagnostics } from '@/components/dev/PetRuntimeDiagnostics';
import { AliveControls } from "@/pet/alive/AliveControls";
import { ENFORCE_CHILD_SAFE_BOUNDARY } from "@/lib/env/features";
import { AliveProvider, SceneCuePlayer } from "@/pet/alive/AliveContext";
import { usePetRegistryStore } from "@/lib/registry/runtime";
import { useStore } from '@/lib/store';
import type { SceneCue } from "@/pet/alive/sceneCue";
import { useCallback, useSyncExternalStore } from 'react';
import { DEFAULT_VITALS } from "@/vitals";
import { CARE_APPEARANCE_WINDOW_MS, MEAL_SETTLE_MS, resolveCareAppearance } from "@/pet/careAppearance";
import { PetCareStatus } from "./PetCareAppearance";

const subscribeToClientReady = () => () => {};
const getClientReadySnapshot = () => true;
const getServerReadySnapshot = () => false;

interface PetRuntimeStageProps {
  compact?: boolean;
  addonEditMode?: boolean;
  onAddonEditModeChange?: (enabled: boolean) => void;
  showAdvanced?: boolean;
  interactivePerformance?: boolean;
  sceneCue?: SceneCue | null;
}

/**
 * The one authoritative pet-stage switch used by the canonical /pet route.
 *
 * Auralia, Evolved (Visual DNA / Body Forge), and Geometry (Sri Yantra) are
 * three renderers of the same companion state. Moss60 is NOT a renderer: it
 * is the movement/identity performance layer that drives the Evolved body.
 * Keeping this decision in one component prevents route navigation from
 * silently swapping the companion identity or runtime.
 */
export function PetRuntimeStage({
  compact = false,
  addonEditMode,
  onAddonEditModeChange,
  showAdvanced = false,
  interactivePerformance = false,
  sceneCue,
}: PetRuntimeStageProps) {
  const clientReady = useSyncExternalStore(
    subscribeToClientReady,
    getClientReadySnapshot,
    getServerReadySnapshot,
  );
  const petType = useStore((state) => state.petType);
  const record = usePetRegistryStore(state => state.activeRecord);
  const vitals = useStore(state => state.vitals) ?? DEFAULT_VITALS;
  const liveAction = useStore(state => state.lastAction);
  const liveActionAt = useStore(state => state.lastActionAt);
  const action = liveAction ?? record?.carePose?.action;
  const actionAt = liveAction ? liveActionAt : record?.carePose?.at ?? 0;
  const windowMs = action ? CARE_APPEARANCE_WINDOW_MS[action] ?? 0 : 0;
  const endsAt = actionAt && windowMs ? actionAt + windowMs : 0;
  const settlesAt = action === "feed" && endsAt ? actionAt + MEAL_SETTLE_MS : 0;
  const readRecent = useCallback(() => {
    const now = Date.now();
    if (now >= endsAt || (!liveAction && actionAt > now)) return null;
    if (action === "feed") return now < settlesAt ? "feed" : "fed-rest";
    return action === "sleep" ? action : null;
  }, [action, actionAt, endsAt, liveAction, settlesAt]);
  const subscribeToRecent = useCallback((notify: () => void) => {
    const now = Date.now();
    const timers = [settlesAt, endsAt]
      .filter((boundary) => boundary > now)
      .map((boundary) => window.setTimeout(notify, boundary - now));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [endsAt, settlesAt]);
  const recent = useSyncExternalStore(subscribeToRecent, readRecent, () => null);
  const careAppearance = resolveCareAppearance(vitals, recent);

  function withPerformance(children: React.ReactNode) {
    if (!interactivePerformance || !record || ENFORCE_CHILD_SAFE_BOUNDARY ||
      !/^\/pet\/?$/.test(window.location.pathname) ||
      /(^|\.)metapet\.school\.?$/i.test(window.location.hostname)) return children;
    return <AliveProvider key={`${record.petId}:${petType}:${record.genomeHash?.redHash ?? ""}:${record.genomeHash?.blueHash ?? ""}:${record.genomeHash?.blackHash ?? ""}`} record={record} form={petType} editing={Boolean(addonEditMode)}
      resting={careAppearance === "cocoon"} controls={<AliveControls petId={record.petId} />}>
      <SceneCuePlayer cue={sceneCue} />
      {children}
    </AliveProvider>;
  }

  // Auralia and the DNA renderers use time, canvas, and reduced-motion state.
  // Keep them out of the server snapshot so hydration is deterministic, then
  // mount exactly one authoritative renderer as soon as the client is ready.
  if (!clientReady || (interactivePerformance && !record)) {
    return (
      <div
        data-testid="pet-runtime-loading"
        role="status"
        className="flex min-h-[400px] items-center justify-center text-sm text-cyan-200/75 sm:min-h-[520px]"
      >
        Preparing companion form…
      </div>
    );
  }

  if (petType === 'auralia') {
    return withPerformance(
      <div
        data-testid="auralia-pet-runtime"
        data-care-appearance={careAppearance}
        className="relative h-full min-h-[400px] sm:min-h-[520px]"
      >
        <PetCareStatus appearance={careAppearance} />
        <PetRuntimeDiagnostics />
        <LearnedCompanionMotion><AuraliaMetaPet
          addonEditMode={addonEditMode}
          onAddonEditModeChange={onAddonEditModeChange}
          showAdvanced={showAdvanced}
          careAppearance={careAppearance}
        /></LearnedCompanionMotion>
      </div>
    );
  }

  if (petType === 'geometry') {
    return withPerformance(
      <div
        data-testid="geometry-pet-runtime"
        data-care-appearance={careAppearance}
        className="relative flex h-full min-h-[520px] items-center justify-center p-3 sm:p-5"
      >
        <PetCareStatus appearance={careAppearance} />
        <PetRuntimeDiagnostics />
        <LearnedCompanionMotion><GeometryAvatarRenderer animated compact={compact} showPersonality={!compact} careAppearance={careAppearance} /></LearnedCompanionMotion>
      </div>
    );
  }

  return withPerformance(
    <div
      data-testid="visual-dna-pet-runtime"
      data-care-appearance={careAppearance}
      className="relative flex h-full min-h-[520px] items-center justify-center p-3 sm:p-5"
    >
      <PetCareStatus appearance={careAppearance} />
      <PetRuntimeDiagnostics />
      <LearnedCompanionMotion><VisualDNAPet showReadout={!compact} careAppearance={careAppearance} className="w-full max-w-3xl" /></LearnedCompanionMotion>
    </div>
  );
}
