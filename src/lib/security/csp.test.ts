import { describe, expect, it } from "vitest";
import {
  buildContentSecurityPolicy,
  contentSecurityPolicyForPath,
  createCspNonce,
} from "./csp";

function directive(policy: string, name: string): string[] {
  const entry = policy
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.split(/\s+/)[0] === name);
  return entry ? entry.split(/\s+/).slice(1) : [];
}

const prod = { isDevelopment: false, mapsEnabled: false, frameAncestors: "'self'" } as const;

const LEGACY_HTML_PAGES = [
  "/geometry-sound.html",
  "/moss60.html",
  "/moss60-enhanced.html",
  "/moss60-ultimate.html",
  "/monkey-invaders.html",
  "/alchemest.html",
] as const;

describe("content security policy", () => {
  it("uses a nonce and no unsafe-inline/eval for scripts in production", () => {
    const { nonce, header } = contentSecurityPolicyForPath("/pet", prod);
    expect(nonce).toBeTruthy();
    const scriptSrc = directive(header, "script-src");
    expect(scriptSrc).toContain(`'nonce-${nonce}'`);
    expect(scriptSrc).toContain("'self'");
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(scriptSrc).not.toContain("'unsafe-eval'");
    expect(directive(header, "script-src-attr")).toEqual(["'none'"]);
  });

  it("never allows cdnjs, Google Fonts, or any third-party script host by default", () => {
    for (const path of ["/", "/geometry-sound.html", "/moss60.html"]) {
      const { header } = contentSecurityPolicyForPath(path, prod);
      expect(header).not.toContain("cdnjs");
      expect(header).not.toContain("fonts.googleapis.com");
      expect(header).not.toContain("fonts.gstatic.com");
      for (const source of directive(header, "script-src")) {
        expect(source.startsWith("http")).toBe(false);
      }
    }
  });

  it("applies the same nonce policy to the static legacy HTML pages", () => {
    for (const path of LEGACY_HTML_PAGES) {
      const { nonce, header } = contentSecurityPolicyForPath(path, prod);
      expect(nonce).toBeTruthy();
      expect(directive(header, "script-src")).toEqual(["'self'", `'nonce-${nonce}'`]);
      expect(directive(header, "script-src-attr")).toEqual(["'none'"]);
    }
  });

  it("self-hosts fonts and styles; style-src still allows inline CSS", () => {
    const header = buildContentSecurityPolicy({ ...prod, nonce: "abc" });
    expect(directive(header, "font-src")).toEqual(["'self'", "data:"]);
    expect(directive(header, "style-src")).toEqual(["'self'", "'unsafe-inline'"]);
  });

  it("mints a fresh, unguessable nonce per request", () => {
    const nonces = new Set(Array.from({ length: 200 }, () => createCspNonce()));
    expect(nonces.size).toBe(200);
    for (const nonce of nonces) {
      expect(Buffer.from(nonce, "base64")).toHaveLength(16);
    }
  });

  it("keeps the other hardening directives", () => {
    const header = buildContentSecurityPolicy({ ...prod, nonce: "abc" });
    expect(directive(header, "object-src")).toEqual(["'none'"]);
    expect(directive(header, "base-uri")).toEqual(["'self'"]);
    expect(directive(header, "form-action")).toEqual(["'self'"]);
    expect(directive(header, "frame-ancestors")).toEqual(["'self'"]);
    expect(directive(header, "connect-src")).toEqual(["'self'"]);
  });

  it("limits WebAssembly to the isolated experimental workspace", () => {
    const maps = { ...prod, mapsEnabled: true, mapsForgeOrigin: "https://forge.example" };
    const workspace = contentSecurityPolicyForPath("/pet/symbiosis", maps, { isolated: true, experimental: true }).header;
    const school = contentSecurityPolicyForPath("/schools/field/play/symbiosis", maps, { isolated: true, experimental: false }).header;
    expect(directive(workspace, "script-src")).toContain("'wasm-unsafe-eval'");
    expect(directive(workspace, "script-src")).not.toContain("'unsafe-eval'");
    expect(directive(workspace, "connect-src")).toEqual(["'self'"]);
    expect(directive(workspace, "frame-ancestors")).toEqual(["'none'"]);
    expect(school).not.toContain("wasm-unsafe-eval");
    expect(school).not.toContain("forge.example");
  });

  it("only relaxes for development and opt-in maps", () => {
    const dev = buildContentSecurityPolicy({ nonce: "abc", isDevelopment: true });
    expect(directive(dev, "script-src")).toContain("'unsafe-eval'");
    expect(directive(dev, "connect-src")).toEqual(["'self'", "ws:", "wss:"]);

    const maps = buildContentSecurityPolicy({
      nonce: "abc",
      mapsEnabled: true,
      mapsForgeOrigin: "https://forge.example",
    });
    expect(directive(maps, "script-src")).toEqual(
      expect.arrayContaining(["https://maps.googleapis.com", "https://forge.example"]),
    );
    // Maps may use Google hosts for tiles and scripts, but not for fonts.
    expect(directive(maps, "font-src")).not.toContain("https://fonts.gstatic.com");
    expect(directive(maps, "style-src")).not.toContain("https://fonts.googleapis.com");
  });
});
