"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { handshakeScore } from "@/lib/symbiosis/harmonicScore";

export function useHandshakeAudio(reduced: boolean) {
  const audio = useRef<AudioContext>(null);
  const [armed, setArmed] = useState<AudioContext | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  const close = useCallback(() => {
    const context = audio.current;
    audio.current = null;
    if (context && context.state !== "closed") void context.close().catch(() => undefined);
  }, []);

  useEffect(() => close, [close]);
  useEffect(() => { if (reduced) close(); }, [reduced, close]);

  async function toggle() {
    if (audio.current) {
      close();
      setArmed(null);
      return;
    }
    if (reduced) return;
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      audio.current = context;
      await context.resume();
      if (audio.current === context) setArmed(context);
    } catch {
      if (!context || audio.current === context) {
        close();
        setArmed(null);
        setUnavailable(true);
      }
    }
  }

  function play(first: string, second: string, transcript: string) {
    const context = audio.current;
    if (!context || context.state !== "running" || reduced) return;
    try {
      const now = context.currentTime + 0.025;
      for (const note of handshakeScore(first, second, transcript)) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.frequency.value = note.frequency;
        gain.connect(context.destination);
        oscillator.connect(gain);
        const start = now + note.start;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(note.level, start + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration);
        oscillator.start(start);
        oscillator.stop(start + note.duration);
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      }
    } catch { /* Audio can become unavailable independently of the handshake. */ }
  }

  return { enabled: Boolean(armed && armed.state !== "closed" && !reduced), unavailable, toggle, play };
}
