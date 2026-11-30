"use client";

import { useEffect, useRef, useState } from "react";
import { Square, Volume2 } from "lucide-react";

/** Read app instructions with an on-device voice, when the browser provides one. */
export function ReadAloud({
  text,
  className,
}: { text: string; className?: string }) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  const [speaking, setSpeaking] = useState(false);
  const active = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const speech = window.speechSynthesis;
    const loadVoice = () => {
      const voices = speech
        .getVoices()
        .filter((candidate) => candidate.localService);
      setVoice(
        voices.find((candidate) => candidate.lang === "en-AU") ??
          voices.find((candidate) => /^en\b/.test(candidate.lang)),
      );
    };

    loadVoice();
    speech.addEventListener("voiceschanged", loadVoice);
    return () => {
      speech.removeEventListener("voiceschanged", loadVoice);
      if (active.current) {
        active.current = null;
        speech.cancel();
      }
    };
  }, []);

  if (!voice) return null;

  function read() {
    if (!voice) return;
    const speech = window.speechSynthesis;
    if (active.current) {
      active.current = null;
      speech.cancel();
      setSpeaking(false);
      return;
    }

    const words = new SpeechSynthesisUtterance(text);
    words.voice = voice;
    words.lang = voice.lang;
    words.rate = 0.88;
    words.onend = words.onerror = () => {
      if (active.current !== words) return;
      active.current = null;
      setSpeaking(false);
    };
    active.current = words;
    setSpeaking(true);
    speech.speak(words);
  }

  const Icon = speaking ? Square : Volume2;
  return (
    <button type="button" onClick={read} className={className}>
      <Icon aria-hidden="true" size={20} />{" "}
      {speaking ? "Stop reading" : "Read to me"}
    </button>
  );
}
