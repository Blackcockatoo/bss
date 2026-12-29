import { readdirSync, readFileSync, statSync } from "node:fs";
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
    expect(habitat).toContain('dynamic(() => import("@/pet/dreamlab/DreamLabPanel"))');
    // The panel lives in the Pet habits fold-out, next to the twin experiment.
    expect(habitat.indexOf("<DreamLabPanel />")).toBeGreaterThan(habitat.indexOf("{lab && <TwinLab />}"));
    expect(habitat.indexOf("<DreamLabPanel />")).toBeLessThan(habitat.indexOf("</details>"));
  });

  it("is not imported by any school or Field route", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      let entries: string[] = [];
      try { entries = readdirSync(dir); } catch { return; }
      for (const entry of entries) {
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(tsx?|mjs|js)$/.test(entry) && /dreamlab|DreamLab/.test(readFileSync(path, "utf8"))) offenders.push(path);
      }
    };
    for (const dir of ["src/app/schools", "src/app/school-game", "src/components/schools", "src/lib/schools"]) walk(join(process.cwd(), dir));
    expect(offenders).toEqual([]);
  });

  it("is swapped for an empty stand-in in school and child-safe builds", () => {
    const config = read("next.config.js");
    expect(config).toContain("if (schoolOrChildSafeBuild)");
    expect(config).toContain("NormalModuleReplacementPlugin");
    expect(config).toContain("DreamLabPanel.excluded.tsx");
    expect(config).toMatch(/NEXT_PUBLIC_APP_PROFILE[\s\S]*"schools"/);
    expect(config).toContain("NEXT_PUBLIC_CHILD_SAFE_BASELINE");
    const excluded = read("src/pet/dreamlab/DreamLabPanel.excluded.tsx");
    expect(excluded).toContain("return null");
    expect(excluded).not.toMatch(/import|DreamPool|simulation/);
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
