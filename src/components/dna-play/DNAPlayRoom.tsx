"use client";

import { useId, useState } from "react";
import { VisualCue } from "@/components/VisualCue";
import { usePlaySound } from "./play-sound";
import { WiggleInk } from "./WiggleInk";
import { PatternFireworks } from "./PatternFireworks";
import { SnakeRelay } from "./SnakeRelay";
import styles from "./play.module.css";

const TOYS = [
  { id: "wiggle", name: "Wiggle Ink", icon: "🎨", action: "Draw a creature" },
  { id: "fireworks", name: "Pattern Fireworks", icon: "🎆", action: "Build a sky show" },
  { id: "snake", name: "DNA Snake Relay", icon: "🐍", action: "Build a trail and drive" },
] as const;
type Toy = (typeof TOYS)[number]["id"];

export function DNAPlayRoom() {
  const id = useId();
  const [toy, setToy] = useState<Toy>("wiggle");
  const { enabled, toggle, play, stop } = usePlaySound();

  return (
    <div className={styles.room}>
      <div className={styles.heading}>
        <div>
          <h1>Play together</h1>
          <p>Make something wild. Pass it on and see what your friend does with it.</p>
        </div>
        <button type="button" aria-label="Play sound" aria-pressed={enabled} onClick={toggle}>
          Sound {enabled ? "on" : "off"}
        </button>
      </div>
      <nav className={styles.picker} aria-label="Play tools">
        {TOYS.map(({ id: key, name, icon, action }) => (
          <button key={key} type="button" aria-pressed={toy === key} aria-controls={id + key}
            onClick={() => { if (toy !== key) stop(); setToy(key); }}>
            <span aria-hidden="true"><VisualCue symbol={icon} /></span>
            <strong>{name}</strong>
            <small>{action}</small>
          </button>
        ))}
      </nav>
      <div id={id + "wiggle"} hidden={toy !== "wiggle"}><WiggleInk play={play} active={toy === "wiggle"} /></div>
      <div id={id + "fireworks"} hidden={toy !== "fireworks"}><PatternFireworks play={play} /></div>
      <div id={id + "snake"} hidden={toy !== "snake"}><SnakeRelay play={play} /></div>
    </div>
  );
}
