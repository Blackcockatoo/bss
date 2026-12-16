"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import styles from "./symbiosis.module.css";

const ClassroomMathematics = dynamic(() => import("./Cosmos").then((module) => module.Observatory));

const trials = [
  { title: "Public and private keys", problem: "Blue’s public key is on a poster. Violet has Blue’s private key.", question: "Which key must Blue replace after the leak?", answers: ["The public and private key pair", "Only the poster image"], correct: 0, lesson: "The private key can be used to impersonate Blue. Replace the pair and verify the new fingerprint with contacts." },
  { title: "Encoding and encryption", problem: "A QR poster contains a secret sentence as ordinary text.", question: "Who can read it?", answers: ["Only the artist", "Anyone who scans it"], correct: 1, lesson: "A QR pattern encodes data. Encryption requires a key and changes who can read the original message." },
  { title: "Impersonation", problem: "Two devices advertise the alias Blue. The fingerprint has changed.", question: "What ties the new device to a person?", answers: ["The alias", "Comparing the new fingerprint with a trusted contact"], correct: 1, lesson: "Anyone can reuse a name. Confirm the fingerprint through a channel you already trust." },
  { title: "Man-in-the-middle", problem: "Violet replaces the invitations and opens one channel to each side.", question: "What catches Violet’s substitution?", answers: ["The colour of the QR", "Blue and Amber compare the entire verification code"], correct: 1, lesson: "The two transcripts contain different keys. The full comparison code exposes the split." },
  { title: "Tampering", problem: "Violet edits an encrypted invitation after it leaves Blue’s device.", question: "What should the receiver display?", answers: ["The closest readable sentence", "An authentication failure"], correct: 1, lesson: "Authenticity must be checked before the receiver displays plaintext or commits any state change." },
  { title: "Replay", problem: "Violet copies a valid message and sends the exact same envelope a second time.", question: "Should the app open it again?", answers: ["No. Its message key was already consumed.", "Yes. The format is valid."], correct: 0, lesson: "A copied envelope can be correctly formed and already used. The ratchet should reject reuse." },
  { title: "Evolving keys", problem: "Violet steals the individual key for message 4.", question: "Which message does that key open?", answers: ["Every message in the chain", "Message 4 only"], correct: 1, lesson: "Each message uses a separate key. A stolen chain state is a more serious compromise." },
  { title: "Forward secrecy", problem: "Violet captures the current session state after messages 1–4 were opened and their keys discarded.", question: "What creates an exception for older messages?", answers: ["Saved plaintext, retained skipped keys or old backups", "The phone’s colour"], correct: 0, lesson: "Forward secrecy depends on removing old keys. Copies and backups can still expose history." },
  { title: "Recovery after compromise", problem: "Violet steals a snapshot and then loses device access. Blue and Amber exchange fresh ratchet keys.", question: "What can restore protection for future messages?", answers: ["Changing the background animation", "A fresh uncompromised ratchet exchange"], correct: 1, lesson: "Recovery depends on new secrets and Violet losing access. Persistent or active compromise needs a clean device and new verification." },
  { title: "Device compromise", problem: "Violet controls the phone while Amber reads a new decrypted message.", question: "Can Violet read what Amber sees?", answers: ["Yes. The device handles the plaintext.", "No. A QR code protects the screen."], correct: 0, lesson: "Endpoint security matters. Malware or malicious site updates can read live data or use local keys." },
  { title: "Social engineering", problem: "A pop-up tells Blue that staff need a photo of the secret to fix a camera error.", question: "What should Blue do?", answers: ["Send the photo", "Close the request and ask a trusted adult or teacher"], correct: 1, lesson: "People can lie about being support staff. Stop, check the source and keep private material private." },
] as const;

const DEMO_NOTE = "Blue sends Amber a paper serpent.";
const demoEncoder = new TextEncoder();

function TamperBench() {
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);

  async function demo(mode: "encoded" | "encrypted" | "edited") {
    setBusy(true);
    try {
      if (mode === "encoded") {
        const encoded = btoa(DEMO_NOTE);
        setResult(`Public encoding: ${encoded}. Anyone can decode it: ${atob(encoded)}`);
        return;
      }
      const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const packet = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, demoEncoder.encode(DEMO_NOTE)));
      if (mode === "edited") packet[0] ^= 1;
      try {
        const decoded = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, packet);
        setResult(`Amber authenticated the disposable packet: ${new TextDecoder().decode(decoded)}`);
      } catch {
        setResult("Tampering rejected. The receiver displays zero plaintext.");
      }
    } catch {
      setResult("This exercise needs browser cryptography in a secure window.");
    } finally {
      setBusy(false);
    }
  }

  return <details className={styles.trial}>
    <summary>Try encoding, authentication and tampering</summary>
    <p>Blue and Amber exchange a fixed practice note. Each encryption run uses a disposable key in memory.</p>
    <div className={styles.actions}>
      <button disabled={busy} onClick={() => demo("encoded")}>Send as public encoding</button>
      <button disabled={busy} onClick={() => demo("encrypted")}>Open an authenticated packet</button>
      <button disabled={busy} onClick={() => demo("edited")}>Try changing one bit</button>
    </div>
    {result && <p role="status">{result}</p>}
  </details>;
}

export default function SecurityLaboratory() {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const trial = trials[index];
  const [showMath, setShowMath] = useState(false);

  return <section className={styles.panel} aria-labelledby="lab-title">
    <p className={styles.eyebrow}>Classroom sandbox · Synthetic contacts</p>
    <h2 id="lab-title">Security Laboratory</h2>
    <p>THE CHILD MUST BECOME MORE CAPABLE THAN THE MACHINE.</p>
    <TamperBench />
    <button aria-expanded={showMath} onClick={() => setShowMath(!showMath)}>{showMath ? "Close" : "Open"} classroom mathematics</button>
    {showMath && <div className={styles.trial}>
      <h3>A public pattern and a random key</h3>
      <p>A fixed seed reproduces the shape. The demonstration above generates fresh random encryption material separately every time.</p>
      <ClassroomMathematics/>
    </div>}
    <label>Choose a scenario
      <select value={index} onChange={(event) => { setIndex(Number(event.target.value)); setChoice(null); }}>
        {trials.map(({ title }, i) => <option key={title} value={i}>{title}</option>)}
      </select>
    </label>
    <div className={styles.trial}>
      <h3>{trial.title}</h3>
      <p>{trial.problem}</p>
      <p><strong>{trial.question}</strong></p>
      <div className={styles.actions}>{trial.answers.map((answer, i) =>
        <button key={answer} aria-pressed={choice === i} onClick={() => setChoice(i)}>{answer}</button>)}</div>
      {choice !== null && <p role="status"><strong>{choice === trial.correct ? "Correct. " : "Try that again. "}</strong>{trial.lesson}</p>}
    </div>
    <div className={styles.actions}>
      <button disabled={index === 0} onClick={() => { setIndex(index - 1); setChoice(null); }}>Previous scenario</button>
      <button disabled={index === trials.length - 1} onClick={() => { setIndex(index + 1); setChoice(null); }}>Next scenario</button>
    </div>
  </section>;
}
