// Against a schools-profile build (NEXT_PUBLIC_APP_PROFILE=schools, child-safe baseline on):
// consumer achievement surfaces are unreachable, school and Field Mode pages never mount the
// achievement toast or bridge, and nothing writes the achievement ledger.
// Usage: ACHIEVEMENTS_TEST_URL=http://localhost:3463 node scripts/verify-achievements-schools.mjs
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.ACHIEVEMENTS_TEST_URL ?? "http://localhost:3463";
const browser = await chromium.launch({ executablePath: process.env.EXPRESSIONS_CHROMIUM || undefined });
let passed = 0;
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  page.setDefaultTimeout(25_000);
  // SCHOOL_ROUTES_ONLY=1: run only the school/Field Mode surface checks (for the consumer build,
  // where /schools and /schools/field are served alongside the pet).
  for (const path of process.env.SCHOOL_ROUTES_ONLY === "1" ? [] : ["/app/activities?tab=achievements", "/expressions", "/pet"]) {
    await page.goto(origin + path);
    await page.waitForLoadState("load");
    const landed = new URL(page.url()).pathname;
    assert.ok(!["/app/activities", "/expressions", "/pet"].includes(landed), `${path} is reachable on the schools build (landed on ${landed})`);
    console.log(`PASS ${path} is not reachable on the schools build → ${landed}`); passed++;
  }
  if (process.env.SCHOOL_ROUTES_ONLY === "1") {
    // Positive control: on the consumer build the toast region does mount on a pet route,
    // so a zero count on school routes below is meaningful.
    await page.goto(origin + "/app/activities?tab=achievements");
    await page.locator("[data-achievement-region]").waitFor({ state: "attached" });
    console.log("PASS control: toast region mounts on a consumer pet route"); passed++;
  }
  for (const path of ["/schools", "/schools/field", "/school-game"]) {
    await page.goto(origin + path);
    await page.waitForLoadState("load");
    await page.waitForTimeout(2500);
    assert.equal(await page.locator("[data-achievement-region], [data-achievement-toast], [data-achievement-id]").count(), 0, `${path} mounts achievement UI`);
    console.log(`PASS ${path} mounts no achievement toast, region or cards (landed on ${new URL(page.url()).pathname})`); passed++;
  }
  // On the consumer build a child may have a ledger from the pet; school pages must not add to it.
  if (process.env.SCHOOL_ROUTES_ONLY === "1") { console.log(`\n${passed} checks passed`); process.exit(0); }
  const ledger = await page.evaluate(() => localStorage.getItem("metapet:achievement-events:v1"));
  assert.equal(ledger, null, "achievement ledger written on the schools build");
  console.log("PASS no achievement ledger written"); passed++;
} finally {
  await browser.close();
}
console.log(`\n${passed} checks passed`);
