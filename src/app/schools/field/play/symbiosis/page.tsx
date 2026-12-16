import type { Metadata } from "next";
import { SymbiosisShell } from "@/components/symbiosis/SymbiosisShell";
import SecurityLaboratory from "@/components/symbiosis/SecurityLaboratory";

export const metadata: Metadata = { title: "Symbiosis Security Laboratory | MetaPet School" };

export default function SchoolSymbiosisPage() {
  return <SymbiosisShell school><SecurityLaboratory /></SymbiosisShell>;
}
