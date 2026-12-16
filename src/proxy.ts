import { operationalPreview, SYMBIOSIS_LAB, SYMBIOSIS_PATH } from "@/lib/symbiosis/surface";
import { METAPET_ORIGIN, isTeacherWorkspace } from "@/lib/productSurfaces";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import {
  FIELD_MODE_COOKIE,
  FIELD_MODE_COOKIE_VALUE,
  FIELD_MODE_EXIT_PATH,
  FIELD_MODE_HOME_PATH,
  FIELD_MODE_UI_COOKIE,
  fieldModeCookieOptions,
  fieldModeUiCookieOptions,
  getPolicyFallbackPathname,
  isFieldModePathname,
  isPathnameAllowedByPolicy,
  type ChildSafePolicyId,
} from "@/lib/childSafeBaseline";
import {
  APP_PROFILE,
  ENFORCE_CHILD_SAFE_BOUNDARY,
} from "@/lib/env/features";
import { isMirrorWorldPreview } from "@/lib/env/mirrorWorld";
import { MIRROR_WORLD } from "@/lib/metapetFeatures";
import { fieldPrintAliasTarget } from "@/lib/schools/printAliases";
import {
  CSP_NONCE_HEADER,
  contentSecurityPolicyForPath,
} from "@/lib/security/csp";

const DEFAULT_CANONICAL_ORIGIN = "https://www.bluesnakestudios.com";
const CORE_HOST_ALIASES = new Set([
  "bluesnakestudios.com",
  "www.bluesnakestudios.com",
]);
const METAPET_SCHOOL_HOST_ALIASES = new Set([
  "metapet.school",
  "www.metapet.school",
]);
/**
 * Crawler discovery files for the classroom domain. `robots.ts` and
 * `sitemap.ts` already emit a classroom-specific response for this host, but
 * the Field policy does not list them, so they were redirected to Field Mode
 * and crawlers received an HTML page instead of a robots file. They carry no
 * child data and are served on this host only; an active Field session on the
 * shared Blue Snake Studios host still follows the Field policy unchanged.
 */
const METAPET_SCHOOL_DISCOVERY_PATHS = new Set(["/robots.txt", "/sitemap.xml"]);

function normalizeHost(value: string | null | undefined): string {
  if (!value) return "";
  // `x-forwarded-host` may carry a proxy chain; the first entry is the client
  // facing host. Port numbers are not part of the identity comparison.
  const first = value.split(",")[0] ?? "";
  return first.trim().toLowerCase().split(":")[0] ?? "";
}

/**
 * The whole domain product split keys off this value, so it must survive
 * proxying. `nextUrl.hostname` reports the internal origin rather than the
 * public domain whenever the app is served behind a proxy, which would hand
 * the full consumer product to metapet.school visitors. Forwarded headers are
 * consulted first and the parsed URL is kept as the local fallback.
 */
function getRequestHost(request: NextRequest): string {
  return (
    normalizeHost(request.headers.get("x-forwarded-host")) ||
    normalizeHost(request.headers.get("host")) ||
    normalizeHost(request.nextUrl.hostname)
  );
}

function isMetaPetSchoolHost(request: NextRequest): boolean {
  return METAPET_SCHOOL_HOST_ALIASES.has(getRequestHost(request));
}

/**
 * Same-host redirect target. `nextUrl` carries the internal origin behind a
 * proxy, so cloning it alone can send a visitor to an internal hostname. The
 * public host and scheme are reapplied from the forwarded headers.
 */
function sameHostUrl(request: NextRequest, pathname: string): URL {
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = pathname;
  redirectUrl.search = "";

  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto === "http" || forwardedProto === "https") {
    redirectUrl.protocol = `${forwardedProto}:`;
  }

  // Domain matching intentionally strips ports; redirect authority must not.
  // Next may expose localhost internally for a request made to 127.0.0.1.
  const publicAuthority = (
    request.headers.get("x-forwarded-host") || request.headers.get("host") || ""
  ).split(",")[0].trim();
  if (publicAuthority) {
    const publicOrigin = new URL(`${redirectUrl.protocol}//${publicAuthority}`);
    redirectUrl.hostname = publicOrigin.hostname;
    redirectUrl.port = publicOrigin.port;
  }

  return redirectUrl;
}

