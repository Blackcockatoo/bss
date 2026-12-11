"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import { HeraldicChargeGlyph, HeraldicDivisionGlyph } from "./CoatOfArmsRenderer";
import type { HeraldCharge, HeraldDivision } from "@/lib/lineage";
import "../living-genome/living-genome.css";

const TINCTURES = [
  {
    id: "or",
    name: "Or (Gold)",
    color: "bg-yellow-400",
    description: "Represents generosity, nobility, or wealth",
  },
  {
    id: "argent",
    name: "Argent (Silver)",
    color: "bg-gray-100",
    description: "Represents peace, innocence, or purity",
  },
  {
    id: "azure",
    name: "Azure (Blue)",
    color: "bg-blue-600",
    description: "Represents loyalty, truth, or protection",
  },
  {
    id: "gules",
    name: "Gules (Red)",
    color: "bg-red-600",
    description: "Represents courage, strength, or military power",
  },
  {
    id: "sable",
    name: "Sable (Black)",
    color: "bg-black",
    description: "Represents constancy, grief, or determination",
  },
  {
    id: "vert",
    name: "Vert (Green)",
    color: "bg-green-600",
    description: "Represents hope, joy, or fertility",
  },
  {
    id: "purpure",
    name: "Purpure (Purple)",
    color: "bg-purple-600",
    description: "Represents royalty, sovereignty, or justice",
  },
  {
    id: "tenne",
    name: "Tenne (Orange)",
    color: "bg-orange-600",
    description: "Represents strength, ambition, or endurance",
  },
];

const CHARGES = [
  { name: "Star", description: "Divine guidance or hope" },
  { name: "Moon", description: "Serenity, dreams, or protection" },
  { name: "Sun", description: "Enlightenment, glory, or truth" },
  { name: "Cross", description: "Faith, virtue, or redemption" },
  {
    name: "Chevron",
    description: "Protection, achievement, or victory",
  },
  { name: "Lion", description: "Courage, strength, or nobility" },
  { name: "Eagle", description: "Power, vision, or dominion" },
  { name: "Tree", description: "Growth, life, or wisdom" },
  { name: "Flower", description: "Beauty, grace, or fertility" },
  {
    name: "Crown",
    description: "Sovereignty, authority, or honor",
  },
  { name: "Key", description: "Trust, opening, or knowledge" },
  { name: "Sword", description: "War, justice, or protection" },
  { name: "Book", description: "Wisdom, learning, or truth" },
  { name: "Orb", description: "Power, dominion, or perfection" },
];

const DIVISIONS: { id: HeraldDivision; name: string; description: string }[] = [
  {
    id: "plain",
    name: "Plain",
    description: "Single unified color - foundation of any lineage",
  },
  {
    id: "per-pale",
    name: "Per Pale",
    description: "Divided vertically - represents balance of two forces",
  },
  {
    id: "per-fess",
    name: "Per Fess",
    description: "Divided horizontally - represents harmony and equality",
  },
  {
    id: "per-bend",
    name: "Per Bend",
    description: "Divided diagonally - represents dynamic change and flow",
  },
  {
    id: "per-saltire",
    name: "Per Saltire",
    description: "Divided in X pattern - represents crossing paths and destiny",
  },
  {
    id: "quarterly",
    name: "Quarterly",
    description: "Four quarters - represents unity of multiple lineages",
  },
  {
    id: "chevron",
    name: "Chevron",
    description:
      "Shaped like an inverted V - represents protection and ascension",
  },
  {
    id: "canton",
    name: "Canton",
    description: "Small section in corner - represents added distinction",
  },
];

export function HeraldryLegend() {
  const [activeTab, setActiveTab] = useState<
    "tinctures" | "charges" | "divisions"
  >("tinctures");

  return (
    <div className="living-world bg-slate-950/80 rounded-3xl border border-cyan-900/50 p-4 sm:p-6 mb-6">
      <h3 className="text-lg font-bold text-cyan-300 mb-4 flex items-center gap-2">
        <BookOpen className="h-5 w-5" /> Heraldry Reference
      </h3>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1 mb-4 border-b border-cyan-500/20">
        {(["tinctures", "charges", "divisions"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            aria-pressed={activeTab === tab}
            className={`px-2 py-2 text-sm font-semibold transition-colors capitalize ${
              activeTab === tab
                ? "text-cyan-300 border-b-2 border-cyan-300"
                : "text-gray-400 hover:text-gray-300"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tinctures Tab */}
      {activeTab === "tinctures" && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {TINCTURES.map((tincture) => (
            <div key={tincture.id} className="text-sm">
              <div
                className={`${tincture.color} h-12 rounded border border-gray-600 mb-2 flex items-center justify-center font-bold text-sm`}
              ></div>
              <p className="font-semibold text-gray-200 text-xs">
                {tincture.name}
              </p>
              <p className="text-gray-400 text-xs mt-1">
                {tincture.description}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Charges Tab */}
      {activeTab === "charges" && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {CHARGES.map((charge) => (
            <div
              key={charge.name}
              className="text-sm p-3 bg-slate-900/60 rounded-xl border border-slate-800"
            >
              <div className="mb-2 flex justify-center">
                <HeraldicChargeGlyph
                  charge={charge.name.toLowerCase() as HeraldCharge}
                />
              </div>
              <p className="font-semibold text-gray-200 text-xs">
                {charge.name}
              </p>
              <p className="text-gray-400 text-xs mt-1">{charge.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* Divisions Tab */}
      {activeTab === "divisions" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {DIVISIONS.map((division) => (
            <div
              key={division.id}
              className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3"
            >
              <HeraldicDivisionGlyph division={division.id} />
              <div>
                <p className="font-semibold text-gray-200">{division.name}</p>
                <p className="mt-1 text-sm text-gray-400">{division.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 p-3 bg-cyan-500/10 rounded border border-cyan-500/30 text-xs text-gray-300">
        Read your shield: Each lineage tells a story through its colors and
        symbols. Tinctures represent virtues, charges represent achievements,
        and divisions represent heritage.
      </div>
    </div>
  );
}
