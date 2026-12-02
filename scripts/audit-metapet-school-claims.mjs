import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

/**
 * Lightweight MetaPet School claims audit.
 *
 * Fails if the current lesson titles, A$0 / contribution copy, or legal
 * routes go missing from their source-of-truth files, or if forbidden
 * overclaims reappear in school-facing sources.
 *
 * It also guards three cross-site agreements so they cannot drift again:
 *   1. BRAND: the studio is spelled "Blue Snake Studios" in plain text. The
 *      stylised "$" spelling is a logo only (see src/lib/brand.ts).
 *   2. FREE vs LICENCE: MetaPet School is free for every school, permanently,
 *      and the repository is MIT licensed. No footer, notice or doc may talk
 *      about a limited / educational-use / pilot licence for schools.
 *   3. PRIVACY: the pages that name where product analytics runs must say the
 *      same thing the code does (src/lib/analyticsBoundary.ts).
 */

const ROOT = process.cwd();

const LESSON_TITLES = [
  "Meet the System",
  "Read the Signals",
  "One Identity, Many Representations",
  "Choices and Algorithms",
  "Privacy and Responsible Design",
  "Design a Better Feature",
  "Test, Reflect and Improve",
];

const LESSON_IDS = [
  "meet-the-system",
  "read-the-signals",
  "one-identity-many-representations",
  "choices-and-algorithms",
  "privacy-and-responsible-design",
  "design-a-better-feature",
  "test-reflect-and-improve",
];

const REQUIRED = [
  {
    path: "src/lib/schools/canonicalSequence.data.json",
    mustContain: [...LESSON_IDS, ...LESSON_TITLES],
  },
  {
    path: "src/lib/schools/contribution.ts",
    mustContain: [
      "A$0",
      "A$250",
      "A$750",
      "A$1,500",
      "No school is too poor to use it.",
      "No school is too wealthy to help sustain it.",
      "permanently",
      "voluntary",
    ],
  },
  {
    path: "src/app/pricing/page.tsx",
    mustContain: [
      "The complete classroom experience is free for every school",
      "permanently",
      "Contribution is voluntary",
    ],
  },
  {
    path: "next.config.js",
    mustContain: [
      'source: "/privacy"',
      'destination: "/legal/privacy"',
      'source: "/terms"',
      'destination: "/legal/terms"',
    ],
  },
  {
    path: "src/lib/childSafeBaseline.ts",
    mustContain: [
      '"/legal"',
      '"/legal/privacy"',
      '"/legal/terms"',
      '"/legal/safety"',
      '"/legal/boundaries"',
    ],
  },
];

REQUIRED.push(
  {
    path: "src/lib/brand.ts",
    mustContain: ['export const STUDIO_NAME = "Blue Snake Studios";'],
  },
  {
    // The footer / meta notice must state the two true things: the code is
    // MIT, and schools get MetaPet School free, permanently.
    path: "src/lib/legalNotice.ts",
    mustContain: [
      "open source under the MIT License",
      "free for every school, permanently",
    ],
  },
  {
    path: "src/app/pricing/page.tsx",
    mustContain: [
      "no licence fee",
      "Product analytics loads only on this page",
    ],
  },
  {
    path: "src/lib/analyticsBoundary.ts",
    mustContain: [
      'export const ANALYTICS_ALLOWED_PREFIXES = ["/pricing", "/studio"] as const;',
    ],
  },
  {
    path: "LICENSE",
    mustContain: ["MIT License"],
  },
  {
    path: "README.md",
    mustContain: ["licensed under the MIT License"],
  },
);

const REQUIRED_FILES = [
  "src/app/legal/page.tsx",
  "src/app/legal/privacy/page.tsx",
  "src/app/legal/terms/page.tsx",
  "src/app/legal/safety/page.tsx",
  "src/app/legal/boundaries/page.tsx",
];

const SCAN_TARGETS = ["src", "docs/schools-au", "public/docs/schools-au"];
const EXTENSIONS = new Set([".ts", ".tsx", ".md", ".mjs", ".js", ".json"]);

const forbiddenPhrases = [
  /\bno data collection\b/i,
  /\bnothing is stored(?! yet)\b/i,
  /\bno (school )?admin (login|account|portal|dashboard|setup)\b/i,
  /\bcompletely anonymous\b/i,
  /\bgovernment approved\b/i,
  /\bcertified compliant\b/i,
  /\bguaranteed outcomes?\b/i,
  /\bAI friend\b/i,
  /\breplacement teacher\b/i,
  /\bengagement hack\b/i,
  /\brefundable deposit\b/i,
  /\bfounding licen[cs]e\b/i,
  /A\$\s*(?:4\.99|990|1,?490|1,?990)\b/i,
];

/**
 * Brand and licence guard. Scanned separately from the school claims because
 * it covers the whole product (consumer pages, metadata, READMEs, docs and
 * static pages), not just school sources.
 */
