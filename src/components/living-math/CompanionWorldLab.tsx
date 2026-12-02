"use client";

import { useState } from "react";
import { readHabitat, updateHabitat } from "@/lib/moss60/living/habitat";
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
  return <WithGardenSeed key={petId} petId={petId} initial={initial} feed={feed} signature={companionSignature(record?.genome ?? genome)} />;
}

function WithGardenSeed({ petId, initial, feed, signature }: {
  petId: string | null; initial: WorldId; feed: () => void; signature: ReturnType<typeof companionSignature>;
}) {
  const [seed, setSeed] = useState(() => petId ? readHabitat(petId).seed : "unseen");
  return <WorldLab initial={initial} source={{
    mode: "companion", petId, feed, signature,
    creek: {
      seed,
      plant() {
        if (!petId || updateHabitat(petId, { type: "plant" })?.seed !== "planted") return false;
        setSeed("planted");
        return true;
      },
    },
    read: () => readMathMemory(petId),
    write: input => rememberMath(petId, input),
  }} />;
}
