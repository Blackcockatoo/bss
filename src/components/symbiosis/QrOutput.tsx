"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { digest } from "@/lib/symbiosis/envelope";
import { ART_STYLES, qrFrames, renderQr, renderQrSvg, type ArtStyle } from "@/lib/symbiosis/qr";
import styles from "./symbiosis.module.css";

const Organism = dynamic(() => import("./Art").then((module) => module.Organism), { ssr: false });

export function saveFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.hidden = true;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

async function imageBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Export failed")), "image/png");
  });
}

export function QrOutput({ value, title = "Share this payload", ordinary = false }: { value: string; title?: string; ordinary?: boolean }) {
  const [visible, setVisible] = useState(false);
  const [frames, setFrames] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [pixels, setPixels] = useState(1024);
  const [art, setArt] = useState<ArtStyle>("Recursive serpent");
  const [fingerprint, setFingerprint] = useState("");
  const [message, setMessage] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void Promise.all([qrFrames(value), digest("artwork", value)]).then(([result, hash]) => {
      if (!active) return;
      setFrames(result);
      setFingerprint(hash);
      setIndex(0);
      setMessage("");
    }).catch(() => {
      if (active) {
        setFrames([]);
        setMessage("This payload exceeds QR capacity. Copy it or export the text file.");
      }
    });
    return () => { active = false; };
  }, [value, visible]);

  const frame = frames[index];
  useEffect(() => {
    if (frame && canvas.current) void renderQr(canvas.current, frame, pixels).catch(() => setMessage("QR generation failed."));
  }, [frame, pixels]);

  async function run(fn: () => Promise<void>, success = "") {
    try {
      await fn();
      setMessage(success);
    } catch {
      setMessage("This browser could not complete the action. Try downloading the file.");
    }
  }

  function exportImage(kind: "plain" | "art" | "share") {
    return run(async () => {
      if (!frame) return;
      const code = document.createElement("canvas");
      await renderQr(code, frame, pixels);
      if (kind !== "art") {
        const filename = `symbiosis-qr-${index + 1}.png`;
        const blob = await imageBlob(code);
        if (kind === "share") {
          const files = [new File([blob], filename, { type: "image/png" })];
          if (!navigator.canShare?.({ files })) throw new Error("File sharing unavailable");
          await navigator.share({ files });
        } else saveFile(blob, filename);
        return;
      }
      const output = document.createElement("canvas");
      output.width = code.width + 96;
      output.height = code.height + 400;
      const context = output.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      const { drawing } = await import("./Art");
      drawing(context, output.width, 310, fingerprint, art);
      context.fillStyle = "#050815";
      context.fillRect(0, 310, output.width, output.height - 310);
      context.fillStyle = "#b8faff";
      context.font = "22px monospace";
      context.fillText(`B$S SYMBIOSIS   ${index + 1}/${frames.length}`, 48, 335);
      context.drawImage(code, 48, 351);
      saveFile(await imageBlob(output), `symbiosis-art-${index + 1}.png`);
    }, "PNG prepared.");
  }

  return <section className={styles.output} aria-label={title}>
    <h3>{title}</h3>
    <textarea aria-label="Shareable payload" value={value} readOnly rows={3} spellCheck={false} />
    <div className={styles.actions}>
      <button onClick={() => run(() => navigator.clipboard.writeText(value), "Copied.")}>Copy text</button>
      {!ordinary && <button onClick={() => saveFile(new Blob([value], { type: "text/plain" }), "symbiosis.bssym")}>Download envelope</button>}
      {typeof navigator !== "undefined" && typeof navigator.share === "function" &&
        <button onClick={() => run(() => navigator.share({ text: value }))}>Share text</button>}
      <button onClick={() => setVisible(!visible)}>{visible ? "Hide QR" : "Show QR"}</button>
    </div>
    {visible && frame && <div className={styles.qrExport}>
      <canvas ref={canvas} className={styles.qr} aria-label="Machine-readable QR code" />
      {frames.length > 1 && <div className={styles.actions}>
        <button disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous part</button>
        <span>{index + 1} / {frames.length}</span>
        <button disabled={index === frames.length - 1} onClick={() => setIndex(index + 1)}>Next part</button>
      </div>}
      <label>PNG resolution
        <select value={pixels} onChange={(event) => setPixels(Number(event.target.value))}>
          {[512, 1024, 1600, 2048].map((size) => <option key={size}>{size}</option>)}
        </select>
      </label>
      <div className={styles.actions}>
        <button onClick={() => exportImage("plain")}>QR PNG</button>
        {typeof navigator !== "undefined" && typeof navigator.canShare === "function" &&
          <button onClick={() => exportImage("share")}>Share QR image</button>}
        <button onClick={() => run(async () => saveFile(new Blob([await renderQrSvg(frame)], { type: "image/svg+xml" }), `symbiosis-qr-${index + 1}.svg`), "SVG prepared.")}>QR SVG</button>
      </div>
      <details>
        <summary>Printable B$S artwork</summary>
        <label>Art style<select value={art} onChange={(event) => setArt(event.target.value as ArtStyle)}>
          {ART_STYLES.map((name) => <option key={name}>{name}</option>)}
        </select></label>
        <Organism fingerprint={fingerprint} style={art} />
        <button onClick={() => exportImage("art")}>Artwork PNG with readable QR</button>
      </details>
    </div>}
    {message && <p role="status">{message}</p>}
  </section>;
}
