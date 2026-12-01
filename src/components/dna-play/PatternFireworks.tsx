"use client";

import { useRef, useState } from "react";
import { MOSS_LEARNING_COLORS } from "@/lib/moss60/strandSequences";
import { patternDigit, type PlaySound } from "./play-sound";
import styles from "./play.module.css";

const SHAPES = [
  { id: "star", name: "Star", mark: "✦" },
  { id: "spiral", name: "Spiral", mark: "◎" },
  { id: "mirror", name: "Twin burst", mark: "◇◇" },
  { id: "ring", name: "Ring", mark: "○" },
] as const;
const CAPACITY = 6;
type Shape = typeof SHAPES[number];
type Launch = { id: number; sequence: Shape[]; finale: boolean };

function Burst({ shape, index, after = 0 }: { shape: Shape; index: number; after?: number }) {
  const sparks = Array.from({ length: 24 }, (_, spark) => {
    const angle = spark * Math.PI / 12;
    const color = MOSS_LEARNING_COLORS[patternDigit(spark, index)];
    const radius = shape.id === "spiral" ? 7 + spark * 1.65 : 39;
    const distance = shape.id === "star" && spark % 4 !== 0 ? 20 : radius;
    const twin = shape.id === "mirror";
    const horizontal = twin ? (spark < 12 ? -24 : 24) : 0;
    return {
      x: 60 + horizontal + Math.cos(angle * (twin ? 2 : 1)) * distance * (twin ? 0.58 : 1),
      y: 52 + Math.sin(angle * (twin ? 2 : 1)) * distance * (twin ? 0.66 : 1),
      color,
    };
  });

  return (
    <svg className={styles.burst} viewBox="0 0 120 105" aria-hidden="true"
      style={{ animationDelay: ((after + index) * 0.34) + "s" }}>
      {sparks.map(({ x, y, color }, spark) => (
        <g key={spark}>
          <path d={"M60 52L" + x + " " + y} stroke={color} strokeWidth="0.7" opacity=".38" />
          <circle cx={x} cy={y} r={spark % 3 === 0 ? 3 : 1.7} fill={color} />
        </g>
      ))}
    </svg>
  );
}

export function PatternFireworks({ play }: { play: PlaySound }) {
  const [queue, setQueue] = useState<Shape[]>([]);
  const [selected, setSelected] = useState(0);
  const [show, setShow] = useState<Launch | null>(null);
  const [finale, setFinale] = useState(true);
  const launchCount = useRef(0);

  function add(shape: Shape) {
    setSelected(queue.length);
    setQueue([...queue, shape]);
  }

  function move(offset: number) {
    const next = selected + offset;
    const reordered = [...queue];
    [reordered[selected], reordered[next]] = [reordered[next], reordered[selected]];
    setQueue(reordered);
    setSelected(next);
  }

  function remove() {
    setQueue(queue.filter((_, index) => index !== selected));
    setSelected(Math.max(0, Math.min(selected, queue.length - 2)));
  }

  function launch() {
    launchCount.current += 1;
    setShow({ id: launchCount.current, sequence: queue, finale });
    const notes = queue.map((shape, index) => patternDigit(index + 4, SHAPES.indexOf(shape) % 3));
    void play(finale ? [...notes, ...notes.slice().reverse()] : notes, "triangle", 0.34);
  }

  return (
    <section className={styles.toy} aria-label="Pattern Fireworks">
      <h2>Pattern Fireworks</h2>
      <p>Add a burst, pass the tablet, then launch everybody’s show.</p>
      <div className={styles.sky} aria-hidden="true">
        {show ? (
          <div key={show.id} className={styles.skyGrid}>
            {show.sequence.map((shape, index) => <Burst key={index} shape={shape} index={index} />)}
            {show.finale && (
              <div className={styles.finale}>
                <Burst shape={SHAPES[0]} index={0} after={show.sequence.length} />
                <Burst shape={SHAPES[2]} index={1} after={show.sequence.length} />
                <Burst shape={SHAPES[1]} index={2} after={show.sequence.length} />
              </div>
            )}
          </div>
        ) : <span className={styles.waiting}>✧　⋆　✦　⋆　✧</span>}
      </div>
      <div className={styles.actions} aria-label="Add a burst">
        {SHAPES.map(shape => (
          <button key={shape.id} type="button" disabled={queue.length === CAPACITY} onClick={() => add(shape)}>
            <span aria-hidden="true">{shape.mark} </span>+ {shape.name}
          </button>
        ))}
      </div>
      <ol className={styles.rocket} aria-label="Rocket slots">
        {Array.from({ length: CAPACITY }, (_, index) => (
          <li key={index}>
            {queue[index] ? (
              <button type="button" aria-label={"Slot " + (index + 1) + ": " + queue[index].name}
                aria-pressed={selected === index} onClick={() => setSelected(index)}>
                <small>{index + 1}</small><span aria-hidden="true">{queue[index].mark}</span>
              </button>
            ) : <span className={styles.emptySlot} aria-label={"Empty slot " + (index + 1)}>{index + 1}</span>}
          </li>
        ))}
      </ol>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={!queue.length} onClick={launch}>🚀 Launch!</button>
        <button type="button" aria-pressed={finale} onClick={() => setFinale(!finale)}>Big finale</button>
        <button type="button" disabled={selected === 0 || !queue.length} onClick={() => move(-1)}>Move earlier</button>
        <button type="button" disabled={selected >= queue.length - 1} onClick={() => move(1)}>Move later</button>
        <button type="button" disabled={!queue.length} onClick={remove}>Remove burst</button>
      </div>
      <p role="status" className={styles.status}>
        {show ? "Show " + show.id + ": " + show.sequence.map(shape => shape.name).join(", ") + (show.finale ? ", then the big finale!" : ".")
          : queue.length + " of " + CAPACITY + " rocket slots filled."}
      </p>
    </section>
  );
}
