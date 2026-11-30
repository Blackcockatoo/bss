import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = join(here, "../../../public");

const LEGACY_PAGES = [
  "geometry-sound.html",
  "moss60.html",
  "moss60-enhanced.html",
  "moss60-ultimate.html",
  "monkey-invaders.html",
  "alchemest.html",
] as const;

const FONT_PAGES = [
  "geometry-sound.html",
  "moss60.html",
  "moss60-enhanced.html",
  "moss60-ultimate.html",
] as const;

const FONT_FILES = [
  "legacy-toys.css",
  "inter/LICENSE",
  "inter/inter-latin-300-normal.woff2",
  "inter/inter-latin-400-normal.woff2",
  "inter/inter-latin-600-normal.woff2",
  "cinzel/LICENSE",
  "cinzel/cinzel-latin-400-normal.woff2",
  "cinzel/cinzel-latin-700-normal.woff2",
  "orbitron/LICENSE",
  "orbitron/orbitron-latin-400-normal.woff2",
  "orbitron/orbitron-latin-500-normal.woff2",
  "orbitron/orbitron-latin-700-normal.woff2",
  "orbitron/orbitron-latin-900-normal.woff2",
  "share-tech-mono/LICENSE",
  "share-tech-mono/share-tech-mono-latin-400-normal.woff2",
  "jetbrains-mono/LICENSE",
  "jetbrains-mono/jetbrains-mono-latin-400-normal.woff2",
  "jetbrains-mono/jetbrains-mono-latin-500-normal.woff2",
] as const;

describe("legacy static HTML toys", () => {
  it("do not load Google Fonts, inline scripts, or inline event handlers", () => {
    for (const file of LEGACY_PAGES) {
      const html = readFileSync(join(PUBLIC_DIR, file), "utf8");
      expect(html, file).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
      const inline = [...html.matchAll(/<script(\s[^>]*)?>(.*?)<\/script>/gis)];
      for (const match of inline) {
        const attrs = match[1] || "";
        const body = match[2] || "";
        expect(attrs, `${file} has an inline script`).toMatch(/\bsrc\s*=/);
        expect(body.trim(), `${file} script body should be empty`).toBe("");
      }
      expect(html, file).not.toMatch(
        /\son(?:click|input|change|load|error|submit|keydown|keyup|mousedown|mouseup)\s*=/i,
      );
      for (const src of [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi)].map((m) => m[1])) {
        expect(src.startsWith("/"), `${file} script ${src} must be same-origin`).toBe(true);
        expect(src, `${file} script ${src}`).not.toMatch(/^\/\//);
      }
    }
  });

  it("loads the self-hosted font stylesheet on pages that set custom families", () => {
    for (const file of FONT_PAGES) {
      const html = readFileSync(join(PUBLIC_DIR, file), "utf8");
      expect(html).toContain('href="/vendor/fonts/legacy-toys.css"');
    }
  });

  it("keeps an OFL licence beside every vendored font family", () => {
    for (const rel of FONT_FILES) {
      const path = join(PUBLIC_DIR, "vendor/fonts", rel);
      expect(existsSync(path), path).toBe(true);
    }
    for (const family of ["inter", "cinzel", "orbitron", "share-tech-mono", "jetbrains-mono"]) {
      const licence = readFileSync(join(PUBLIC_DIR, "vendor/fonts", family, "LICENSE"), "utf8");
      expect(licence).toContain("SIL OPEN FONT LICENSE");
    }
  });
});
