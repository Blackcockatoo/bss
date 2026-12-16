"use client";

import { useEffect, useRef } from "react";
import { MOSS_BLUE_STRAND, MOSS_BLACK_STRAND, MOSS_RED_STRAND } from "@/lib/moss60/strandSequences";
import type { ArtStyle } from "@/lib/symbiosis/qr";

const colours = ["#27ffff", "#56dcff", "#5ca6ff", "#8281ff", "#a173f9", "#e7a9ff", "#ffc675"];
const strands = [MOSS_BLUE_STRAND, MOSS_BLACK_STRAND, MOSS_RED_STRAND];
const tau = Math.PI * 2;

export function drawing(context: CanvasRenderingContext2D, width: number, height: number, fingerprint: string, style: ArtStyle, stage = 0) {
  const seed = Array.from(fingerprint || MOSS_BLUE_STRAND, (char) => char.charCodeAt(0));
  const { length } = seed;
  const radius = Math.min(width, height) * 0.46;
  const background = context.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, radius * 1.25);
  background.addColorStop(0, "#142c50");
  background.addColorStop(0.64, "#090f27");
  background.addColorStop(1, "#050815");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  context.save();
  context.translate(width / 2, height / 2);
  context.lineWidth = Math.max(width / 360, 1);
  for (let ring = 1; ring < 7; ring++) {
    context.strokeStyle = ring % 2 ? "#254371" : "#1c2b4f";
    context.beginPath();
    context.arc(0, 0, radius * ring / 6, 0, tau);
    context.stroke();
  }

  for (let i = 0; i < 60; i++) {
    const key = style === "Digital DNA" ? 2 : i % 3;
    const digit = Number(strands[key][i % strands[key].length]);
    const value = (digit + seed[i % length]) % 7;
    const angle = i * tau / 60;
    const wave = Math.sin(angle * (style === "Cryptographic mandala" ? 6 : 3) + stage) * 0.15;
    const span = radius * (0.74 + value * 0.026);
    context.strokeStyle = colours[value];
    context.fillStyle = colours[value];
    context.globalAlpha = 0.65;
    if (style === "Living barcode" || style === "Black-and-cyan security glyph") {
      const x = (i - 29.5) * radius / 32;
      const bar = (digit + value + 1) * radius / 18;
      context.fillRect(x, -bar / 2, radius / 85 * (1 + value / 4), bar);
    } else if (style === "Digital DNA") {
      const x = (i - 29.5) * radius / 32;
      const y = Math.sin(angle * 2) * radius * 0.45;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x, -y);
      context.stroke();
      for (const point of [y, -y]) {
        context.beginPath();
        context.arc(x, point, radius * 0.016, 0, tau);
        context.fill();
      }
    } else if (style === "Recursive serpent") {
      context.beginPath();
      const r = radius * (0.16 + i * 0.012 + wave / 3);
      const theta = angle * 2.2;
      context.ellipse(Math.cos(theta) * r, Math.sin(theta) * r, radius * (0.016 + i * 0.0014),
        radius * (0.038 + i * 0.0017), theta, 0, tau);
      context.stroke();
    } else {
      const extra = style === "Geometric identity seal" ? Math.round(i / 5) * tau / 12 : angle + wave;
      const tip = span + wave * radius;
      context.beginPath();
      context.moveTo(Math.cos(angle) * span, Math.sin(angle) * span);
      context.lineTo(Math.cos(extra) * tip, Math.sin(extra) * tip);
      context.lineTo(Math.cos(angle + 1.03) * radius * 0.35, Math.sin(angle + 1.03) * radius * 0.35);
      context.stroke();
    }
  }
  context.restore();
}

export function Organism({ fingerprint, stage = 0, style = "Recursive serpent" }: {
  fingerprint: string; stage?: number; style?: ArtStyle;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = ref.current?.getContext("2d");
    if (context) drawing(context, 480, 320, fingerprint, style, stage);
  }, [fingerprint, stage, style]);
  return <canvas ref={ref} width={480} height={320} aria-hidden="true" />;
}
