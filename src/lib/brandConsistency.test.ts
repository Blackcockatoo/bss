import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ANALYTICS_ALLOWED_PREFIXES } from "@/lib/analyticsBoundary";
import { STUDIO_CREATOR_LINE, STUDIO_MARK, STUDIO_NAME } from "@/lib/brand";
import * as identity from "@/lib/studio/identity";

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

async function loadNotice(schools: boolean) {
  vi.resetModules();
  vi.doMock("@/lib/env/features", () => ({ IS_SCHOOLS_PROFILE: schools }));
  return (await import("@/lib/legalNotice")).LEGAL_NOTICE_TEXT;
}

afterEach(() => {
  vi.resetModules();
  vi.doUnmock("@/lib/env/features");
});

describe("studio brand name", () => {
  it("is one plain-text constant that a screen reader can say", () => {
    expect(STUDIO_NAME).toBe("Blue Snake Studios");
    expect(STUDIO_NAME).not.toContain("$");
    expect(STUDIO_CREATOR_LINE).toBe("Created by Blue Snake Studios");
    // The "$" spelling exists only as a visual mark.
    expect(STUDIO_MARK).toBe("B$S");
  });

  it("is what the studio identity module and the schools attribution re-use", () => {
    expect(identity.STUDIO_NAME).toBe(STUDIO_NAME);
    expect(read("src/app/schools/content.ts")).toContain(
      "SCHOOL_ATTRIBUTION = STUDIO_CREATOR_LINE",
    );
  });
});

describe("free for schools vs the licence notice", () => {
  it.each([
    ["consumer", false],
    ["school", true],
  ])("%s footer notice says MIT code and free-for-schools, nothing else about licences", async (_label, schools) => {
    const text = await loadNotice(schools);

    expect(text).toContain("open source under the MIT License");
    expect(text).toContain("free for every school, permanently");
    expect(text).not.toMatch(/limited/i);
    expect(text).not.toMatch(/educational[- ]use/i);
    expect(text).not.toMatch(/pilot/i);
    expect(text).not.toMatch(/school receives/i);
  });

  it("matches the repository licence and the pricing page", () => {
    expect(read("LICENSE")).toMatch(/^MIT License/);
    expect(read("README.md")).toContain("licensed under the MIT License");
    expect(read("src/app/pricing/page.tsx")).toContain(
      "free for every school",
    );
  });
});

describe("analytics wording matches the analytics boundary", () => {
  it("only runs on the two pages the pricing copy names", () => {
    // /pricing says analytics loads only on "this page and the Studio page".
    expect([...ANALYTICS_ALLOWED_PREFIXES]).toEqual(["/pricing", "/studio"]);
    const pricing = read("src/app/pricing/page.tsx");
    expect(pricing).toContain("Product analytics loads only on this page");
    expect(pricing).toContain("the Studio page");
  });

  it("does not claim consumer trackers are out", () => {
    expect(read("src/components/MetaPetLoadingScreen.tsx")).not.toMatch(
      /trackers out/i,
    );
  });
});
