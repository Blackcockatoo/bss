"use client";

import {
  CRYSTAL_HEART,
  ETHEREAL_BACKGROUND,
  HOLOGRAPHIC_VAULT,
  PHOENIX_WINGS,
  QUANTUM_DATA_FLOW,
  VOID_MASK,
} from "@/lib/addons/catalog";
import type { AddonTemplate } from "@/lib/addons/catalog";
import { CUSTOM_ADDONS } from "@/lib/addons/customAddons";
import { AddonArtwork } from "@/components/addons/AddonArtwork";
import { STARTER_TEMPLATE_IDS, initializeStarterAddons } from "@/lib/addons/starter";
import { useEnforceChildSafeClientRoute } from "@/lib/childSafeRoute.client";
import { useSubscription } from "@/lib/pricing/hooks";
import Link from "next/link";
import { useState } from "react";

const PREMIUM_ADDONS: AddonTemplate[] = [
  HOLOGRAPHIC_VAULT,
  ETHEREAL_BACKGROUND,
  QUANTUM_DATA_FLOW,
  PHOENIX_WINGS,
  CRYSTAL_HEART,
  VOID_MASK,
];

const CUSTOM_COLLECTION_ADDONS: AddonTemplate[] = Object.values(
  CUSTOM_ADDONS,
).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));

const collections = {
  "Moon Garden": CUSTOM_COLLECTION_ADDONS.filter(item => item.metadata.tags?.includes("moon-garden")),
  "Workshop": CUSTOM_COLLECTION_ADDONS.filter(item => !item.metadata.tags?.includes("moon-garden")),
  "Companion Pass": PREMIUM_ADDONS,
};
type Collection = keyof typeof collections;

export default function ShopPage() {
  const blocked = useEnforceChildSafeClientRoute("/shop");
  const subscription = useSubscription();
  const [collection, setCollection] = useState<Collection>("Moon Garden");
  const [unlocking, setUnlocking] = useState(false);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<AddonTemplate>(collections["Moon Garden"][0]);
  if (blocked) return null;

  async function claimStarterKit() {
    setUnlocking(true);
    const result = await initializeStarterAddons();
    setMessage(result.success
      ? result.addonsCreated ? `Added ${result.addonsCreated} items to your wardrobe.` : "Your starter kit is already in your wardrobe."
      : "The starter kit could not be added. Try again.");
    setUnlocking(false);
  }

  const starter = STARTER_TEMPLATE_IDS.some(id => id === selected.id);
  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Add-on shop</h1>
        <Link href="/pet?wardrobe=open" className="rounded-full border border-cyan-300/40 px-4 py-2 text-sm font-semibold text-cyan-100">Open wardrobe →</Link>
      </header>
      <nav aria-label="Shop collections" className="flex flex-wrap gap-2">
        {(Object.keys(collections) as Collection[]).map(name => (
          <button key={name} aria-pressed={collection === name}
            className="min-h-11 rounded-full border border-slate-700 px-4 text-sm aria-pressed:border-cyan-300 aria-pressed:bg-cyan-200 aria-pressed:text-slate-950"
            onClick={() => { setCollection(name); setSelected(collections[name][0]); }}>{name}</button>
        ))}
      </nav>
      <section aria-label="Featured item" className="grid overflow-hidden rounded-3xl border border-indigo-300/30 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 sm:grid-cols-[2fr_3fr]">
        <div className="h-40 sm:h-full sm:min-h-56"><AddonArtwork visual={selected.visual} /></div>
        <div className="space-y-3 p-5 sm:p-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-200">{selected.rarity} · {selected.category}</p>
          <h2 className="text-2xl font-bold">{selected.name}</h2>
          <p className="text-sm text-slate-300">{selected.description}</p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(selected.modifiers ?? {}).map(([stat, value]) => <span key={stat} className="rounded-lg bg-white/10 px-2 py-1 text-xs">+{value} {stat}</span>)}
          </div>
          {starter ? (
            <button onClick={claimStarterKit} disabled={unlocking} className="min-h-11 rounded-xl bg-cyan-200 px-4 text-sm font-bold text-slate-950 disabled:opacity-60">
              {unlocking ? "Adding items…" : "Collect starter kit"}
            </button>
          ) : collection === "Companion Pass" && subscription.planId === "free" ? (
            <Link className="inline-block rounded-xl border border-violet-300/50 px-4 py-3 text-sm" href="/pricing">View Companion Pass</Link>
          ) : null}
          <Link className="inline-block px-3 py-3 text-sm font-semibold text-cyan-200 underline underline-offset-4" href={`/pet?wardrobe=${selected.id}`}>View on pet</Link>
          <p role="status" className="text-sm text-cyan-200 empty:hidden">{message}</p>
        </div>
      </section>
      <h2 className="text-xl font-semibold">{collection} <span className="text-sm font-normal text-slate-400">· {collections[collection].length} items</span></h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {collections[collection].map(item => (
          <button key={item.id} aria-pressed={selected.id === item.id} className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-left hover:border-cyan-300 aria-pressed:ring-2 aria-pressed:ring-cyan-300" onClick={() => setSelected(item)}>
            <div className="h-28 sm:h-36"><AddonArtwork visual={item.visual} /></div>
            <div className="p-3"><p className="text-xs capitalize text-cyan-200">{item.category}</p><p className="font-semibold">{item.name}</p></div>
          </button>
        ))}
      </div>
    </main>
  );
}
