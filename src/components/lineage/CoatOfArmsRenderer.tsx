/**
 * Coat of Arms SVG Renderer
 *
 * Renders heraldic coats of arms as SVG
 */

"use client";

import React, { useId } from "react";
import reliefs from "./heraldicReliefs.json";
import type {
  CoatOfArms,
  HeraldTincture,
  HeraldCharge,
  HeraldDivision,
  LineageMarker,
} from "@/lib/lineage/types";

const RELIEFS: Record<HeraldCharge, string> = reliefs;

const RELIEF_TONES: Record<HeraldTincture, readonly [string, string, string]> = {
  or: ["51300d", "c79738", "fff2b7"],
  argent: ["353e50", "aebed0", "ffffff"],
  azure: ["071e45", "2767aa", "b8e4ff"],
  gules: ["3c0d19", "ad3644", "ffd6b7"],
  sable: ["090b12", "3c434d", "bdc5cc"],
  vert: ["092d24", "2b8262", "c8f3b4"],
  purpure: ["231338", "7951a6", "ebceff"],
  tenne: ["3d2113", "b16730", "ffddb5"],
};

interface CoatOfArmsRendererProps {
  coatOfArms: CoatOfArms;
  size?: number;
  showMarkers?: boolean;
  label?: string;
}

export const CoatOfArmsRenderer: React.FC<CoatOfArmsRendererProps> = ({
  coatOfArms,
  size = 200,
  showMarkers = true,
  label = "Companion coat of arms",
}) => {
  const scope = useId().replace(/:/g, "");
  const { division, field, fieldSecondary, charges, lineageMarkers } =
    coatOfArms;
  const markers = showMarkers ? lineageMarkers.slice(0, 4) : [];
  const reliefTinctures = new Set([...charges, ...markers].map(({ tincture }) => tincture));

  return (
    <svg
      viewBox="0 0 100 120"
      width={size}
      height={size * 1.2}
      className="coat-of-arms"
      role="img"
      aria-labelledby={`${scope}-title`}
      aria-describedby={`${scope}-description`}
      style={{ maxWidth: "100%", height: "auto", overflow: "visible" }}
    >
      <title id={`${scope}-title`}>{label}</title>
      <desc id={`${scope}-description`}>
        {division.replaceAll("-", " ")} shield, {field}
        {fieldSecondary ? ` and ${fieldSecondary}` : ""};{" "}
        {charges.map((charge) => charge.charge).join(", ")}. Generation{" "}
        {coatOfArms.generation}.
      </desc>
      <defs>
        <clipPath id={`${scope}-shield`}>
          <path d="M12 12H88V60Q88 84 50 98Q12 84 12 60Z" />
        </clipPath>
        <linearGradient id={`${scope}-sheen`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fff" stopOpacity=".32" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#020617" stopOpacity=".45" />
        </linearGradient>
        <linearGradient id={`${scope}-rim`}>
          <stop stopColor="#61411f" />
          <stop offset=".27" stopColor="#ffdfa0" />
          <stop offset=".53" stopColor="#906035" />
          <stop offset=".72" stopColor="#e8bc72" />
          <stop offset="1" stopColor="#3c271a" />
        </linearGradient>
        {/* Gradients for metallic effects */}
        <linearGradient
          id={`${scope}-goldGradient`}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#f4df9e" />
          <stop offset="50%" stopColor="#c49a44" />
          <stop offset="100%" stopColor="#8a602b" />
        </linearGradient>
        <linearGradient
          id={`${scope}-silverGradient`}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#F5F5F5" />
          <stop offset="50%" stopColor="#E0E0E0" />
          <stop offset="100%" stopColor="#C0C0C0" />
        </linearGradient>

        {Array.from(reliefTinctures, tincture => <ReliefFilter key={tincture} scope={scope} tincture={tincture} />)}
        {/* Shield glow */}
        <filter id={`${scope}-shieldGlow`}>
          <feGaussianBlur stdDeviation="1" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Shield outline */}
      <ShieldOutline scope={scope} />
      <g clipPath={`url(#${scope}-shield)`}>
        {/* Shield field (background and division) */}
        <ShieldField
          scope={scope}
          division={division}
          field={field}
          fieldSecondary={fieldSecondary}
        />

        <path
          d="M18 26V18H28M72 18H82V26M18 56v5m64 -5v5M43 88l7 3 7 -3"
          fill="none"
          stroke="#fff2c4"
          strokeWidth=".7"
          strokeOpacity=".48"
          aria-hidden="true"
        />

        {/* Charges (symbols) */}
        {charges.map((charge, i) => (
          <ChargeRenderer
            key={i}
            scope={scope}
            charge={charge.charge}
            tincture={charge.tincture}
            position={charge.position}
          />
        ))}

        {/* Lineage markers */}
        {markers.length > 0 && (
          <g className="lineage-markers">
            {markers.map((marker, i) => (
              <LineageMarkerRenderer
                key={i}
                scope={scope}
                marker={marker}
                index={i}
              />
            ))}
          </g>
        )}

        <path
          d="M12 12H88V60Q88 84 50 98Q12 84 12 60Z"
          fill={`url(#${scope}-sheen)`}
          pointerEvents="none"
        />
      </g>
      <path
        d="M10 10H90V60Q90 85 50 100Q10 85 10 60Z"
        fill="none"
        stroke={`url(#${scope}-rim)`}
        strokeWidth="3.8"
      />
      <path
        d="M8 8H92V60Q92 87 50 102Q8 87 8 60Z"
        fill="none"
        stroke="#110d17"
        strokeWidth=".9"
      />
      <path
        d="M15 15H85V60Q85 81 50 94Q15 81 15 60Z"
        fill="none"
        stroke="#fff"
        strokeOpacity=".3"
        strokeWidth=".6"
      />
      {/* Generation number */}
      {coatOfArms.generation > 0 && (
        <text
          x="50"
          y="115"
          textAnchor="middle"
          fontSize="8"
          fill="#94a3b8"
          fontFamily="serif"
          fontStyle="italic"
        >
          Gen {coatOfArms.generation}
        </text>
      )}
    </svg>
  );
};

