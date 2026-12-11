import { IS_SCHOOLS_PROFILE } from "./features";

export function isMirrorWorldPreview(): boolean {
  return !IS_SCHOOLS_PROFILE && (
    process.env.NODE_ENV === "development" ||
    (process.env.VERCEL_ENV === "preview" && process.env.METAPET_MIRROR_REVIEW === "1")
  );
}
