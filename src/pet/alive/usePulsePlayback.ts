"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import type { SceneCue } from "./sceneCue";

const defaultTiming = { beatMs: 480, restMs: 240 };
const beatExpression = { auralia: "yes", evolved: "happy", geometry: "resonance" } as const;

export function usePulsePlayback(onCue: (cue: SceneCue | null) => void) {
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [played, setPlayed] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => () => clearTimeout(pending.current), []);

  function stop() {
    clearTimeout(pending.current);
    setPlayed(0);
    setPlaying(false);
    onCue(null);
  }

  function play(groups: readonly number[], { beatMs, restMs } = defaultTiming) {
    clearTimeout(pending.current);
    setPlayed(0);
    setPlaying(true);
    let count = 0;
    function tap(group: number, beat: number) {
      const form = useStore.getState().petType;
      setPlayed(++count);
      onCue({
        expression: beatExpression[form],
        description: `Group ${group + 1}, beat ${beat + 1} of ${groups[group]}.`,
        duration: beatMs - 30,
        intensity: beat === 0 ? .93 : .66,
      });
      const endOfGroup = beat + 1 === groups[group];
      pending.current = setTimeout(() => {
        if (endOfGroup && group + 1 === groups.length) setPlaying(false);
        else if (endOfGroup) tap(group + 1, 0);
        else tap(group, beat + 1);
      }, beatMs + (endOfGroup ? restMs : 0));
    }

    tap(0, 0);
  }

  return { played, playing, play, stop };
}