// Shield outline path
const ShieldOutline: React.FC<{ scope: string }> = ({ scope }) => (
  <path
    d="M 10 10 L 90 10 L 90 60 Q 90 85 50 100 Q 10 85 10 60 Z"
    fill="none"
    stroke="#333"
    strokeWidth="2"
    filter={`url(#${scope}-shieldGlow)`}
  />
);

// Shield field renderer
interface ShieldFieldProps {
  scope: string;
  division: HeraldDivision;
  field: HeraldTincture;
  fieldSecondary?: HeraldTincture;
}

const ShieldField: React.FC<ShieldFieldProps> = ({
  scope,
  division,
  field,
  fieldSecondary,
}) => {
  const fieldColor = tinctureToColor(field, scope);
  const fieldSecondaryColor = fieldSecondary
    ? tinctureToColor(fieldSecondary, scope)
    : fieldColor;

  const clipPath = "M 12 12 L 88 12 L 88 60 Q 88 84 50 98 Q 12 84 12 60 Z";

  switch (division) {
    case "plain":
      return <path d={clipPath} fill={fieldColor} />;

    case "per-pale": // Vertical split
      return (
        <g>
          <path d="M 12 12 L 50 12 L 50 98 Q 12 84 12 60 Z" fill={fieldColor} />
          <path
            d="M 50 12 L 88 12 L 88 60 Q 88 84 50 98 Z"
            fill={fieldSecondaryColor}
          />
        </g>
      );

    case "per-fess": // Horizontal split
      return (
        <g>
          <path d="M 12 12 L 88 12 L 88 55 L 12 55 Z" fill={fieldColor} />
          <path
            d="M 12 55 L 88 55 L 88 60 Q 88 84 50 98 Q 12 84 12 60 Z"
            fill={fieldSecondaryColor}
          />
        </g>
      );

    case "quarterly": // Four quarters
      return (
        <g>
          <path d="M 12 12 L 50 12 L 50 55 L 12 55 Z" fill={fieldColor} />
          <path
            d="M 50 12 L 88 12 L 88 55 L 50 55 Z"
            fill={fieldSecondaryColor}
          />
          <path
            d="M 12 55 L 50 55 L 50 98 Q 12 84 12 60 Z"
            fill={fieldSecondaryColor}
          />
          <path d="M 50 55 L 88 55 L 88 60 Q 88 84 50 98 Z" fill={fieldColor} />
        </g>
      );

    case "per-bend": // Diagonal (top-left to bottom-right)
      return (
        <g>
          <clipPath id={`${scope}-shieldClip`}>
            <path d={clipPath} />
          </clipPath>
          <g clipPath={`url(#${scope}-shieldClip)`}>
            <path
              d="M 12 12 L 88 12 L 88 98 L 12 98 Z"
              fill={fieldSecondaryColor}
            />
            <path d="M 12 12 L 88 12 L 12 98 Z" fill={fieldColor} />
          </g>
        </g>
      );

    case "per-saltire": // X-shaped division
      return (
        <g>
          <clipPath id={`${scope}-shieldClipSaltire`}>
            <path d={clipPath} />
          </clipPath>
          <g clipPath={`url(#${scope}-shieldClipSaltire)`}>
            <path d={clipPath} fill={fieldColor} />
            <path d="M 50 55 L 12 12 L 88 12 Z" fill={fieldSecondaryColor} />
            <path d="M 50 55 L 88 98 L 12 98 Z" fill={fieldSecondaryColor} />
          </g>
        </g>
      );

    case "chevron": // V-shaped
      return (
        <g>
          <path d={clipPath} fill={fieldSecondaryColor} />
          <path
            d="M 12 65 L 50 30 L 88 65 L 88 60 Q 88 84 50 98 Q 12 84 12 60 Z"
            fill={fieldColor}
          />
        </g>
      );

    case "canton": // Small square in top-left corner
      return (
        <g>
          <path d={clipPath} fill={fieldColor} />
          <rect
            x="12"
            y="12"
            width="30"
            height="30"
            fill={fieldSecondaryColor}
          />
        </g>
      );

    default:
      return <path d={clipPath} fill={fieldColor} />;
  }
};

