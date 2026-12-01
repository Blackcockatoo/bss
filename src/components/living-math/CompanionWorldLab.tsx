"use client";

import { companionSignature } from "@/lib/moss60/living/creature";
import { readMathMemory, rememberMath } from "@/lib/moss60/living/memory";
import type { WorldId } from "@/lib/moss60/living/worlds";
import { usePetRegistryStore } from "@/lib/registry/runtime";
import { useStore } from "@/lib/store";
import { WorldLab } from "./WorldLab";

export function CompanionWorldLab({ initial }: { initial: WorldId }) {
  const record = usePetRegistryStore(state => state.activeRecord);
  const genome = useStore(state => state.genome);
  const feed = useStore(state => state.feed);
  const petId = record?.petId ?? null;
  return <WorldLab key={petId} initial={initial} source={{
    mode: "companion", petId, feed, signature: companionSignature(record?.genome ?? genome),
    read: () => readMathMemory(petId),
    write: input => rememberMath(petId, input),
  }} />;
}