function getCanonicalOrigin(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  try {
    const parsed = new URL(configured || DEFAULT_CANONICAL_ORIGIN);
    return new URL(parsed.origin);
  } catch {
    return new URL(DEFAULT_CANONICAL_ORIGIN);
  }
}

function shouldRedirectToCanonicalOrigin(request: NextRequest): boolean {
  if (APP_PROFILE !== "core") return false;

  const requestHost = getRequestHost(request);
  const canonicalHost = getCanonicalOrigin().hostname.toLowerCase();
  if (!requestHost || requestHost === canonicalHost) return false;

  return (
    CORE_HOST_ALIASES.has(requestHost) ||
    (process.env.VERCEL_ENV === "production" &&
      requestHost.endsWith(".vercel.app"))
  );
}

function redirectToCanonicalOrigin(request: NextRequest): NextResponse {
  const redirectUrl = new URL(
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
    getCanonicalOrigin(),
  );
  return NextResponse.redirect(redirectUrl, 308);
}

function redirectSchoolRootToFieldMode(request: NextRequest): NextResponse {
  return NextResponse.redirect(sameHostUrl(request, FIELD_MODE_HOME_PATH), 308);
}

function fieldCookieIsActive(request: NextRequest): boolean {
  // MetaPet.school is a dedicated classroom surface. Its hostname is itself
  // sufficient authority to enforce the Field boundary; cookies remain useful
  // for the shared Blue Snake Studios host where Field Mode is opt-in.
  if (isMetaPetSchoolHost(request)) {
    return true;
  }

  if (
    request.cookies.get(FIELD_MODE_COOKIE)?.value === FIELD_MODE_COOKIE_VALUE
  ) {
    return true;
  }

  // Keep the policy resilient in edge runtimes/test adapters that expose the
  // raw Cookie header before populating NextRequest.cookies.
  return (request.headers.get("cookie") ?? "")
    .split(/;\s*/)
    .some(
      (cookie) =>
        cookie === `${FIELD_MODE_COOKIE}=${FIELD_MODE_COOKIE_VALUE}`,
    );
}

function fieldUiCookieIsActive(request: NextRequest): boolean {
  if (
    request.cookies.get(FIELD_MODE_UI_COOKIE)?.value === FIELD_MODE_COOKIE_VALUE
  ) {
    return true;
  }

  return (request.headers.get("cookie") ?? "")
    .split(/;\s*/)
    .some(
      (cookie) =>
        cookie === `${FIELD_MODE_UI_COOKIE}=${FIELD_MODE_COOKIE_VALUE}`,
    );
}

function isPrefetchRequest(request: NextRequest): boolean {
  return (
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose")?.toLowerCase() === "prefetch" ||
    request.headers.get("sec-purpose")?.toLowerCase().includes("prefetch") ===
      true
  );
}

function activePolicyId(request: NextRequest): ChildSafePolicyId | null {
  const { pathname } = request.nextUrl;

  if (isMetaPetSchoolHost(request)) {
    return "field";
  }

  if (fieldCookieIsActive(request) || isFieldModePathname(pathname)) {
    return "field";
  }
  if (ENFORCE_CHILD_SAFE_BOUNDARY) {
    return APP_PROFILE === "schools" ? "schools" : "core";
  }
  return null;
}

function activateFieldCookie(
  response: NextResponse,
  request: NextRequest,
): NextResponse {
  const { pathname } = request.nextUrl;
  const entersFieldMode =
    isFieldModePathname(pathname) && pathname !== FIELD_MODE_EXIT_PATH;

  // Next.js may prefetch the Field entry route while rendering an adult page.
  // A speculative fetch is not user intent and must not lock the browser into
  // Field Mode before the entry link is actually opened.
  if (
    entersFieldMode &&
    !isMetaPetSchoolHost(request) &&
    !fieldCookieIsActive(request) &&
    isPrefetchRequest(request)
  ) {
    return response;
  }

  if (!entersFieldMode && !fieldCookieIsActive(request)) {
    return response;
  }

  if (
    entersFieldMode &&
    !isMetaPetSchoolHost(request) &&
    !fieldCookieIsActive(request)
  ) {
    response.cookies.set(
      FIELD_MODE_COOKIE,
      FIELD_MODE_COOKIE_VALUE,
      fieldModeCookieOptions(request.nextUrl.protocol === "https:"),
    );
  }

  if (!fieldUiCookieIsActive(request)) {
    response.cookies.set(
      FIELD_MODE_UI_COOKIE,
      FIELD_MODE_COOKIE_VALUE,
      fieldModeUiCookieOptions(request.nextUrl.protocol === "https:"),
    );
  }
  return response;
}

