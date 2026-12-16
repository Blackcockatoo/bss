import type { ReactNode } from "react";
import styles from "./symbiosis.module.css";

export function SymbiosisShell({ children, school = false }: { children: ReactNode; school?: boolean }) {
  return <main className={styles.shell}>
    <header className={styles.hero}>
      <div>
        <a className={styles.back} href={school ? "/schools/field" : "/pet"}>← {school ? "Field Mode" : "MetaPet"}</a>
        <p className={styles.eyebrow}>META<span>PET</span> / BLUE $NAKE STUDIO</p>
        <h1>Symbiosis</h1>
        <p className={styles.tagline}>Living Identity. Evolving Encryption.</p>
      </div>
      <div className={styles.orbit} aria-hidden="true"><div /><div /><div /><div /></div>
    </header>
    {children}
  </main>;
}
