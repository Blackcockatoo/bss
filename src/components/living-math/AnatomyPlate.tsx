import { anatomicalContour, type CompanionAnatomy } from "@/lib/moss60/living/anatomy";

export function AnatomyPlate({ anatomy, x, y, radius, colour, form }: {
  anatomy: CompanionAnatomy; x: number; y: number; radius: number; colour: string;
  form: "auralia" | "evolved" | "geometry";
}) {
  return <g data-moss60-anatomy={form} pointerEvents="none" aria-hidden="true"
    transform={`translate(${x} ${y}) scale(${radius})`} stroke={colour} fill="none" strokeWidth=".026">
    <path d={anatomicalContour(anatomy, 0, 0, 1.12, 1.04, form === "geometry")} fill={colour} fillOpacity=".07" opacity=".8" />
    {form === "geometry" ? anatomy.links.map(([a, b], i) =>
      <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} opacity=".65" />) :
      anatomy.cells.map((cell, i) => <polygon key={i} points={cell.map(p => `${p.x * .69},${p.y * .69}`).join(" ")} opacity=".42" />)}
    {form === "auralia" && <polyline points={anatomy.spiral.map(p => `${p.x},${p.y}`).join(" ")} opacity=".7" />}
    {form === "evolved" && [-1, 1].map(side => <g key={side} transform={`scale(${side} 1) translate(.47 -.1) rotate(43) scale(.52)`}>
      {anatomy.branches.map(({ from, to, level }, i) => <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} strokeWidth={.06 / (level + 1)} />)}
    </g>)}
    {anatomy.lens.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r=".055" fill={colour} />)}
  </g>;
}
