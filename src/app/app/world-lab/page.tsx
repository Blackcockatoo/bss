import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WorldLab } from "@/components/living-math/WorldLab";
import { IS_SCHOOLS_PROFILE } from "@/lib/env/features";
import { WORLDS } from "@/lib/moss60/living/worlds";

export const metadata: Metadata = {
  title: "Mathematical World Lab · MetaPet",
  description: "Grow patterns, launch seeds and build with your companion.",
  robots: { index: false, follow: false },
};

export default async function WorldLabPage({ searchParams }: { searchParams: Promise<{ world?: string | string[] }> }) {
  if (IS_SCHOOLS_PROFILE) notFound();
  const { world } = await searchParams;
  const initial = WORLDS.find(item => item.id === world)?.id ?? "garden";
  return <WorldLab key={initial} initial={initial} />;
}
