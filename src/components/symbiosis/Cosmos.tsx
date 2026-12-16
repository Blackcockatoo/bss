"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { canonicalControls, generators, harmonics, spectrum, visualGenome, type Controls, type Generator } from "@/lib/symbiosis/mathematics";
import type { RelationshipSummary } from "@/lib/symbiosis/protocol";
import { Organism } from "./Art";
import css from "./cosmos.module.css";

export const chambers = [
  { name: "Genesis", tools: ["My Identity"], glyph: "○", colour: 0 },
  { name: "Intersection", tools: ["The Handshake"], glyph: "⟐", colour: 1 },
  { name: "Symbiosis", tools: ["Relationship Garden"], glyph: "◎", colour: 2 },
  { name: "Transmission", tools: ["Encrypt"], glyph: "△", colour: 3 },
  { name: "Resonance", tools: ["Decrypt"], glyph: "∿", colour: 4 },
  { name: "Codex", tools: ["QR Creator", "QR Reader"], glyph: "◇", colour: 5 },
  { name: "Singularity", tools: ["Mathematics Observatory", "Key Vault", "Security Laboratory", "Protocol Information"], glyph: "✦", colour: 6 },
] as const;
export type Tool = typeof chambers[number]["tools"][number];

export function ChamberMap({ selected, onSelect, fingerprint }: { selected: Tool; onSelect: (tool: Tool) => void; fingerprint: string }) {
  const active = chambers.find((chamber) => (chamber.tools as readonly string[]).includes(selected)) ?? chambers[0];
  const trace = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = trace.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0,0,720,540);
    ctx.translate(360,264);
    const seed = visualGenome(fingerprint);
    for (let ring=0;ring<9;ring++) {
      ctx.strokeStyle = ring % 2 ? "#5497b56b" : "#786ff36b";
      ctx.beginPath();
      for (let i=0;i<=420;i++) {
        const a = i*Math.PI*2/420;
        const r = 73+ring*15+Math.cos(a*7)*8+harmonics(seed,a+ring/9)*30;
        const x = r*Math.sin(a), y = r*Math.cos(a)*0.8;
        if (!i) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    for (let skip=1; skip<=2;skip++) {
      ctx.strokeStyle = skip === 1 ? "#82c4fc70" : "#5968bd5c";
      for (let i=0;i<7;i++) {
        const angle = i*Math.PI*2/7, other = (i+skip)*Math.PI*2/7;
        ctx.beginPath();
        ctx.moveTo(Math.sin(angle)*263,-Math.cos(angle)*201);
        ctx.lineTo(Math.sin(other)*263,-Math.cos(other)*201);
        ctx.stroke();
      }
    }
    ctx.resetTransform();
  }, [fingerprint]);
  return <nav aria-label="Symbiosis chambers" className={css.navigation}>
    <div className={css.map}>
      <canvas className={css.trace} ref={trace} width={720} height={540} aria-hidden="true"/>
      <div className={css.core} aria-hidden="true">
        {fingerprint ? <Organism fingerprint={fingerprint} generator="Torus knot"/> : <div className={css.origin}/>}
      </div>
      {chambers.map((chamber,index) => {
        const angle = index*Math.PI*2/7;
        return <button key={chamber.name} type="button" className={css.node} onClick={() => onSelect(chamber.tools[0])}
          aria-current={active === chamber ? "location" : undefined}
          style={{left:`${50+Math.sin(angle)*36.5}%`,top:`${49-Math.cos(angle)*37}%`,"--light":spectrum[chamber.colour]} as CSSProperties}>
          <span aria-hidden="true">{chamber.glyph}</span>{chamber.name}
        </button>;
      })}
    </div>
    {active.tools.length > 1 && <div className={css.tools}>
      {active.tools.map((tool) => <button key={tool} aria-current={selected === tool ? "page" : undefined} onClick={() => onSelect(tool)}>{tool}</button>)}
    </div>}
    <details className={css.alternate}><summary>Text navigation</summary><div className={css.tools}>
      {chambers.flatMap(({ tools }) => [...tools]).map((tool) => <button key={tool} aria-current={selected === tool ? "page" : undefined} onClick={() => onSelect(tool)}>{tool}</button>)}
    </div></details>
  </nav>;
}