function routeRequest(
  request: NextRequest,
  next: () => NextResponse,
): NextResponse {
  if (shouldRedirectToCanonicalOrigin(request)) {
    return redirectToCanonicalOrigin(request);
  }

  const { pathname } = request.nextUrl;

  const printAlias = fieldPrintAliasTarget(pathname);
  if (printAlias) {
    const redirectUrl = sameHostUrl(request, printAlias);
    redirectUrl.search = request.nextUrl.search;
    return NextResponse.redirect(redirectUrl, 308);
  }

  if (isMetaPetSchoolHost(request) && isTeacherWorkspace(pathname)) {
    return NextResponse.redirect(new URL(`${pathname}${request.nextUrl.search}`, METAPET_ORIGIN), 307);
  }

  if (isMetaPetSchoolHost(request) && pathname === "/") {
    return redirectSchoolRootToFieldMode(request);
  }

  if (
    isMetaPetSchoolHost(request) &&
    METAPET_SCHOOL_DISCOVERY_PATHS.has(pathname)
  ) {
    return next();
  }

  const policyId = activePolicyId(request);

  if (pathname === SYMBIOSIS_PATH && (policyId === "schools" || policyId === "field")) {
    return NextResponse.redirect(sameHostUrl(request, SYMBIOSIS_LAB));
  }

  if (pathname === MIRROR_WORLD && (!policyId || policyId === "core") && !isMirrorWorldPreview()) {
    return new NextResponse(null, { status: 404 });
  }

  if (!policyId) return next();

  if (policyId === "schools" && pathname === "/") {
    return NextResponse.redirect(sameHostUrl(request, "/schools"));
  }

  if (isPathnameAllowedByPolicy(pathname, policyId)) {
    return activateFieldCookie(next(), request);
  }

  // Fetch callers must receive a real denial, not a redirect that resolves to
  // a 200 HTML page. The opaque response also avoids disclosing API inventory.
  if (pathname === "/api" || pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return NextResponse.redirect(
    sameHostUrl(request, getPolicyFallbackPathname(policyId)),
  );
}

/**
 * Every response gets a Content-Security-Policy. For app routes the proxy
 * mints a fresh nonce and passes it to rendering through the request headers;
 * Next.js reads the nonce from the request's CSP header and stamps it on its
 * own inline scripts (see src/lib/security/csp.ts and the root layout, which
 * opts every page into dynamic rendering so the nonce is per request).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isWorkspace = pathname === SYMBIOSIS_PATH;
  const policyId = isWorkspace ? activePolicyId(request) : null;
  const isSymbiosis = isWorkspace || pathname === SYMBIOSIS_LAB;
  const experimental = isWorkspace && policyId === null && operationalPreview();
  const csp = contentSecurityPolicyForPath(pathname, undefined, { experimental, isolated: isSymbiosis });
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete("x-bss-symbiosis-preview");
  if (experimental) requestHeaders.set("x-bss-symbiosis-preview", "1");
  if (csp.nonce) {
    requestHeaders.set(CSP_NONCE_HEADER, csp.nonce);
    requestHeaders.set("Content-Security-Policy", csp.header);
  }

  const response = routeRequest(request, () =>
    NextResponse.next({ request: { headers: requestHeaders } }),
  );
  response.headers.set("Content-Security-Policy", csp.header);
  if (isSymbiosis) {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("Permissions-Policy", experimental
      ? "camera=(self), microphone=(), geolocation=()"
      : "camera=(), microphone=(), geolocation=()");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
