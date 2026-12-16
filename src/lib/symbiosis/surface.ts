export const SYMBIOSIS_PATH = "/pet/symbiosis";
export const SYMBIOSIS_LAB = "/schools/field/play/symbiosis";

export function operationalPreview(env = process.env) {
  if (env.VERCEL_ENV === "preview") return /^bss-l8cw-/.test(env.VERCEL_URL ?? "");
  // Local production-mode testing uses Next start to exercise the real CSP.
  return !env.VERCEL_ENV && env.SYMBIOSIS_LOCAL_TEST === "1";
}
