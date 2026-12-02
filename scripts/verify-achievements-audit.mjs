// Browser audit of the existing achievements: every card renders finite progress,
// real actions (a battle win, a first field scan) unlock, announce once, persist
// across reload without duplicates, and the panel is axe-clean.
// Usage: ACHIEVEMENTS_TEST_URL=http://localhost:3461 node scripts/verify-achievements-audit.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile, mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const origin = process.env.ACHIEVEMENTS_TEST_URL ?? "http://localhost:3461";
const shots = process.env.ACHIEVEMENTS_SHOTS ?? "/workspace/achievements-shots";
await mkdir(shots, { recursive: true });
const axeSource = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
// ACHIEVEMENTS_ENFORCE_CSP=1 keeps the site's real CSP on (axe cannot be injected then, so axe checks are skipped).
const enforceCsp = process.env.ACHIEVEMENTS_ENFORCE_CSP === "1";
const browser = await chromium.launch({ executablePath: process.env.EXPRESSIONS_CHROMIUM || undefined });
const results = [];
const errors = [];
const pass = (name, detail = "") => { results.push(`PASS ${name}${detail ? ` — ${detail}` : ""}`); console.log(`PASS ${name}${detail ? ` — ${detail}` : ""}`); };

async function savedAchievements(page) {
  return page.evaluate(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open("MetaPetRegistryDB"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    try {
      const all = await new Promise((res, rej) => { const r = db.transaction("petRecords").objectStore("petRecords").getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      return all.flatMap(pet => (pet.progress?.achievements ?? []).map(entry => entry.id));
    } finally { db.close(); }
  });
}
async function waitSaved(page, id) {
  for (let i = 0; i < 40; i++) {
    if ((await savedAchievements(page)).includes(id)) return;
    await page.waitForTimeout(250);
  }
  throw new Error(`${id} never reached IndexedDB`);
}
async function openTab(page, tab) {
  await page.goto(`${origin}/app/activities?tab=${tab}`);
  await page.waitForFunction(() => document.querySelector("main")?.textContent?.includes("What sounds fun today?"));
  // Wait for the registered pet to hydrate before acting.
  await page.waitForFunction(async () => {
    const dbs = await indexedDB.databases();
    return dbs.some(db => db.name === "MetaPetRegistryDB");
  });
  await page.waitForTimeout(1500);
}
const card = (page, id) => page.locator(`[data-achievement-id="${id}"]`);
async function axe(page, label) {
  if (enforceCsp) { console.log(`SKIP axe (CSP enforced): ${label}`); return; }
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => {
    const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
    const scope = document.querySelector("main");
    const res = await window.axe.run(scope, { runOnly: { type: "tag", values: tags } });
    return res.violations.map(v => `${v.id} x${v.nodes.length}`);
  });
  assert.deepEqual(violations, [], `${label} axe violations: ${violations.join(", ")}`);
  pass(`axe clean: ${label}`);
}

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, bypassCSP: !enforceCsp, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  page.on("pageerror", error => errors.push(error.message));

  // 1. Every catalog card renders finite progress.
  await openTab(page, "achievements");
  const cards = page.locator("[data-achievement-id]");
  const count = await cards.count();
  assert.ok(count >= 26, `expected the full catalog, saw ${count}`);
  const bad = await cards.evaluateAll(nodes => nodes.filter(n => /NaN|undefined/.test(n.textContent ?? "")).map(n => n.getAttribute("data-achievement-id")));
  assert.deepEqual(bad, [], `cards with NaN/undefined: ${bad.join(", ")}`);
  pass("panel renders finite progress", `${count} cards`);
  await page.getByRole("button", { name: "Growing Up" }).click();
  assert.equal(await cards.count(), 3);
  pass("evolution milestones have their own filter");
  await page.getByRole("button", { name: "All", exact: true }).click();
  await page.screenshot({ path: `${shots}/audit-panel-desktop.png`, fullPage: true });
  await axe(page, "achievements panel (desktop)");

  // 2. A real battle win unlocks First Victory, announces it once, and saves it.
  await openTab(page, "battle");
  await page.getByRole("button", { name: "Enter Arena" }).click();
  await page.getByRole("button", { name: /Aurora Fox/ }).click();
  let won = false;
  for (let battle = 0; battle < 10 && !won; battle++) {
    if (battle > 0) {
      await page.getByRole("button", { name: "New Opponent" }).click();
      await page.getByRole("button", { name: /Aurora Fox/ }).click();
    }
    for (let turn = 0; turn < 120; turn++) {
      const ended = await page.getByRole("button", { name: "New Opponent" }).count();
      if (ended) { won = /Victory/.test(await page.locator("main").innerText()); break; }
      const move = page.locator("button.living-move:not([disabled])");
      if (await move.count()) await move.first().click().catch(() => {});
      await page.waitForTimeout(200);
    }
  }
  assert.ok(won, "could not win a battle in 10 tries");
  const toast = page.locator('[role="status"][aria-live="polite"] [data-achievement-toast="battle-first-win"]');
  await toast.waitFor();
  pass("battle win announces First Victory in a polite live region");
  await page.screenshot({ path: `${shots}/audit-toast-first-victory.png` });
  await toast.getByRole("button", { name: "Nice!" }).focus();
  await page.keyboard.press("Enter");
  await toast.waitFor({ state: "detached" });
  pass("toast closes from the keyboard");
  await waitSaved(page, "battle-first-win");
  pass("First Victory saved to the pet record");

  // 3. A first field scan unlocks First Step.
  await openTab(page, "vimana");
  const target = page.locator('[data-testid^="vimana-node-"]').filter({ hasNot: page.locator("xx") });
  const ids = await target.evaluateAll(nodes => nodes.map(n => [n.getAttribute("data-testid"), n.getAttribute("aria-label")]));
  const candidate = ids.find(([, label]) => !/scanned|explored|mastered/i.test(label ?? "")) ?? ids[1];
  await page.locator(`[data-testid="${candidate[0]}"]`).dispatchEvent("click");
  for (let i = 0; i < 4 && !(await savedAchievements(page)).includes("explorer-first-step"); i++) {
    const scan = page.getByRole("button", { name: /Detect Signal|Scan Signal|Enter Field/ });
    if (!(await scan.count())) break;
    await scan.first().click();
    await page.waitForTimeout(1200);
  }
  await waitSaved(page, "explorer-first-step");
  pass("first field scan unlocks and saves First Step", candidate[1]);

  // 4. Reload: both stay unlocked, nothing is re-announced, no duplicates.
  await openTab(page, "achievements");
  for (const id of ["battle-first-win", "explorer-first-step"]) {
    assert.equal(await card(page, id).getAttribute("data-achievement-state"), "unlocked", id);
  }
  await page.waitForTimeout(1500);
  assert.equal(await page.locator("[data-achievement-toast]").count(), 0, "a restored achievement was announced as new");
  const saved = await savedAchievements(page);
  assert.equal(saved.length, new Set(saved).size, `duplicates in save: ${saved}`);
  pass("unlocks persist across reload, no re-announce, no duplicates", saved.join(", "));
  await page.screenshot({ path: `${shots}/audit-panel-after-reload.png`, fullPage: true });

  const mobile = await browser.newContext({ viewport: { width: 360, height: 780 }, bypassCSP: !enforceCsp, isMobile: true, hasTouch: true });
  const phone = await mobile.newPage();
  phone.on("pageerror", error => errors.push(error.message));
  await phone.goto(`${origin}/app/activities?tab=achievements`);
  await phone.locator("[data-achievement-id]").first().waitFor();
  await phone.screenshot({ path: `${shots}/audit-panel-mobile360.png`, fullPage: true });
  await axe(phone, "achievements panel (360px)");

  assert.deepEqual(errors, [], `page errors: ${errors.join(" | ")}`);
  pass("no page errors");
} finally {
  await browser.close();
}
console.log(`\n${results.length} checks passed`);
