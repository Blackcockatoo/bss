import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isMirrorWorldPreview } from "@/lib/env/mirrorWorld";
import { MirrorWorld } from "./MirrorWorld";

export const metadata: Metadata = {
  title: "Mirror World · MetaPet review",
  robots: { index: false, follow: false },
};

export default function MirrorWorldPage() {
  if (!isMirrorWorldPreview()) notFound();
  return <MirrorWorld />;
}