// Charge renderer
interface ChargeRendererProps {
  scope: string;
  charge: HeraldCharge;
  tincture: HeraldTincture;
  position: { x: number; y: number; scale: number; rotation: number };
}

const ChargeRenderer: React.FC<ChargeRendererProps> = ({
  scope,
  charge,
  tincture,
  position,
}) => {
  const { x, y, scale, rotation } = position;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale}) rotate(${rotation})`}>
      <ChargeRelief scope={scope} charge={charge} tincture={tincture} />
    </g>
  );
};

// Lineage marker renderer
interface LineageMarkerRendererProps {
  scope: string;
  marker: LineageMarker;
  index: number;
}

const LineageMarkerRenderer: React.FC<LineageMarkerRendererProps> = ({
  scope,
  marker,
  index,
}) => {
  const positions = [
    { x: 19, y: 20 },
    { x: 81, y: 20 },
    { x: 19, y: 50 },
    { x: 81, y: 50 },
  ];
  const { x, y } = positions[index];

  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle r="4.5" fill="#11121b" stroke={`url(#${scope}-rim)`} strokeWidth=".8" />
      <g transform="scale(.35)">
        <ChargeRelief scope={scope} charge={marker.charge} tincture={marker.tincture} />
      </g>
    </g>
  );
};

// Helper: Convert tincture to CSS color
function tinctureToColor(tincture: HeraldTincture, scope: string): string {
  const colors: Record<HeraldTincture, string> = {
    or: `url(#${scope}-goldGradient)`,
    argent: `url(#${scope}-silverGradient)`,
    azure: "#155ea8",
    gules: "#E03C31",
    sable: "#1C1C1C",
    vert: "#009B77",
    purpure: "#7947bb",
    tenne: "#CD7F32",
  };
  return colors[tincture];
}

function ReliefFilter({ scope, tincture }: { scope: string; tincture: HeraldTincture }) {
  const tones = RELIEF_TONES[tincture];
  const channel = (offset: number) =>
    tones.map(tone => (Number.parseInt(tone.slice(offset, offset + 2), 16) / 255).toFixed(3)).join(" ");
  return (
    <filter id={`${scope}-relief-${tincture}`} x="-20%" y="-20%" width="140%" height="145%" colorInterpolationFilters="sRGB">
      <feComponentTransfer>
        <feFuncR type="table" tableValues={channel(0)} />
        <feFuncG type="table" tableValues={channel(2)} />
        <feFuncB type="table" tableValues={channel(4)} />
      </feComponentTransfer>
      <feDropShadow dx="0" dy=".7" stdDeviation=".55" floodColor="#020617" floodOpacity=".86" />
    </filter>
  );
}

function ChargeRelief({ scope, charge, tincture }: { scope: string; charge: HeraldCharge; tincture: HeraldTincture }) {
  // The certificate copies the shield SVG for printing, so the image travels with it.
  return <image href={RELIEFS[charge]} x="-12" y="-12" width="24" height="24" filter={`url(#${scope}-relief-${tincture})`} />;
}

export function HeraldicChargeGlyph({ charge }: { charge: HeraldCharge }) {
  const scope = useId().replace(/:/g, "");
  return (
    <svg viewBox="-14 -14 28 28" className="size-16" aria-hidden="true">
      <defs><ReliefFilter scope={scope} tincture="or" /></defs>
      <ChargeRelief scope={scope} charge={charge} tincture="or" />
    </svg>
  );
}

export function HeraldicDivisionGlyph({ division }: { division: HeraldDivision }) {
  const scope = useId().replace(/:/g, "");
  return (
    <svg viewBox="8 8 84 94" className="h-14 w-12 shrink-0" aria-hidden="true">
      <defs>
        <clipPath id={`${scope}-shape`}><path d="M12 12H88V60Q88 84 50 98Q12 84 12 60Z" /></clipPath>
      </defs>
      <g clipPath={`url(#${scope}-shape)`}>
        <ShieldField scope={scope} division={division} field="azure" fieldSecondary="tenne" />
      </g>
      <path d="M12 12H88V60Q88 84 50 98Q12 84 12 60Z" fill="none" stroke="#e8bc72" strokeWidth="3" />
    </svg>
  );
}
