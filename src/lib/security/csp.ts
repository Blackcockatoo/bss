/**
 * Content Security Policy for every response that passes through the proxy.
 *
 * Every route gets a strict, per-request nonce policy: scripts run only if
 * they come from this origin or carry the nonce that Next.js stamps on its
 * own inline bootstrap scripts. There is no 'unsafe-inline' for scripts, so
 * an injected <script> or inline handler is refused by the browser.
 *
 * The standalone legacy HTML toys in /public (Geometry Sound, MOSS60,
 * Monkey Invaders, Alchemest) load only same-origin scripts and have no
 * inline handlers, so they share this policy. They do not need the nonce
 * themselves; 'self' is enough for their <script src> tags.
 *
 * Styles keep 'unsafe-inline': React `style={}` props, framer-motion and
 * Next's injected styles write inline style attributes, which a nonce cannot
 * cover. Style injection cannot run script, so the XSS protection comes from
 * script-src.
 *
 * Fonts are served from this origin (`public/vendor/fonts`). The policy does
 * not allow fonts.googleapis.com or fonts.gstatic.com.
 */

export const CSP_NONCE_HEADER = "x-nonce";

const DEFAULT_MAPS_FORGE_URL = "https://forge.butterfly-effect.dev";

function toEnabled(value: string | undefined): boolean {
  if (typeof value !== "string") return false;
  const normalized = value.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes";
}

function toOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export type CspOptions = {
  /** Per-request nonce. */
  nonce?: string | null;
  isDevelopment?: boolean;
  mapsEnabled?: boolean;
  mapsForgeOrigin?: string | null;
  frameAncestors?: string;
  allowWasm?: boolean;
};

export function cspOptionsFromEnv(): Required<Omit<CspOptions, "nonce" | "allowWasm">> {
  return {
    isDevelopment: process.env.NODE_ENV !== "production",
    mapsEnabled: toEnabled(process.env.NEXT_PUBLIC_ENABLE_MAPS),
    mapsForgeOrigin: toOrigin(
      process.env.NEXT_PUBLIC_FRONTEND_FORGE_API_URL || DEFAULT_MAPS_FORGE_URL,
    ),
    frameAncestors: process.env.ALLOWED_FRAME_ANCESTORS?.trim() || "'self'",
  };
}

export function buildContentSecurityPolicy(options: CspOptions = {}): string {
  const {
    nonce = null,
    isDevelopment = false,
    mapsEnabled = false,
    mapsForgeOrigin = null,
    frameAncestors = "'self'",
    allowWasm = false,
  } = options;

  const scriptSrc = new Set<string>(["'self'"]);
  if (nonce) {
    scriptSrc.add(`'nonce-${nonce}'`);
  }
  // React's dev build uses eval for error overlays and stack reconstruction.
  if (allowWasm) scriptSrc.add("'wasm-unsafe-eval'");
  if (isDevelopment) scriptSrc.add("'unsafe-eval'");

  const styleSrc = new Set(["'self'", "'unsafe-inline'"]);
  const imgSrc = new Set(["'self'", "data:", "blob:"]);
  // The app only talks to its own origin (API routes, Vercel Analytics at
  // /_vercel/insights, the Field Mode offline pack). `next dev` needs a
  // socket for hot reload, possibly on a LAN address.
  const connectSrc = new Set(["'self'"]);
  if (isDevelopment) {
    connectSrc.add("ws:");
    connectSrc.add("wss:");
  }
  const fontSrc = new Set(["'self'", "data:"]);

  if (mapsEnabled) {
    if (mapsForgeOrigin) {
      scriptSrc.add(mapsForgeOrigin);
      connectSrc.add(mapsForgeOrigin);
    }
    for (const origin of ["https://maps.googleapis.com", "https://maps.gstatic.com"]) {
      scriptSrc.add(origin);
      imgSrc.add(origin);
      connectSrc.add(origin);
    }
  }

  return [
    "default-src 'self'",
    `script-src ${Array.from(scriptSrc).join(" ")}`,
    // Inline event-handler attributes (onclick=) are never allowed, even if a
    // nonce leaks.
    "script-src-attr 'none'",
    `style-src ${Array.from(styleSrc).join(" ")}`,
    `img-src ${Array.from(imgSrc).join(" ")}`,
    "media-src 'self' blob:",
    `connect-src ${Array.from(connectSrc).join(" ")}`,
    `font-src ${Array.from(fontSrc).join(" ")}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${frameAncestors}`,
  ].join("; ");
}

/** 128-bit random nonce, base64 encoded. Works in Node and Edge runtimes. */
export function createCspNonce(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/**
 * The policy for one request. Returns the nonce and the header value to send.
 */
export function contentSecurityPolicyForPath(
  pathname: string,
  options: Omit<CspOptions, "nonce"> = cspOptionsFromEnv(),
  route = { isolated: false, experimental: false },
): { nonce: string | null; header: string } {
  void pathname;
  const nonce = createCspNonce();
  const policy = route.isolated ? { ...options, mapsEnabled: false, frameAncestors: "'none'" } : options;
  return { nonce, header: buildContentSecurityPolicy({ ...policy, allowWasm: route.experimental, nonce }) };
}
