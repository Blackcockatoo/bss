'use client';

import Link from 'next/link';
import { Compass, Dna, Gamepad2, Paintbrush, PawPrint, Shapes, Swords, Wrench } from 'lucide-react';

import { ARCADE_ROUTE } from '@/lib/games/arcade';
import { IS_SCHOOLS_PROFILE } from '@/lib/env/features';
import { useStore } from '@/lib/store';

const actionCards = [
  {
    title: 'Go to Pet',
    description: 'Check mood, vitals, growth status, and the active inherited body for your companion.',
    href: '/pet',
    icon: PawPrint,
  },
  {
    title: 'View Genome',
    description: 'Inspect the active pet genome and traits in a readable summary.',
    href: '/app/genome',
    icon: Dna,
  },
  {
    title: 'Open Navigator & Activities',
    description:
      'Use the compass, network, and geometry wheel, then battle, explore, and play mini-games.',
    href: '/app/activities',
    icon: Compass,
  },
  {
    title: 'Mini-Game Arcade',
    description:
      'Play the evolution-scaled arcade: Memory Shuffle, Rhythm Pulse, Sigil Sequence, and Vimana Tetris.',
    href: '/app/activities?tab=games',
    icon: Gamepad2,
  },
  {
    title: 'Project Forge',
    description: 'Make music, tell a story or try an experiment.',
    href: '/project-forge',
    icon: Wrench,
  },
  {
    title: 'Body Forge',
    description:
      'Sculpt a custom body in the visual workshop, then send it straight to the canonical Meta-Pet runtime.',
    href: '/body-forge',
    icon: Paintbrush,
  },
  {
    title: 'Battle Arena',
    description: 'Enter the consciousness arena and fight the eight opponents.',
    href: '/app/battle',
    icon: Swords,
  },
  {
    title: 'Open MOSS60 Studio',
    description: "Access the repo's MOSS60 visual and cryptographic workspace.",
    href: '/app/moss60',
    icon: Shapes,
  },
];

/**
 * Full-screen arcade builds live outside the child-safe route policies, so the
 * schools profile must not advertise a link that only redirects away.
 */
const consumerArcadeCards = IS_SCHOOLS_PROFILE
  ? []
  : [
      {
        title: 'Full-Screen Arcade',
        description:
          'Leave the app shell for Monkey Invaders, Bubble Hex, and the rest of the standalone Blue Snake Studios games.',
        href: ARCADE_ROUTE,
        icon: Gamepad2,
      },
    ];

const allActionCards = [...actionCards, ...consumerArcadeCards];

export default function StudentAppHomePage() {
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
    <main className="mx-auto flex min-h-[70vh] w-full max-w-4xl flex-col gap-6 px-4 py-8">
      <header className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-300">Student App</p>
        <h1 className="mt-2 text-2xl font-semibold text-white">Welcome back, explorer</h1>
        <p className="mt-2 text-sm text-zinc-300">
          Choose something to play, explore or make with your companion.
        </p>
      </header>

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

      <section className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {allActionCards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-cyan-400"
          >
            <card.icon className="mb-2 size-7 text-cyan-200" aria-hidden="true" />
            <h3 className="text-base font-semibold text-white">{card.title}</h3>
            <p className="mt-2 text-sm text-zinc-400">{card.description}</p>
          </Link>
        ))}
      </section>
    </main>
  );
}
