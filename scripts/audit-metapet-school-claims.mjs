import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

/**
 * Lightweight MetaPet School claims audit.
 *
 * Fails if the current lesson titles, A$0 / contribution copy, or legal
 * routes go missing from their source-of-truth files, or if forbidden
 * overclaims reappear in school-facing sources.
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

if (findings.length) {
  console.error("MetaPet School claims audit failed:\n" + findings.join("\n"));
  process.exit(1);
}

console.log("MetaPet School claims audit passed.");
