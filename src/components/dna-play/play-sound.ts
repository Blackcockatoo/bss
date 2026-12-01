"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MOSS_SCALE, MOSS_STRANDS, type MossStrandKey } from "@/lib/moss60/strandSequences";

const STRANDS: MossStrandKey[] = ["red", "blue", "black"];
const PITCH: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function patternDigit(position: number, strand = position): number {
  const sequence = MOSS_STRANDS[STRANDS[strand % STRANDS.length]];
  return Number(sequence[position % sequence.length]);
}

export function usePlaySound() {
  const [enabled, setEnabled] = useState(true);
  const context = useRef<AudioContext | null>(null);
  const voices = useRef(new Set<OscillatorNode>());
  const generation = useRef(0);

  const stop = useCallback(() => {
    generation.current += 1;
    for (const voice of voices.current) voice.stop();
    voices.current.clear();
  }, []);

  useEffect(() => () => {
    stop();
    if (context.current) void context.current.close().catch(() => undefined);
    context.current = null;
  }, [stop]);

  const play = useCallback(async (
    digits: readonly number[],
    voice: OscillatorType = "sine",
    spacing = 0.23,
  ) => {
    if (!enabled || typeof AudioContext === "undefined") return;
    stop();
    const request = generation.current;
    try {
      const audio = context.current ?? (context.current = new AudioContext());
      if (audio.state === "suspended") await audio.resume();
      if (request !== generation.current || audio.state !== "running") return;
      const start = audio.currentTime + 0.02;
      for (const [index, digit] of digits.entries()) {
        const note = MOSS_SCALE[digit];
        const midi = (Number(note[1]) + 1) * 12 + PITCH[note[0]];
        const at = start + index * spacing;
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.type = voice;
        oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
        gain.gain.setValueAtTime(0.001, at);
        gain.gain.exponentialRampToValueAtTime(voice === "square" ? 0.04 : 0.12, at + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, at + 0.19);
        oscillator.connect(gain);
        gain.connect(audio.destination);
        voices.current.add(oscillator);
        oscillator.onended = () => {
          voices.current.delete(oscillator);
          oscillator.disconnect();
          gain.disconnect();
        };
        oscillator.start(at);
        oscillator.stop(at + 0.2);
      }
    } catch {
      // The drawing and games are playable when the device blocks audio.
    }
  }, [enabled, stop]);

  function toggle() {
    if (enabled) stop();
    setEnabled(!enabled);
  }

  return { enabled, toggle, play, stop };
}

export type PlaySound = ReturnType<typeof usePlaySound>["play"];
