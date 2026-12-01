"use client";

import { branches, circleIntersections, gravityPath, isPrime, polar, stepCells, TAU, wave, type MathSignature, type Point } from "@/lib/moss60/living/core";
import { MOSS_STRANDS } from "@/lib/moss60/strandSequences";
import { ecosystem, type PuzzleWorld, type WorldId } from "@/lib/moss60/living/worlds";

const colours = ["#5eead4", "#a78bfa", "#fbbf24", "#fb7185"];
const points = (path: Point[]) => path.map(({ x, y }) => `${x},${y}`).join(" ");

export interface StageState {
  value: number;
  second: number;
  chances: number[];
  position: Point;
  target: Point;
  parts: number;
  selected: number[];
  crystals: number[];
  reveal: boolean;
  heading: number;
}

export function WorldStage({ id, signature, state, onSlice, creekBloom = false }: {
  id: Exclude<WorldId, PuzzleWorld>; signature: MathSignature; state: StageState; onSlice: (i: number) => void; creekBloom?: boolean;
}) {
  const { value, second, chances, position, target, parts, selected, crystals, reveal, heading } = state;
  const structure = (() => {
    switch (id) {
      case "garden": {
        const radius = value > 6 ? 35 : 50;
        const centres = [
          { x: 0, y: 0 },
          ...Array.from({ length: Math.min(6, value) }, (_, i) => polar(i * TAU / 6, radius)),
          ...Array.from({ length: Math.max(0, value - 6) }, (_, i) =>
            polar(i * TAU / 12, radius * (i % 2 === 0 ? 2 : Math.sqrt(3)))),
        ];
        const intersections = centres.flatMap((a, i) => centres.slice(i + 1).flatMap(b => circleIntersections(a, b, radius)));
        return <g transform="translate(200 117)">
          {centres.map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r={radius} fill={colours[i % 4]} fillOpacity=".075" stroke={colours[i % 4]} />)}
          {creekBloom && <path d="M0 12V-4Q-17-4-15-17Q-3-18 0-7Q5-21 17-18Q18-5 0-4" fill="#fbbf24" stroke="#fef3c7" strokeWidth="1.5" />}
          {intersections.map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r="2" fill="#fef3c7" />)}
        </g>;
      }
      case "harmonics": {
        const path = (mode: "first" | "second" | "sum") => points(Array.from({ length: 161 }, (_, i) => {
          const phase = TAU * i / 160;
          const first = 32 * Math.sin(value * phase);
          const next = 20 * Math.sin(second * phase) + 20 * wave(signature.harmonics, phase);
          return { x: 20 + i * 2.25, y: 116 - (mode === "first" ? first : mode === "second" ? next : first + next) };
        }));
        return <>
          <path d="M20 116 H380" stroke="#475569" />
          <polyline points={path("first")} stroke={colours[1]} fill="none" />
          {second > 0 && <><polyline points={path("second")} stroke={colours[2]} fill="none" /><polyline points={path("sum")} stroke={colours[0]} fill="none" strokeWidth="3" /></>}
        </>;
      }
      case "chance": {
        const total = chances.reduce((sum, count) => sum + count, 0);
        return chances.map((count, i) => {
          const height = total ? 138 * count / total : 0;
          return <g key={i} transform={`translate(${47 + i * 85} 0)`}>
            <rect y="40" width="52" height="138" rx="8" fill="#19263a" />
            <rect y={178 - height} width="52" height={height} rx="6" fill={colours[i]} />
            <text x="26" y="200" textAnchor="middle" fill="#e2e8f0" fontSize="13">{["Mint", "Lilac", "Gold", "Rose"][i]} {count}</text>
          </g>;
        });
      }
      case "gravity": {
        const start = { x: -.86, y: .38 };
        const centre = { x: .24, y: -.04 };
        const velocity = polar(-heading * Math.PI / 180, .44 + second * .13);
        const path = gravityPath(start, velocity, centre, .035 * value).map(({ x, y }) => ({ x: 200 + 150 * x, y: 117 + 100 * y }));
        return <>
          <circle cx={200 + 150 * centre.x} cy={117 + 100 * centre.y} r={8 + value * 2} fill={colours[1]} fillOpacity=".5" stroke={colours[1]} />
          <circle cx={200 + 150 * start.x} cy={117 + 100 * start.y} r="5" fill={colours[2]} />
          {reveal && <polyline points={points(path)} fill="none" stroke={colours[0]} strokeWidth="2" />}
        </>;
      }
      case "recursion":
        return <g transform="translate(200 208) scale(85)">
          {branches(value, second * Math.PI / 180, .61).map(({ from, to, level }, i) =>
            <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={colours[level % 4]} strokeWidth={.065 / (level + 1)} strokeLinecap="round" />)}
        </g>;
      case "coordinates":
      case "prime": {
        const step = id === "coordinates" ? 24 : 35;
        const gridPoint = (p: Point) => ({ x: 200 + p.x * step, y: 117 - p.y * (id === "prime" ? 35 : 24) });
        const current = gridPoint(position);
        const goal = gridPoint(target);
        return <>
          {Array.from({ length: 9 }, (_, i) => <g key={i} stroke={i === 4 ? "#5a7289" : "#253448"}>
            <line x1={200 + (i - 4) * step} y1="17" x2={200 + (i - 4) * step} y2="217" />
            <line x1={200 - 4 * step} y1={117 + (i - 4) * 24} x2={200 + 4 * step} y2={117 + (i - 4) * 24} />
          </g>)}
          {id === "coordinates" ? <circle cx={goal.x} cy={goal.y} r="9" fill={colours[2]} opacity=".83" /> :
            crystals.map((crystal, i) => <g key={crystal} transform={`translate(${130 + i * 70} 82)`}>
              <rect x="-14" y="-14" width="28" height="28" rx="5" transform="rotate(45)" fill={colours[i]} fillOpacity=".22" stroke={colours[i]} />
              <text y="4" textAnchor="middle" fill="#f8fafc" fontSize="13">{crystal}</text>
            </g>)}
          <circle cx={current.x} cy={current.y} r="7" fill={colours[0]} stroke="#e2e8f0" strokeWidth="2" />
        </>;
      }
      case "numbers": {
        const factors = Array.from({ length: value }, (_, i) => i + 1).filter(i => value % i === 0);
        return <>
          <text x="200" y="86" textAnchor="middle" fill={colours[0]} fontSize="42" fontWeight="700">{value}</text>
          <text x="200" y="112" textAnchor="middle" fill="#cbd5e1" fontSize="15">{isPrime(value) ? "Prime" : "Factors"}</text>
          {factors.map((factor, i) => <g key={factor} transform={`translate(${200 + (i - (factors.length - 1) / 2) * 32} 153)`}>
            <rect x="-14" y="-14" width="28" height="28" rx="5" fill="#233752" />
            <text y="5" textAnchor="middle" fill="#f8fafc" fontSize="13">{factor}</text>
          </g>)}
        </>;
      }
      case "logic": {
        let cells = Array.from({ length: 29 }, (_, i) => second ? signature.intersections[i] % 2 : Number(i === 14));
        return Array.from({ length: 15 }, (_, row) => {
          const previous = cells;
          cells = stepCells(cells, value);
          return <g key={row}>{previous.map((cell, i) => <rect key={i} x={26 + i * 12} y={26 + row * 12} width="10" height="10" rx="1" fill={cell ? colours[0] : "#19263a"} />)}</g>;
        });
      }
      case "ecosystem": {
        const seasons = ecosystem(value);
        const path = seasons.map(entry => ({ x: 36 + 32 * entry.season, y: 192 - entry.population * 3 }));
        return <>
          <path d="M36 24 V192 H356" fill="none" stroke="#475569" />
          <text x="40" y="22" fill="#cbd5e1" fontSize="12">Population</text>
          <text x="307" y="213" fill="#cbd5e1" fontSize="12">Season</text>
          <polyline points={points(path)} stroke={colours[0]} strokeWidth="3" fill="none" />
          {path.map((point, i) => <g key={i}>
            <circle cx={point.x} cy={point.y} r="4" fill={colours[0]} />
            <text x={point.x} y={point.y - 9} textAnchor="middle" fill="#e2e8f0" fontSize="10">{seasons[i].population}</text>
          </g>)}
        </>;
      }
      case "observatory": {
        const digits = [MOSS_STRANDS.black[value - 1], MOSS_STRANDS.blue[value - 1], MOSS_STRANDS.red[value - 1]];
        return <>
          <text x="200" y="46" textAnchor="middle" fill="#cbd5e1" fontSize="15">Position {value}</text>
          {digits.map((digit, i) => <g key={i} transform={`translate(${104 + i * 96} 105)`}>
            <circle r="30" fill={colours[i]} fillOpacity=".13" stroke={colours[i]} />
            <text y="8" textAnchor="middle" fill={colours[i]} fontSize="28">{digit}</text>
            <text y="48" textAnchor="middle" fill="#cbd5e1" fontSize="12">{["Structure", "Motion", "Behaviour"][i]}</text>
          </g>)}
          <text x="200" y="188" textAnchor="middle" fill={colours[0]} fontSize="16">Remainder {digits.reduce((sum, digit) => sum + Number(digit), 0) % 10}</text>
        </>;
      }
      case "fractions":
        return Array.from({ length: parts }, (_, i) => {
          const a = polar(TAU * i / parts - Math.PI / 2, 82);
          const b = polar(TAU * (i + 1) / parts - Math.PI / 2, 82);
          const path = `M200 116 L${200 + a.x} ${116 + a.y} A82 82 0 0 1 ${200 + b.x} ${116 + b.y} Z`;
          return <path key={i} d={path} stroke="#08121e" strokeWidth="2" fill={selected.includes(i) ? colours[2] : colours[i % 2] + "70"} onClick={() => onSlice(i)} className="cursor-pointer" />;
        });
    }
  })();
  const viewBox = id === "garden" || id === "fractions" ? "68 0 264 234" : "0 0 400 234";
  return <svg viewBox={viewBox} role="img" aria-label={`${id} simulation`} className="h-full max-h-full w-full" preserveAspectRatio="xMidYMid meet">{structure}</svg>;
}
