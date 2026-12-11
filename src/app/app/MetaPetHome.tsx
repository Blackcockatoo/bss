"use client";

import Link from "next/link";
import { useState } from "react";
import { METAPET_SECTIONS, MIRROR_WORLD_FEATURE } from "@/lib/metapetFeatures";
import { useStore } from "@/lib/store";

export function MetaPetHome({ showMirrorWorld }: { showMirrorWorld: boolean }) {
  const [search, setSearch] = useState("");
  const words = search.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const sections = METAPET_SECTIONS.map((section) => {
    const features = showMirrorWorld && section.title === "Learn and investigate"
      ? [...section.features, MIRROR_WORLD_FEATURE]
      : section.features;
    return {
      ...section,
      features: features.filter(({ title, description }) =>
        words.every((word) =>
          `${section.title} ${title} ${description}`.toLocaleLowerCase().includes(word),
        ),
      ),
    };
  }).filter(({ features }) => features.length > 0);
  const resultCount = sections.reduce((count, section) => count + section.features.length, 0);

  const vitals = useStore((state) => state.vitals);
  const evolution = useStore((state) => state.evolution);
  const petType = useStore((state) => state.petType);

  const liveStats = [
    { label: 'Hunger', value: vitals.hunger },
    { label: 'Hygiene', value: vitals.hygiene },
    { label: 'Mood', value: vitals.mood },
    { label: 'Energy', value: vitals.energy },
  ];

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 pb-28 pt-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-white">MetaPet Home</h1>
        <p className="text-slate-300">Care for your pet, explore a world or make something.</p>
      </header>

      <div className="space-y-2">
        <label htmlFor="metapet-search" className="block font-medium text-white">Find an activity</label>
        <input
          id="metapet-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Try wardrobe, maths or games"
          className="min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-base text-white placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-cyan-300"
        />
        <p role="status" className="text-sm text-slate-300">
          {words.length > 0 && (resultCount === 0 ? "No activities found. Try another search." : `${resultCount} ${resultCount === 1 ? "activity" : "activities"} found.`)}
        </p>
      </div>

      <section className="rounded-xl border border-cyan-900/60 bg-cyan-950/20 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium text-cyan-100">Active companion</h2>
            <p className="mt-2 text-sm text-zinc-300">
              {petType === 'auralia'
                ? 'Auralia Companion'
                : petType === 'evolved'
                  ? 'Evolved / Body Forge'
                  : 'Geometry / Sri Yantra'} · {evolution.state} stage · Level{' '}
              {evolution.level}
            </p>
          </div>
          <div className="grid w-full gap-2 text-sm sm:min-w-[220px] sm:w-auto sm:grid-cols-2">
            {liveStats.map((stat) => (
              <div key={stat.label} className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2">
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">{stat.label}</p>
                <p className="text-base font-semibold text-white">{Math.round(stat.value)}%</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map(({ title, description, features }) => (
          <section key={title} className="rounded-2xl border border-slate-700 bg-slate-900/80 p-4">
            <h2 className="text-lg font-semibold text-white">{title}</h2>
            <p className="mt-1 text-sm text-slate-300">{description}</p>
            <ul className="mt-3 space-y-2">
              {features.map((feature) => (
                <li key={feature.href}>
                  <Link href={feature.href} prefetch={false} className="block min-h-11 rounded-xl border border-slate-700 px-3 py-2 hover:border-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300">
                    <span className="font-medium text-cyan-100">{feature.title}</span>
                    {"preview" in feature && <span className="ml-2 text-xs font-semibold text-amber-200">Review preview</span>}
                    <span className="block text-sm text-slate-300">{feature.description}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
