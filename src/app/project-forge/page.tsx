import { enforceChildSafeServerRoute } from "@/lib/childSafeRoute.server";
import { ProjectForgeClient } from "./ProjectForgeClient";

export default async function ProjectForgePage({ searchParams }: { searchParams: Promise<{ build?: string | string[] }> }) {
  // Schools and Field Mode are intentionally not allowlisted.
  enforceChildSafeServerRoute("/project-forge");
  const { build } = await searchParams;
  return <ProjectForgeClient key={build === "bridge" ? "bridge" : "default"} startWithBridge={build === "bridge"} />;
}
