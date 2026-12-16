"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_ENVELOPE } from "@/lib/symbiosis/envelope";
import { classify, createQrAssembler } from "@/lib/symbiosis/qr";
import styles from "./symbiosis.module.css";

async function readCanvas(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return;
  const { default: scan } = await import("jsqr");
  // jsQR is synchronous and runs once per sampled frame.
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  return scan(pixels.data, pixels.width, pixels.height, { inversionAttempts: "attemptBoth" })?.data;
}

function draw(source: CanvasImageSource, width: number, height: number, limit: number) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, limit / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext("2d", { willReadFrequently: true })?.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export default function QrReader({ onValue }: { onValue?: (value: string) => void }) {
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [remember, setRemember] = useState(false);
  const [running, setRunning] = useState(false);
  const [torch, setTorch] = useState<boolean | null>(null);
  const [input, setInput] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const media = useRef<MediaStream | null>(null);
  const sequence = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const assembler = useRef(createQrAssembler());
  const recent = useRef("");
  const operation = useRef(0);

  const stop = useCallback(() => {
    sequence.current++;
    clearTimeout(timer.current);
    media.current?.getTracks().forEach((track) => track.stop());
    media.current = null;
    if (video.current) video.current.srcObject = null;
  }, []);

  useEffect(() => () => { stop(); operation.current++; }, [stop]);

  async function handle(value: string) {
    try {
      const result = await assembler.current(value);
      if (result.value === undefined) {
        setMessage(result.progress ?? "");
        return false;
      }
      const kind = classify(result.value);
      setPreview(result.value);
      setMessage(kind);
      onValue?.(result.value);
      if (remember) setHistory((old) => [kind, ...old].slice(0, 12));
      return true;
    } catch (error) {
      setPreview("");
      setMessage(error instanceof Error ? error.message : "UNSUPPORTED OR MALFORMED QR");
      return false;
    }
  }

  async function camera() {
    stop();
    setTorch(null);
    setMessage("");
    recent.current = "";
    const run = sequence.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } } });
      if (run !== sequence.current || !video.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      media.current = stream;
      video.current.srcObject = stream;
      await video.current.play();
      if (run !== sequence.current) return;
      const capabilities = stream.getVideoTracks()[0]?.getCapabilities?.() as { torch?: boolean } | undefined;
      setTorch(capabilities?.torch ? false : null);
      setRunning(true);
      const sample = async () => {
        const frame = video.current;
        if (run !== sequence.current || !frame) return;
        try {
          if (frame.videoWidth && frame.readyState >= 2) {
            const code = await readCanvas(draw(frame, frame.videoWidth, frame.videoHeight, 1000));
            if (run !== sequence.current) return;
            if (code && code !== recent.current) {
              recent.current = code;
              if (await handle(code)) {
                stop();
                setRunning(false);
                setTorch(null);
                return;
              }
            }
          }
        } catch {
          if (run === sequence.current) setMessage("Unable to read camera frames.");
        }
        if (run === sequence.current) timer.current = window.setTimeout(sample, 190);
      };
      timer.current = window.setTimeout(sample, 0);
    } catch {
      if (run !== sequence.current) return;
      stop();
      setRunning(false);
      setMessage("Camera unavailable. Allow camera access in your browser or import an image.");
    }
  }

  async function upload(file?: File) {
    if (!file) return;
    const current = ++operation.current;
    try {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
        if (file.size > MAX_ENVELOPE) throw new Error();
        const text = await file.text();
        if (current === operation.current) await handle(text.trim());
        return;
      }
      if (file.size > 8_000_000) throw new Error();
      const bitmap = await createImageBitmap(file);
      try {
        if (bitmap.width * bitmap.height > 16_000_000) throw new Error();
        const code = await readCanvas(draw(bitmap, bitmap.width, bitmap.height, 1700));
        if (current !== operation.current) return;
        if (code) await handle(code);
        else setMessage("No QR code found. Try a sharp image with a white border.");
      } finally {
        bitmap.close();
      }
    } catch {
      if (current === operation.current) setMessage("Use a small PNG, JPEG or WebP image, or a Symbiosis text envelope.");
    }
  }

  async function toggleTorch() {
    try {
      await media.current?.getVideoTracks()[0]?.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch {
      setMessage("This camera could not change the torch setting.");
    }
  }

  return <div className={styles.reader}>
    <div className={styles.actions}>
      {running
        ? <button onClick={() => { stop(); setRunning(false); setTorch(null); }}>Stop camera</button>
        : <button onClick={camera}>Start rear camera</button>}
      {running && torch !== null && <button onClick={toggleTorch}>{torch ? "Turn torch off" : "Turn torch on"}</button>}
      <button onClick={() => {
        stop();
        setRunning(false);
        setTorch(null);
        operation.current++;
        assembler.current = createQrAssembler();
        recent.current = "";
        setInput("");
        setPreview("");
        setMessage("");
        setHistory([]);
      }}>Clear reader</button>
    </div>
    <video ref={video} muted playsInline hidden={!running} aria-label="Local camera preview" />
    <label>Upload a QR image or envelope
      <input type="file" accept="image/png,image/jpeg,image/webp,.bssym,text/plain" onChange={(event) => {
        void upload(event.currentTarget.files?.[0]);
        event.currentTarget.value = "";
      }} />
    </label>
    <label>Paste QR contents or an envelope
      <textarea value={input} maxLength={MAX_ENVELOPE} rows={3} onChange={(event) => setInput(event.target.value)} spellCheck={false} />
    </label>
    <div className={styles.actions}><button disabled={!input.trim()} onClick={() => handle(input)}>Read pasted input</button></div>
    {message && <p role="status">{message}</p>}
    {preview && !onValue && <textarea value={preview} aria-label="Decoded QR content" readOnly rows={3} spellCheck={false} />}
    {!onValue && <details>
      <summary>Scan history privacy</summary>
      <label className={styles.check}><input type="checkbox" checked={remember} onChange={(event) => { setRemember(event.target.checked); setHistory([]); }} /> Keep scan categories until this reader closes</label>
      {history.length > 0 && <ul>{history.map((kind, index) => <li key={`${index}:${kind}`}>{kind}</li>)}</ul>}
    </details>}
  </div>;
}
