import { describe, expect, it } from "vitest";

import {
  CHILD_SAFE_ROUTE_POLICIES,
  FIELD_MODE_HOME_PATH,
  FIELD_MODE_NAV_ITEMS,
  getPolicyFallbackPathname,
  isPathnameAllowedByPolicy,
} from "@/lib/childSafeBaseline";
import { FIELD_MODE_INSTALL_ICON_PATHS } from "@/lib/fieldMode/pwa";

describe("declarative Field Mode route policy", () => {
  it("uses the Field entry as its safe fallback", () => {
    expect(CHILD_SAFE_ROUTE_POLICIES.field.id).toBe("field");
    expect(getPolicyFallbackPathname("field")).toBe(FIELD_MODE_HOME_PATH);
  });

  it("lets a school-only build open the Field Mode home without a bounce", () => {
    expect(isPathnameAllowedByPolicy("/schools/field", "schools")).toBe(true);
    expect(isPathnameAllowedByPolicy("/schools/field/lessons", "schools")).toBe(true);
    // The widening is scoped: consumer routes stay blocked in the school policy.
    expect(isPathnameAllowedByPolicy("/shop", "schools")).toBe(false);
    expect(isPathnameAllowedByPolicy("/expressions", "schools")).toBe(false);
  });

  it("keeps the older /teachers and /teach hub out of both school policies", () => {
    for (const pathname of [
      "/teachers",
      "/teach",
      "/teachers/passport",
      "/teachers/pilot",
      "/teachers/review",
      "/teachers/lessons/meet-the-system",
      "/teach/lessons/meet-the-system",
      "/teach/pilot",
    ]) {
      expect(isPathnameAllowedByPolicy(pathname, "schools"), pathname).toBe(false);
      expect(isPathnameAllowedByPolicy(pathname, "field"), pathname).toBe(false);
    }
    // The classroom surfaces that replace it stay open.
    expect(isPathnameAllowedByPolicy("/schools/field/lessons", "schools")).toBe(true);
    expect(isPathnameAllowedByPolicy("/schools/field/classroom", "schools")).toBe(true);
    expect(isPathnameAllowedByPolicy("/school-game", "schools")).toBe(true);
  });

  it("isolates the Forge prototype from both school policies", () => {
    expect(isPathnameAllowedByPolicy("/project-forge", "core")).toBe(true);
    expect(isPathnameAllowedByPolicy("/project-forge", "schools")).toBe(false);
    expect(isPathnameAllowedByPolicy("/project-forge", "field")).toBe(false);
  });

  it("allows every visible Field navigation destination", () => {
    for (const item of FIELD_MODE_NAV_ITEMS) {
      expect(isPathnameAllowedByPolicy(item.href, "field"), item.href).toBe(true);
    }
  });

  it("allows approved classroom, evidence and safety routes", () => {
    for (const pathname of [
      "/schools",
      "/schools/field",
      "/schools/field/lessons/meet-the-system",
      "/schools/field/classroom",
      "/schools/field/passport",
      "/schools/field/review",
      "/schools/field/offline",
      "/schools/field/guide",
      "/schools/field/safety",
      "/schools/field/pack.json",
      "/schools/field/print/design-a-better-feature",
      "/sw.js",
      "/school-game",
      "/schools/docs/teacher-guide",
      "/docs/schools-au/02-lesson-cards.md",
      "/schools/parents",
      "/schools/safeguarding",
      "/legal/privacy",
      "/robots.txt",
      "/sitemap.xml",
      "/favicon.ico",
      "/schools/data",
      "/schools/contribute",
      "/schools/field/print/all",
      "/schools/field/verified",
      "/schools/field/print/relief",
      "/schools/field/tools",
      "/schools/field/comments",
      "/schools/field/lessons/meet-the-system/comments",
      "/schools/field/staff-pd",
      "/schools/field/rollout",
      "/schools/field/feedback",
      "/schools/field/print/staff-pd",
      "/schools/field/print/rollout",
    ]) {
      expect(isPathnameAllowedByPolicy(pathname, "field"), pathname).toBe(true);
    }
  });

  it("allows every dedicated MetaPet.school install icon", () => {
    for (const pathname of FIELD_MODE_INSTALL_ICON_PATHS) {
      expect(isPathnameAllowedByPolicy(pathname, "field"), pathname).toBe(true);
      expect(isPathnameAllowedByPolicy(pathname, "schools"), pathname).toBe(
        true,
      );
    }
  });

  it("blocks consumer and unrestricted teacher route categories", () => {
    for (const pathname of [
      "/shop",
      "/wallet",
      "/marketplace",
      "/breeding",
      "/identity",
      "/qr-messaging",
      "/rituals",
      "/alchemist",
      "/digital-dna",
      "/app/laboratory",
      "/social",
      "/share",
      "/teachers",
      "/teachers/passport",
      "/manifest.webmanifest",
    ]) {
      expect(isPathnameAllowedByPolicy(pathname, "field"), pathname).toBe(false);
    }
  });

  it("does not turn the Field namespace into an unrestricted prefix", () => {
    expect(isPathnameAllowedByPolicy("/schools/field/shop", "field")).toBe(false);
    expect(isPathnameAllowedByPolicy("/schools/field/social", "field")).toBe(false);
  });

  it("allows teacher data and contribution pages on the school host, but not in classroom nav", () => {
    // On metapet.school the field policy is always active, so teachers cannot
    // open these pages unless they are allowed here. They remain off the
    // classroom navigation, and lesson screens do not link to contribution.
    for (const pathname of ["/schools/contribute", "/schools/data"]) {
      expect(isPathnameAllowedByPolicy(pathname, "field"), pathname).toBe(true);
      expect(isPathnameAllowedByPolicy(pathname, "schools"), pathname).toBe(
        true,
      );
    }
    const navHrefs = FIELD_MODE_NAV_ITEMS.map((item) => item.href);
    expect(navHrefs).not.toContain("/schools/contribute");
    expect(navHrefs).not.toContain("/schools/data");
  });

  it("approves the privacy and terms pages linked from the shared footer", () => {
    for (const policyId of ["core", "schools", "field"] as const) {
      for (const pathname of ["/legal/privacy", "/legal/terms"]) {
        expect(isPathnameAllowedByPolicy(pathname, policyId), `${policyId} ${pathname}`).toBe(true);
      }
    }
  });

  it("serves the family privacy notice on the consumer site only", () => {
    expect(isPathnameAllowedByPolicy("/legal/family-privacy", "core")).toBe(true);
    expect(isPathnameAllowedByPolicy("/legal/family-privacy", "schools")).toBe(false);
    expect(isPathnameAllowedByPolicy("/legal/family-privacy", "field")).toBe(false);
  });

  it("keeps consumer pricing out of both school policies", () => {
    expect(isPathnameAllowedByPolicy("/pricing", "field")).toBe(false);
    expect(isPathnameAllowedByPolicy("/pricing", "schools")).toBe(false);
  });
});
