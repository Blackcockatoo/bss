import { IS_SCHOOLS_PROFILE } from "@/lib/env/features";

/**
 * Footer / meta legal notice.
 *
 * NEEDS TOM'S REVIEW (wording about licensing is legal-sounding):
 * - The repository is open source under the MIT License (see /LICENSE), so the
 *   notice says exactly that and nothing more.
 * - MetaPet School is free for every school, permanently (see
 *   `@/lib/schools/contribution` and the /pricing page), so no notice may
 *   describe a limited, pilot or paid school licence.
 * - The old line reserving "all branding and creative IP" was removed rather
 *   than reworded: the README says repository assets are covered by the MIT
 *   License unless a file says otherwise, so the two disagreed. If Tom wants a
 *   brand-reservation sentence back, add it here and make the README and
 *   LICENSE say the same thing.
 */
export const OPEN_SOURCE_NOTICE =
  "MetaPet's source code is open source under the MIT License.";

export const SCHOOL_FREE_NOTICE =
  "MetaPet School is free for every school, permanently, with no licence fee or per-student price.";

export const LEGAL_NOTICE_TEXT = IS_SCHOOLS_PROFILE
  ? `${SCHOOL_FREE_NOTICE} It runs offline-first with alias-based classroom records, and stays intentionally separate from adult-only or experimental product surfaces. ${OPEN_SOURCE_NOTICE}`
  : `${OPEN_SOURCE_NOTICE} ${SCHOOL_FREE_NOTICE} Default student deployments operate in offline-first, zero-account mode with no default cloud data transmission, while any adult-only tooling sits outside the child-safe baseline.`;

export const getLegalNoticeYear = () => new Date().getFullYear();