const sliders = [
  ["frequency", "Harmonic frequency", 2, 8, 1], ["amplitude", "Amplitude / attractor parameter", 0.2, 1, 0.02],
  ["phase", "Phase / 4D rotation", 0, 6.3, 0.05], ["tilt", "Orbital inclination", -3.14, 3.14, 0.04],
  ["symmetry", "Symmetry order", 2, 12, 1], ["depth", "Recursive depth", 0, 4, 1],
  ["density", "Geometry samples", 64, 768, 64], ["colour", "Spectrum offset", 0, 6, 1],
] as const;

export function Observatory({ fingerprint = "" }: { fingerprint?: string }) {
  const genome = visualGenome(fingerprint);
  const [generator,setGenerator] = useState<Generator>("Tesseract");
  const [variation,setVariation] = useState<Partial<Controls>>({});
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => () => { if(audio.current) void audio.current.close(); }, []);
  const controls = { ...canonicalControls(genome), ...variation };
  async function sound() {
    if (audio.current?.state !== "closed" && audio.current) return;
    const context = new AudioContext();
    audio.current = context;
    const gain = context.createGain(), now = context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.055,now+0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001,now+1.7);
    gain.connect(context.destination);
    const root = 130.81 * 2**(controls.colour/12);
    const harmonics = [1,1.5, 2+controls.frequency/8];
    harmonics.forEach((ratio,index) => {
      const voice = context.createOscillator();
      voice.frequency.value = root*ratio;
      voice.connect(gain);
      voice.start(now+0.08*index);
      voice.stop(now+1.8);
      if (index === harmonics.length-1) voice.onended = () => { if (context.state !== "closed") void context.close(); };
    });
  }
  return <div className={css.observatory}>
    <div className={css.instrument}>
      <Organism fingerprint={fingerprint} generator={generator} tuning={controls}/>
      <p className={css.formula}>{generators[generator]}</p>
      <details><summary>Public visual genome · v1</summary><code className={css.digits}>{genome.match(/.{1,7}/g)?.join(" ")}</code>
        <p>Seven parameter positions encode orientation, frequency, symmetry, branching, curvature, orbit and spectrum.</p>
      </details>
    </div>
    <div>
      <label>Generator<select value={generator} onChange={(event) => setGenerator(event.target.value as Generator)}>
        {Object.keys(generators).map((name) => <option key={name}>{name}</option>)}
      </select></label>
      <label>Projection<select value={controls.projection} onChange={(event) => setVariation({...variation,projection:event.target.value as Controls["projection"]})}>
        <option value="flat">2D plane</option><option value="3D">3D orientation</option><option value="4D">4D perspective</option><option value="stereographic">S³ stereographic</option>
      </select></label>
      {(controls.projection === "4D" || controls.projection === "stereographic") && <label>Rotation plane<select value={controls.plane} onChange={(event) => setVariation({...variation,plane:event.target.value as Controls["plane"]})}>
        <option>xw</option><option>yw</option><option>zw</option>
      </select></label>}
      {sliders.map(([key,label,min,max,step]) => <label key={key}>{label} · {controls[key].toFixed(step < 1 ? 2 : 0)}
        <input type="range" min={min} max={max} step={step} value={controls[key]} onChange={(event) => setVariation({...variation,[key]:Number(event.target.value)})}/>
      </label>)}
      <button onClick={() => { setVariation({});setGenerator("Tesseract"); }}>Restore canonical view</button>
      <div className={css.tools}><button onClick={() => void sound()}>Play harmonic signature</button>
        <button onClick={() => { if (audio.current && audio.current.state !== "closed") void audio.current.close(); }}>Silence</button></div>
    </div>
  </div>;
}

export function Orbits({ relationships, fingerprint }: { relationships: RelationshipSummary[]; fingerprint: string }) {
  return <nav className={css.orbitGarden} aria-label="Relationship orbits">
    <Organism fingerprint={fingerprint} generator="Clifford torus"/>
    {relationships.map((item,index) => {
      const r = 23+(index%3)*10, theta = index*Math.PI*(3-Math.sqrt(5));
      return <a key={item.id} href={`#relationship-${item.id}`} aria-label={item.label}
        style={{left:`${50+r*Math.sin(theta)}%`,top:`${50+r*Math.cos(theta)}%`,"--light":spectrum[index%7]} as CSSProperties}>
        <Organism fingerprint={item.visual} stage={item.messages%4}/>
      </a>;
    })}
  </nav>;
}
