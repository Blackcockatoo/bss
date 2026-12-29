import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getChildSafePolicy, isPathnameAllowedByPolicy } from "@/lib/childSafeBaseline";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("Dream laboratory stays consumer-only", () => {
  it("is not reachable through the school or Field policies", () => {
    for (const policy of ["schools", "field"] as const) {
      expect(isPathnameAllowedByPolicy("/pet", policy)).toBe(false);
      expect(getChildSafePolicy(policy).allowedExact.has("/pet")).toBe(false);
    }
  });

  it("only mounts inside the Alive stage, which is off for child-safe builds and metapet.school", () => {
    const stage = read("src/components/PetRuntimeStage.tsx");
    expect(stage).toMatch(/ENFORCE_CHILD_SAFE_BOUNDARY \|\|[\s\S]*metapet\\\.school[\s\S]*<AliveProvider/);
    const habitat = read("src/pet/alive/Habitat.tsx");
    expect(habitat).toContain("<DreamLabPanel />");
    // The panel lives in the Pet habits fold-out, next to the twin experiment.
    expect(habitat.indexOf("<DreamLabPanel />")).toBeGreaterThan(habitat.indexOf("{lab && <TwinLab />}"));
    expect(habitat.indexOf("<DreamLabPanel />")).toBeLessThan(habitat.indexOf("</details>"));
  });

  it("is not imported by any school or Field route", () => {
    const { execSync } = require("node:child_process") as typeof import("node:child_process");
    const hits = execSync("grep -rl 'dreamlab' src/app/schools src/app/school-game src/components/schools 2>/dev/null || true", {
      cwd: process.cwd(),
      encoding: "utf8",
    }).trim();
    expect(hits).toBe("");
  });

  it("loads the pool lazily and keeps it out of storage", () => {
    const panel = read("src/pet/dreamlab/DreamLabPanel.tsx");
    expect(panel).toContain('dynamic(() => import("./DreamPool")');
    expect(panel).toContain("{open && <DreamPool />}");
    for (const file of ["DreamLabPanel.tsx", "DreamPool.tsx", "simulation.ts", "draw.ts"]) {
      const source = read(`src/pet/dreamlab/${file}`);
      expect(source).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(/);
    }
  });
});
