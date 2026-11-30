import type { AddonVisual } from "@/lib/addons/types";

/** Show the collectible's illustration or its actual equipped silhouette. */
export function AddonArtwork({ visual }: { visual: AddonVisual }) {
  const { primary, secondary, accent, glow } = visual.colors;
  return (
    <div aria-hidden="true" className="relative grid h-full w-full place-items-center overflow-hidden"
      style={{ background: `radial-gradient(ellipse at 50% 60%, ${glow}, transparent 70%), #0c1020` }}>
      {visual.previewAsset ? (
        <img alt="" loading="lazy" src={visual.previewAsset} className="h-full w-full object-contain" />
      ) : (
        <svg viewBox="0 0 100 100" className="h-full max-h-36 w-full p-2">
          <circle cx="50" cy="50" r="45" fill="none" stroke={accent} strokeOpacity=".24" strokeDasharray="1 4" />
          {visual.svgPath ? <path d={visual.svgPath} fill={primary} stroke={accent} strokeWidth="2" strokeLinejoin="round" /> : (
            <g fill="none" strokeWidth="4">
              <ellipse cx="50" cy="50" rx="35" ry="16" stroke={secondary} transform="rotate(-35 50 50)" />
              <ellipse cx="50" cy="50" rx="35" ry="16" stroke={accent} transform="rotate(35 50 50)" />
              <circle cx="50" cy="50" r="10" fill={primary} stroke={accent} />
            </g>
          )}
        </svg>
      )}
    </div>
  );
}
