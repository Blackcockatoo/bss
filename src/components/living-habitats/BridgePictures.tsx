import { ArrowRight, Hammer, Shovel, Sprout } from "lucide-react";
import { testBridge, type ProjectValues } from "@/lib/moss60/living/projects";
import { bridgeDeckDrop, CreekBridge } from "./CreekBridge";

export function BridgeLoadBlocks({ count, bending = false }: { count: number; bending?: boolean }) {
  return <g fill="#f7c778" stroke="#935e24">
    {Array.from({ length: count }, (_, i) => {
      const centre = 200 + (i - (count - 1) / 2) * 15;
      return <rect key={i} x={centre - 6} y={78 + bridgeDeckDrop(centre, bending)} width="12" height="13" rx="2" />;
    })}
  </g>;
}

const example: ProjectValues[] = [[3, 1, 6], [3, 3, 6]];

/** The illustrations and their numbers use the same rules as the test button. */
export function BridgePictureGuide() {
  return <div className="grid gap-3 rounded-xl border border-teal-700/30 bg-[#10232a] p-3 text-slate-100">
    <figure>
      <svg viewBox="68 18 264 150" className="mx-auto block w-full max-w-[26rem]" role="img"
        aria-label="The deck is the top surface, a bay is one section of the bridge, a brace is a triangular support, and the blocks on top represent the load.">
        <CreekBridge bridge={example[1]} />
        <BridgeLoadBlocks count={3} />
        <g fill="none" stroke="#9cdbce" strokeWidth="1.5">
          <path d="M103 47H137L155 93M260 43H246L213 80M113 144H128L146 115M232 132v7h68v-7M266 139v10" />
        </g>
        <g fill="#e9fbf6" fontSize="13" fontWeight="650">
          <text x="86" y="42">Deck</text>
          <text x="262" y="47">Load</text>
          <text x="83" y="149">Brace</text>
          <text x="252" y="162">One bay</text>
        </g>
      </svg>
      <figcaption className="text-center text-sm">A bay is one section. A brace is the triangle that supports it.</figcaption>
    </figure>
    <div className="grid gap-2 sm:grid-cols-2">
      {example.map(bridge => {
        const result = testBridge(bridge);
        return <figure key={bridge[1]} className="rounded-lg border border-slate-500/60 bg-slate-950/40 p-2.5">
          <svg viewBox="80 66 240 76" className="block w-full" role="img"
            aria-label={`${bridge[2]} blocks on a three-bay bridge with ${result.activeBraces} braced. The bridge ${result.holds ? "holds" : "bends"}.`}>
            <CreekBridge bridge={bridge} bending={!result.holds} />
            <BridgeLoadBlocks count={bridge[2]} bending={!result.holds} />
          </svg>
          <figcaption className="text-sm">
            <strong>{result.activeBraces} {result.activeBraces === 1 ? "braced bay" : "braced bays"} · {result.holds ? "Holds" : "Bends"}</strong>
            <span className="block text-slate-300">Load index {bridge[2]} × {bridge[0]} ÷ {result.activeBraces} = {result.demand}</span>
          </figcaption>
        </figure>;
      })}
    </div>
    <p className="text-sm text-slate-200">Both bridges have 3 bays and 6 load units. Only the number of braced bays changes. In this model, a load index of 8 or less holds.</p>
  </div>;
}

export function CreekPictureMap() {
  const steps = [
    { Icon: Hammer, name: "Build", place: "Project Forge" },
    { Icon: Shovel, name: "Test and collect", place: "Creek Crossing" },
    { Icon: Sprout, name: "Plant the seed", place: "Geometry Garden" },
  ];
  return <ol aria-label="Creek journey map" className="grid gap-2 sm:grid-cols-3">
    {steps.map(({ Icon, name, place }, i) => <li key={place} className="relative flex items-center gap-3 rounded-xl border border-teal-800 bg-teal-950/60 p-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-teal-900 text-amber-200"><Icon size={24} aria-hidden="true" /></span>
      <div><strong className="block text-sm">{name}</strong><span className="text-xs text-teal-100">{place}</span></div>
      {i < steps.length - 1 && <ArrowRight size={16} className="ml-auto hidden shrink-0 text-teal-300 sm:block" aria-hidden="true" />}
    </li>)}
  </ol>;
}
