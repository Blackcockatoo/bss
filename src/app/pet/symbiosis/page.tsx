import type { Metadata } from "next";
import { headers } from "next/headers";
import { SymbiosisShell } from "@/components/symbiosis/SymbiosisShell";
import Workspace from "@/components/symbiosis/Workspace";
import SecurityLaboratory from "@/components/symbiosis/SecurityLaboratory";
import { SYMBIOSIS_LAB } from "@/lib/symbiosis/surface";

export const metadata: Metadata = {
  title: "Symbiosis | MetaPet",
  robots: { index: false, follow: false },
};

export default async function SymbiosisPage() {
  const operational = (await headers()).get("x-bss-symbiosis-preview") === "1";
  return <SymbiosisShell>{operational ? <Workspace /> : <>
    <p>The experimental messaging workspace is available on the consumer review deployment.</p>
    <p><a href={SYMBIOSIS_LAB}>Open the classroom edition</a></p>
    <SecurityLaboratory />
  </>}</SymbiosisShell>;
}
