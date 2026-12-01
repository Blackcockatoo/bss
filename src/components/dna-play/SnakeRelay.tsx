"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { MOSS_LEARNING_COLORS } from "@/lib/moss60/strandSequences";
import { patternDigit, type PlaySound } from "./play-sound";
import {
  COLUMNS, DIRECTIONS, ROWS, START, STARTER_TRAIL, TRAIL_LIMIT, startRelay, steer,
  type Direction, type Relay,
} from "./snake-relay";
import styles from "./play.module.css";

const CELLS = Array.from({ length: ROWS * COLUMNS }, (_, cell) => cell);
const KEYS = Object.keys(DIRECTIONS) as Direction[];

export function SnakeRelay({ play }: { play: PlaySound }) {
  const instructions = useId();
  const [trail, setTrail] = useState<number[]>([]);
  const [relay, setRelay] = useState<Relay | null>(null);
  const latest = useRef<Relay | null>(null);
  const controls = useRef<HTMLDivElement>(null);
  const builder = useRef<HTMLButtonElement>(null);

  function setGame(next: Relay | null) {
    latest.current = next;
    setRelay(next);
  }

  function toggleCell(cell: number) {
    setTrail(previous => previous.includes(cell)
      ? previous.filter(item => item !== cell)
      : previous.length < TRAIL_LIMIT ? [...previous, cell] : previous);
  }

  function begin() {
    setGame(startRelay(trail));
    void play([]);
    requestAnimationFrame(() => controls.current?.focus());
  }

  function drive(direction: Direction) {
    const current = latest.current;
    if (!current) return;
    const next = steer(current, direction);
    if (next === current) return;
    setGame(next);
    if (next.collected.length > current.collected.length) {
      const digits = next.collected.map(cell => patternDigit(cell));
      void play(next.status === "win" ? digits : digits.slice(-1), "triangle");
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (latest.current?.status !== "drive" || !KEYS.includes(event.key as Direction)) return;
    event.preventDefault();
    drive(event.key as Direction);
  }

  const snake = relay?.snake ?? START;
  const visibleTrail = relay?.remaining ?? trail;

  return (
    <section className={styles.toy} aria-label="DNA Snake Relay">
      <h2>DNA Snake Relay</h2>
      <div onKeyDown={onKeyDown}>
        <p id={instructions}>
          {relay ? "Use the arrows to steer. Every piece adds a note." : "Tap squares to hide notes for the driver. Then swap roles."}
        </p>
        <div className={styles.board} role="group" aria-label={relay ? "Snake board" : "Build a trail"}>
          {CELLS.map(cell => {
            const order = trail.indexOf(cell);
            const hasNote = visibleTrail.includes(cell);
            const body = snake.indexOf(cell);
            const color = MOSS_LEARNING_COLORS[patternDigit(cell)];
            const content = body === 0 ? "●" : body > 0 ? "◆" : hasNote ? order + 1 : "";
            const className = body === 0 ? styles.head : body > 0 ? styles.body : hasNote ? styles.piece : undefined;
            if (relay) return <span key={cell} className={className} style={{ color }} aria-hidden="true">{content}</span>;
            return (
              <button type="button" key={cell} className={className} style={{ color }} tabIndex={cell === 0 ? 0 : -1}
                aria-label={"Row " + (Math.floor(cell / COLUMNS) + 1) + ", column " + (cell % COLUMNS + 1) +
                  (body >= 0 ? ", snake starts here" : hasNote ? ", note " + (order + 1) : "")}
                aria-pressed={hasNote} aria-disabled={body >= 0 || (!hasNote && trail.length >= TRAIL_LIMIT)}
                onClick={() => { if (body < 0) toggleCell(cell); }}
                onKeyDown={event => {
                  if (!KEYS.includes(event.key as Direction)) return;
                  event.preventDefault();
                  const { x, y } = DIRECTIONS[event.key as Direction];
                  const column = cell % COLUMNS + x;
                  const row = Math.floor(cell / COLUMNS) + y;
                  if (column < 0 || column >= COLUMNS || row < 0 || row >= ROWS) return;
                  const nextCell = event.currentTarget.parentElement?.children[row * COLUMNS + column];
                  if (nextCell instanceof HTMLButtonElement) nextCell.focus();
                }}>{content}</button>
            );
          })}
        </div>
        {relay ? (
          <div className={styles.relay}>
            <div ref={controls} tabIndex={-1} className={styles.actions} role="group" aria-label="Steering controls" aria-describedby={instructions}>
              {KEYS.map(key => (
                <button type="button" key={key} aria-label={"Steer " + DIRECTIONS[key].name.toLowerCase()}
                  disabled={relay.status !== "drive"} onClick={() => drive(key)}>
                  <span aria-hidden="true">{DIRECTIONS[key].mark}</span>
                </button>
              ))}
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.primary} onClick={begin}>Drive again</button>
              <button type="button" disabled={!relay.collected.length}
                onClick={() => void play(relay.collected.map(cell => patternDigit(cell)), "triangle")}>Hear your run</button>
              <button type="button" onClick={() => {
                setGame(null);
                requestAnimationFrame(() => builder.current?.focus());
              }}>Back to building</button>
            </div>

            <p aria-live="polite" className="sr-only">
              Snake at row {Math.floor(snake[0] / COLUMNS) + 1}, column {snake[0] % COLUMNS + 1}.
              {visibleTrail.length > 0 && " A note is at row " + (Math.floor(visibleTrail[0] / COLUMNS) + 1) +
                ", column " + (visibleTrail[0] % COLUMNS + 1) + "."}
            </p>
            <p role="status" className={styles.status}>{relay.status === "win" ? "Trail cleared! Swap drivers."
              : relay.status === "bump" ? "Bonk! Try the same trail again." : relay.collected.length + " of " + trail.length + " notes collected."}</p>
          </div>
        ) : (
          <>
            <div className={styles.actions}>
              <button type="button" className={styles.primary} disabled={!trail.length} onClick={begin}>Drive this trail</button>
              <button type="button" ref={builder} onClick={() => setTrail(STARTER_TRAIL)}>Try a starter trail</button>
              <button type="button" disabled={!trail.length} onClick={() => setTrail([])}>Clear trail</button>
            </div>
            <p role="status" className={styles.status}>{trail.length} of {TRAIL_LIMIT} notes placed.</p>
          </>
        )}
      </div>
    </section>
  );
}
