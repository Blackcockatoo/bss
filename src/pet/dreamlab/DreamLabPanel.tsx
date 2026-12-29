"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import styles from "./DreamLab.module.css";

// The pool, its simulation and drawing load only when the fold-out is opened.
const DreamPool = dynamic(() => import("./DreamPool"), {
  ssr: false,
  loading: () => <p className={styles.note}>Opening the pool…</p>,
});

/** Fold-out "Dream laboratory" for the consumer /pet page, beside the twin experiment. */
export default function DreamLabPanel() {
  const [open, setOpen] = useState(false);
  return (
    <details
      className={styles.lab}
      data-dream-lab=""
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className={styles.summary}>Dream laboratory</summary>
      {open && <DreamPool />}
    </details>
  );
}
