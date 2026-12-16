"use client";

import { useEffect, useRef } from "react";
import { canonicalControls, geometry, harmonics, project, spectrum, visualGenome, type Controls, type Generator } from "@/lib/symbiosis/mathematics";
import type { ArtStyle } from "@/lib/symbiosis/qr";

const styleGenerator: Record<ArtStyle, Generator> = {
  "Living barcode": "MOSS60 barcode",
  "Recursive serpent": "Torus knot",
  "Cryptographic mandala": "Rose",
  "Digital DNA": "Lissajous",
  "Geometric identity seal": "Recursive",
  "Retro-futuristic transmission": "Fourier",
  "Black-and-cyan security glyph": "Modular",
  "Printable cryptographic postcard": "Voronoi",
  "MOSS60 Rosetta": "MOSS60 barcode",
  "Living Seal": "Recursive",
  "Serpent Transmission": "Torus knot",
  "Symbiotic Codex": "Fourier",
  "Hypercube Gate": "Tesseract",
  "Toroidal transmission": "Clifford torus",
  "Möbius transmission": "Möbius",
  "Mathematical constellation": "Phyllotaxis",
};

export function drawing(context: CanvasRenderingContext2D, width: number, height: number, fingerprint: string, style: ArtStyle, stage = 0, generator = styleGenerator[style], tuning?: Controls, reveal = 1) {
  const genome = visualGenome(fingerprint);
  const controls = tuning ?? canonicalControls(genome);
  const radius = Math.min(height, width) * 0.38;
  const background = context.createRadialGradient(width/2,height/2,0,width/2,height/2,radius*1.7);
  background.addColorStop(0, "#142a50");
  background.addColorStop(0.65, "#0a1228");
  background.addColorStop(1, "#040611");
  context.fillStyle = background;
  context.fillRect(0,0,width,height);
  context.save();
  context.translate(width/2,height/2);
  context.lineWidth = Math.max(0.8,width/650);

  for (let ring = 1; ring <= Math.max(1,Math.floor(7*reveal)); ring++) {
    context.strokeStyle = ring === 7 ? "#496593" : "#233a63";
    context.beginPath();
    context.arc(0,0,radius*(0.32+ring/10),0,Math.PI*2);
    if (reveal > 0.14) context.stroke();
    for (let j=0; j<7; j++) {
      if (reveal < 0.28) break;
      const theta = j*Math.PI*2/7 + controls.tilt;
      context.fillStyle = spectrum[(controls.colour+j)%7];
      context.fillRect(Math.cos(theta)*radius*(0.32+ring/10)-1,Math.sin(theta)*radius*(0.32+ring/10)-1,2,2);
    }
  }
  context.fillStyle = spectrum[controls.colour];
  if (reveal < 0.36) context.fillRect(-2,-2,4,4);
  if (reveal > 0.36) {
    const birth = reveal < 0.68 ? "Torus knot" : generator;
    const paths = geometry(birth,genome,controls);
    for (let layer=0;layer<=Math.min(3,stage);layer++) {
      context.save();
      context.rotate(layer*Math.PI/7);
      context.scale(1-layer*0.085,1-layer*0.085);
      context.globalAlpha = (layer === 0 ? 0.89 : 0.27) * Math.min(1,(reveal-0.36)*5);
      paths.forEach((path,index) => {
        context.beginPath();
        context.strokeStyle = spectrum[(controls.colour+layer+index)%7];
        context.fillStyle = context.strokeStyle;
        for (let i=0; i<path.length; i++) {
          const [x,y] = project(path[i],controls);
          if (path.length === 1) context.fillRect(x*radius-1,y*radius-1,2,2);
          else if (i === 0) context.moveTo(x*radius,y*radius);
          else context.lineTo(x*radius,y*radius);
        }
        if (path.length > 1) context.stroke();
      });
      context.restore();
    }
  }
  context.restore();
}

export function Organism({ fingerprint, stage = 0, style = "Recursive serpent", generator, tuning, birth = false }: {
  fingerprint: string; stage?: number; style?: ArtStyle; generator?: Generator; tuning?: Controls; birth?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = ref.current?.getContext("2d");
    if (!context) return;
    const animate = birth && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!animate) {
      drawing(context,640,400,fingerprint,style,stage,generator,tuning);
      return;
    }
    let frame = 0;
    let last = 0;
    const start = performance.now();
    const render = (now: number) => {
      const reveal = Math.min(1,(now-start)/1250);
      if (now-last > 30 || reveal === 1) {
        drawing(context,640,400,fingerprint,style,stage,generator,tuning,reveal);
        last = now;
      }
      if (reveal < 1) frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [fingerprint, stage, style, generator, tuning, birth]);
  return <canvas ref={ref} width={640} height={400} aria-hidden="true" />;
}

export function Interference({ first, second }: { first: string; second: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = ref.current?.getContext("2d");
    if (!context) return;
    context.fillStyle = "#050b1b";
    context.fillRect(0,0,640,200);
    const a = visualGenome(first), b = visualGenome(second);
    for (let lane=0;lane<3;lane++) {
      context.strokeStyle = spectrum[lane*2];
      context.beginPath();
      for (let x=0;x<640;x++) {
        const t = x*Math.PI/160;
        const y = lane === 0 ? harmonics(a,t) : lane === 1 ? harmonics(b,t) : harmonics(a,t)+harmonics(b,t);
        if (x === 0) context.moveTo(x,40+lane*60-y*65);
        else context.lineTo(x,40+lane*60-y*65);
      }
      context.stroke();
    }
  }, [first, second]);
  return <figure><canvas ref={ref} width={640} height={200} aria-hidden="true" /><figcaption>Local study · A(t), B(t), A(t) + B(t), from top to bottom.</figcaption></figure>;
}