const BRAND_SCAN_TARGETS = [
  "src",
  "docs",
  "public/docs",
  "public/monkey-invaders.html",
  "public/games",
  "README.md",
  "next.config.js",
];
// Historical evidence logs record what a past audit saw; they are not product copy.
const BRAND_SCAN_SKIP = [/^docs\/release-evidence\//];
const BRAND_EXTENSIONS = new Set([
  ".ts", ".tsx", ".md", ".mjs", ".js", ".json", ".html",
]);

const brandForbidden = [
  {
    pattern: /Blue\s*\\?\$nake/i,
    why: 'use the plain name "Blue Snake Studios" (the "$" spelling is a logo only)',
  },
  {
    pattern: /Blue Snake Studio(?!s)/,
    why: 'the studio is "Blue Snake Studios" (plural)',
  },
  {
    pattern: /\bBlue Snake Studioz\b|\bBluesnake Studios?\b|\bBlueSnake Studios?\b/i,
    why: 'use "Blue Snake Studios" with a space',
  },
  {
    pattern: /limited[ -]educational[ -]use|educational[ -]use licen[cs]e|school receives a (limited )?licen[cs]e/i,
    why: "MetaPet School is free for every school, permanently; there is no limited school licence",
  },
  {
    pattern: /\beducational pilot\b/i,
    why: 'do not describe MetaPet School as a "pilot": it is free permanently, not a trial',
  },
  {
    pattern: /\bMetaPet Schools\b(?! (?:Smoke|smoke))|\bMetaPet for Schools\b|\bMeta-Pet School\b/,
    why: 'the product name is "MetaPet School" (singular, no hyphen)',
  },
  {
    pattern: /\b(?:free trial|trial period|pilot (?:period|programme|program) pricing)\b/i,
    why: "MetaPet School is free for every school, permanently; it is not a trial",
  },
  {
    pattern: /trackers out/i,
    why: "consumer pages /pricing and /studio do run product analytics; do not claim trackers are out",
  },
];

// "B$S" is a visual mark. It may be drawn, but never used in running text.
// Allowed only where it is the mark itself or in-world arcade flavour text.
const MARK_ALLOWED = new Set([
  "src/lib/brand.ts",
  "public/monkey-invaders.html",
  "public/games/monkey-invaders.js",
]);

const contextTerms = /\b(therapy|diagnosis|surveillance|addictive)\b/i;
const negativeContext =
  /\b(no|not|never|without|does not|must not|refuses?|excluded?|outside|prohibit(?:s|ed|ing)?|avoid(?:s|ed|ing)?|is not|are not|boundary)\b/i;

function files(path) {
  const absolute = join(ROOT, path);
  if (!existsSync(absolute)) return [];
  if (!statSync(absolute).isDirectory()) return [absolute];
  return readdirSync(absolute).flatMap((entry) => {
    const child = join(absolute, entry);
    return statSync(child).isDirectory()
      ? files(relative(ROOT, child))
      : [child];
  });
}

const findings = [];

for (const filePath of REQUIRED_FILES) {
  if (!existsSync(join(ROOT, filePath))) {
    findings.push(`missing required legal route file: ${filePath}`);
  }
}

for (const check of REQUIRED) {
  const absolute = join(ROOT, check.path);
  if (!existsSync(absolute)) {
    findings.push(`missing required source: ${check.path}`);
    continue;
  }
  const text = readFileSync(absolute, "utf8");
  for (const needle of check.mustContain) {
    if (!text.includes(needle)) {
      findings.push(`${check.path}: missing required claim or route "${needle}"`);
    }
  }
}

for (const file of SCAN_TARGETS.flatMap(files)) {
  if (!EXTENSIONS.has(extname(file))) continue;
  const relativePath = relative(ROOT, file);
  if (/\.(?:test|spec)\.[cm]?[jt]sx?$/.test(relativePath)) continue;
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, index) => {
    for (const pattern of forbiddenPhrases) {
      if (pattern.test(line)) {
        findings.push(`${relativePath}:${index + 1}: ${line.trim()}`);
      }
    }
    const nearbyContext = lines
      .slice(Math.max(0, index - 1), index + 2)
      .join(" ");
    if (
      contextTerms.test(line) &&
      !negativeContext.test(nearbyContext) &&
      !relativePath.endsWith("src/lib/fieldMode/product.ts")
    ) {
      findings.push(
        `${relativePath}:${index + 1}: risky term lacks an explicit negative boundary: ${line.trim()}`,
      );
    }
  });
}

for (const target of BRAND_SCAN_TARGETS) {
  for (const file of files(target)) {
    if (!BRAND_EXTENSIONS.has(extname(file))) continue;
    const relativePath = relative(ROOT, file).split("\\").join("/");
    if (BRAND_SCAN_SKIP.some((skip) => skip.test(relativePath))) continue;
    // Tests may quote a forbidden spelling to prove it is rejected.
    if (/\.(?:test|spec)\.[cm]?[jt]sx?$/.test(relativePath)) continue;
    const lines = readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, index) => {
      for (const { pattern, why } of brandForbidden) {
        if (pattern.test(line)) {
          findings.push(`${relativePath}:${index + 1}: ${why}: ${line.trim().slice(0, 140)}`);
        }
      }
      if (/\bB\$S\b/.test(line) && !MARK_ALLOWED.has(relativePath)) {
        findings.push(
          `${relativePath}:${index + 1}: "B$S" is a logo mark only; write "Blue Snake Studios": ${line.trim().slice(0, 140)}`,
        );
      }
    });
  }
}

if (findings.length) {
  console.error("MetaPet School claims audit failed:\n" + findings.join("\n"));
  process.exit(1);
}

console.log("MetaPet School claims audit passed.");
