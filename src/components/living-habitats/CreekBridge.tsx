import { testBridge, type ProjectValues } from "@/lib/moss60/living/projects";

export function bridgeDeckDrop(x: number, bending: boolean) {
  const t = (x - 98) / 204;
  return bending ? 88 * t * (1 - t) : 0;
}

export function CreekBridge({ bridge, bending = false }: { bridge: ProjectValues; bending?: boolean }) {
  const [bays] = bridge;
  const { activeBraces } = testBridge(bridge);
  const x = (at: number) => 98 + at * 204 / bays;
  const drop = (at: number) => bridgeDeckDrop(x(at), bending);
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {Array.from({ length: bays }, (_, i) => (
      <path key={i} d={`M${x(i)} ${98 + drop(i)} L${x(i + .5)} ${i < activeBraces ? 121 : 105} L${x(i + 1)} ${98 + drop(i + 1)}`}
        stroke={bending ? "#f29e76" : "#af7856"} strokeWidth="3.5" />
    ))}
    <path d={bending ? "M98 98 Q200 142 302 98" : "M98 98 H302"} stroke="#3f2931" strokeWidth="12" />
    <path d={bending ? "M98 95 Q200 139 302 95" : "M98 95 H302"} stroke="#ffd39b" strokeWidth="5" />
    {[98, 302].map(value => <path key={value} d={`M${value} 85 V116`} stroke="#8e553e" strokeWidth="5" />)}
  </g>;
}
