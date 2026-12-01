"use client";

import Link from "next/link";
import { DNAPlayRoom } from "@/components/dna-play/DNAPlayRoom";
import { PetRegistryBootstrap } from "@/components/PetRegistryBootstrap";
import { useEnforceChildSafeClientRoute } from "@/lib/childSafeRoute.client";

export default function DigitalDNAPlayPage() {
  const childSafeBlocked = useEnforceChildSafeClientRoute("/digital-dna/play");
  if (childSafeBlocked) return null;

  return (
    <main className="min-h-screen bg-slate-950 px-3 pb-28 pt-5 text-white sm:px-6 sm:pt-8">
      <PetRegistryBootstrap />
      <div className="mx-auto max-w-4xl">
        <Link href="/digital-dna" className="mb-4 inline-flex min-h-11 items-center rounded-xl border border-cyan-400/30 px-4 font-semibold text-cyan-100 focus-visible:outline focus-visible:outline-cyan-300">
          ← Digital DNA Lab
        </Link>
        <DNAPlayRoom />
      </div>
    </main>
  );
}
