/**
 * The one place the studio's name is spelled.
 *
 * The plain-text name is "Blue Snake Studios". It matches the domain
 * (bluesnakestudios.com), reads correctly in a screen reader (a "$" is read
 * aloud as "dollar") and is what a search engine indexes. Every footer, page
 * title, OpenGraph tag, privacy notice and school document should use it.
 *
 * The stylised "$" spelling (the B$S mark) is a logo / visual treatment
 * only. If it is drawn, give the element `aria-label={STUDIO_NAME}` (or
 * `alt`) so assistive technology and search still see the plain name. Never
 * use it in running text, metadata or legal copy.
 *
 * To change the studio's spelling everywhere, change `STUDIO_NAME` here and
 * run `npm run check:school-claims`; the brand guard in
 * `scripts/audit-metapet-school-claims.mjs` names the places that still need
 * the same edit (static HTML, docs and Markdown cannot import this file).
 *
 * This module has no imports on purpose, so the schools and Field Mode
 * profiles can use it without pulling in consumer-side studio copy.
 */

export const STUDIO_NAME = "Blue Snake Studios";

/** Visual mark only. Pair with `aria-label={STUDIO_NAME}` wherever it is drawn. */
export const STUDIO_MARK = "B$S";

/** "Created by Blue Snake Studios", used as the school attribution line. */
export const STUDIO_CREATOR_LINE = `Created by ${STUDIO_NAME}`;
