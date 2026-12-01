"use client";

import type { MathSignature } from "@/lib/moss60/living/core";
import { Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function HearWave({ first, second, signature, className, mix }: {
  first: number; second: number; signature: MathSignature; className: string; mix?: number;
}) {
  const context = useRef<AudioContext | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => () => { if (context.current) void context.current.close(); }, []);

  async function play() {
    try {
      const audio = context.current ??= new AudioContext();
      await audio.resume();
      const time = audio.currentTime;
      const volume = audio.createGain();
      volume.gain.setValueAtTime(0, time);
      volume.gain.linearRampToValueAtTime(.06, time + .05);
      volume.gain.exponentialRampToValueAtTime(.001, time + .85);
      volume.connect(audio.destination);
      const real = new Float32Array(10);
      const imaginary = new Float32Array(10);
      imaginary[first] = 32;
      if (second) {
        imaginary[second] += mix === undefined ? 20 : 32 * (24 / 34) * mix;
        for (const term of mix === undefined ? signature.harmonics : []) {
          real[term.frequency] += 20 * term.cos;
          imaginary[term.frequency] += 20 * term.sin;
        }
      }
      const tone = audio.createOscillator();
      tone.setPeriodicWave(audio.createPeriodicWave(real, imaginary));
      tone.frequency.value = 110;
      tone.connect(volume);
      tone.start(time);
      tone.stop(time + .88);
      tone.onended = () => { tone.disconnect(); volume.disconnect(); };
      setStatus("");
    } catch {
      setStatus("Sound is unavailable on this device.");
    }
  }

  return <><button type="button" className={className} onClick={() => void play()}>
    <Volume2 className="mr-1 inline" size={17} aria-hidden="true" />Hear waves
  </button>{status && <span role="status">{status}</span>}</>;
}
