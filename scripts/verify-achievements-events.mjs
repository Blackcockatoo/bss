// Proves each new achievement unlocks from the real action, is announced once in a
// polite live region, is saved into the pet record by the existing persistence path,
// and survives reload, with no network traffic, no content in the record, and no
// change to the pet's genome or identity.
// Usage: ACHIEVEMENTS_TEST_URL=http://localhost:3461 node scripts/verify-achievements-events.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

const origin = process.env.ACHIEVEMENTS_TEST_URL ?? "http://localhost:3461";
const shots = process.env.ACHIEVEMENTS_SHOTS ?? "/workspace/achievements-shots";
await mkdir(shots, { recursive: true });
const axeSource = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const LEDGER = "metapet:achievement-events:v1";
const NEW_IDS = [
  "care-first-feed", "care-first-play", "care-first-clean", "care-first-sleep",
  "playground-first-goal", "playground-goals",
  "expressions-first-sticker", "expressions-first-animation", "expressions-first-meme",
  "expressions-first-comic", "expressions-first-scene", "expressions-first-export",
];
// ACHIEVEMENTS_ENFORCE_CSP=1 keeps the site's real CSP on (axe cannot be injected then, so axe checks are skipped).
const enforceCsp = process.env.ACHIEVEMENTS_ENFORCE_CSP === "1";
const browser = await chromium.launch({ executablePath: process.env.EXPRESSIONS_CHROMIUM || undefined });
const errors = [];
const offsite = [];
let passed = 0;
const pass = (name, detail = "") => { passed++; console.log(`PASS ${name}${detail ? ` — ${detail}` : ""}`); };

async function petRecord(page) {
  return page.evaluate(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open("MetaPetRegistryDB"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    try {
      const all = await new Promise((res, rej) => { const r = db.transaction("petRecords").objectStore("petRecords").getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      const pet = all[0];
      return pet ? { petId: pet.petId, genome: JSON.stringify(pet.genome), proof: JSON.stringify(pet.registrationProof ?? null), stage: pet.evolution?.state, achievements: (pet.progress?.achievements ?? []) } : null;
    } finally { db.close(); }
  });
}
const ledger = page => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? "null"), LEDGER);
const toast = (page, id) => page.locator(`[role="status"][aria-live="polite"] [data-achievement-toast="${id}"]`);
async function expectToast(page, id, label) {
  await toast(page, id).waitFor({ timeout: 10_000 });
  const motion = await toast(page, id).evaluate(node => { const s = getComputedStyle(node); return [s.animationName, s.transitionDuration]; });
  // The site's reduced-motion stylesheet may round durations to 1e-05s; anything visible would be far longer.
  assert.ok(motion[0] === "none" && parseFloat(motion[1]) < 0.01, `${id} toast moves: ${motion}`);
  pass(`${label} → "${id}" announced (still, polite)`);
  await toast(page, id).getByRole("button", { name: "Nice!" }).click();
  await toast(page, id).waitFor({ state: "detached" });
}
async function expectAllUnlocked(page, ids) {
  await page.waitForFunction(list => list.every(id => document.querySelector(`[data-achievement-id="${id}"]`)?.getAttribute("data-achievement-state") === "unlocked"), ids, { timeout: 8000 })
    .catch(() => {});
  for (const id of ids) assert.equal(await page.locator(`[data-achievement-id="${id}"]`).getAttribute("data-achievement-state"), "unlocked", id);
}
async function dismissTutorial(page) {
  const skip = page.getByRole("button", { name: "Skip tutorial", exact: true });
  if (await skip.isVisible().catch(() => false)) await skip.click();
}
async function axe(page, label, selector = "main") {
  if (enforceCsp) { console.log(`SKIP axe (CSP enforced): ${label}`); return; }
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async sel => {
    const res = await window.axe.run(document.querySelector(sel), { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
    return res.violations.map(v => `${v.id} x${v.nodes.length}`);
  }, selector);
  assert.deepEqual(violations, [], `${label}: ${violations.join(", ")}`);
  pass(`axe clean: ${label}`);
}

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, bypassCSP: !enforceCsp, acceptDownloads: true, reducedMotion: "reduce" });
  context.on("request", request => {
    const url = new URL(request.url());
    if (!["localhost", "127.0.0.1"].includes(url.hostname) && !url.protocol.startsWith("data") && !url.protocol.startsWith("blob")) offsite.push(request.url());
  });
  const page = await context.newPage();
  page.setDefaultTimeout(25_000);
  page.on("pageerror", error => errors.push(error.message));
  // The first-run tutorial can open at any moment on a fresh profile; close it whenever it does.
  await page.addLocatorHandler(page.getByRole("dialog", { name: "Meta-Pet tutorial" }), async () => {
    await page.getByRole("button", { name: "Skip tutorial", exact: true }).click();
  });

  // The optional wellness check-in can follow a care action; skip it like a child would.
  const wellness = page.locator(".fixed.inset-0.z-50").filter({ hasText: "A bit low" });
  await page.addLocatorHandler(wellness, async () => {
    await wellness.getByRole("button", { name: /skip/i }).first().click();
  });

  // Pet: boot, then the four care actions.
  await page.goto(`${origin}/pet`);
  await page.getByRole("button", { name: "Feed", exact: true }).first().waitFor();
  await dismissTutorial(page);
  await page.waitForFunction(async () => (await indexedDB.databases()).some(db => db.name === "MetaPetRegistryDB"));
  await page.waitForTimeout(1500);
  const before = await petRecord(page);
  assert.ok(before?.petId, "pet did not register");
  for (const [button, id] of [["Feed", "care-first-feed"], ["Play", "care-first-play"], ["Clean", "care-first-clean"], ["Sleep", "care-first-sleep"]]) {
    await page.getByRole("button", { name: button, exact: true }).first().click();
    await expectToast(page, id, `care: ${button}`);
  }
  await page.getByRole("button", { name: "Feed", exact: true }).first().click();
  await page.waitForTimeout(400);
  assert.equal(await page.locator("[data-achievement-toast]").count(), 0, "a second Feed re-announced");
  pass("repeat care action does not re-announce");

  // Physics playground: a miss does not count; real hits do.
  await page.locator("#physics-playground summary").click();
  const status = page.locator("#physics-playground p[role=status]");
  await page.getByRole("button", { name: "Launch", exact: true }).click();
  await page.waitForTimeout(300);
  const firstText = await status.innerText();
  const firstHit = /gold pad/.test(firstText);
  if (firstHit) await expectToast(page, "playground-first-goal", "playground: first gold-pad landing (default launch)");
  const missCount = (await ledger(page))?.counts?.["playground.goal"] ?? 0;
  assert.equal(missCount, firstHit ? 1 : 0, "goal counter disagrees with the shot result");
  pass(`default launch (${firstHit ? "hit" : "miss"}) counted honestly`, firstText);
  const speed = page.getByRole("slider", { name: "Speed" });
  await speed.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await speed.inputValue(), "4");
  let hits = firstHit ? 1 : 0;
  while (hits < 5) {
    await page.getByRole("button", { name: hits === 0 ? "Launch" : "Repeat last trial", exact: true }).click();
    await page.waitForTimeout(250);
    assert.match(await status.innerText(), /gold pad/);
    hits++;
    if (hits === 1) await expectToast(page, "playground-first-goal", "playground: first gold-pad landing");
    if (hits === 2) await page.screenshot({ path: `${shots}/events-pet-playground.png` });
  }
  await expectToast(page, "playground-goals", "playground: fifth gold-pad landing");
  assert.equal((await ledger(page)).counts["playground.goal"], 5);
  pass("playground counts exactly 5 goals");

  // Expressions (runs without the pet loaded): one real action per tool.
  await page.goto(`${origin}/expressions`);
  await page.getByRole("heading", { name: "Sticker Factory" }).waitFor();
  const download = async click => { const wait = page.waitForEvent("download"); await click(); return wait; };
  let file = await download(() => page.getByRole("button", { name: "Download PNG" }).click());
  assert.match(file.suggestedFilename(), /\.png$/);
  await expectToast(page, "expressions-first-sticker", "Stickers: Download PNG");
  await expectToast(page, "expressions-first-export", "first download");
  await page.getByRole("button", { name: "Animation Lab", exact: true }).click();
  await page.getByRole("button", { name: "Save recipe" }).click();
  await expectToast(page, "expressions-first-animation", "Animation Lab: Save recipe");
  await page.getByRole("button", { name: "Meme Machine", exact: true }).click();
  await page.getByRole("button", { name: "Save template" }).click();
  await expectToast(page, "expressions-first-meme", "Meme Machine: Save template");
  await page.getByRole("button", { name: "Comics", exact: true }).click();
  await page.getByRole("button", { name: "Save comic" }).click();
  await page.screenshot({ path: `${shots}/events-expressions-toast-desktop.png` });
  await expectToast(page, "expressions-first-comic", "Comics: Save comic");
  await page.getByRole("button", { name: "Director", exact: true }).click();
  file = await download(() => page.getByRole("button", { name: "Download PNG" }).click());
  await expectToast(page, "expressions-first-scene", "Director: Download PNG");

  const stored = await ledger(page);
  assert.deepEqual(Object.keys(stored).sort(), ["counts", "reachedAt", "version"]);
  assert.ok(Object.values(stored.counts).every(Number.isInteger));
  assert.deepEqual(Object.keys(stored.reachedAt).sort(), [...NEW_IDS].sort());
  const ledgerText = JSON.stringify(stored);
  assert.ok(!/Nobody|caption|data:|genome|petId|mp2-/.test(ledgerText), "ledger holds content or identity");
  const creativeKeys = await page.evaluate(() => Object.keys(localStorage).filter(key => /express|creative/i.test(key)));
  for (const key of creativeKeys) {
    const value = await page.evaluate(k => localStorage.getItem(k), key);
    assert.ok(!/achievement|reachedAt/.test(value ?? ""), `creative storage ${key} holds achievement data`);
  }
  pass("ledger is counters + first-reached times only; creative storage holds no achievement data", ledgerText.length + " bytes");

  // Panel: everything shows unlocked; the bridge saves them into the pet record.
  await page.goto(`${origin}/app/activities?tab=achievements`);
  await page.locator("[data-achievement-id]").first().waitFor();
  await expectAllUnlocked(page, NEW_IDS);
  pass("all 12 new achievements show unlocked in the existing panel");
  let saved;
  for (let i = 0; i < 40; i++) {
    saved = await petRecord(page);
    if (NEW_IDS.every(id => saved.achievements.some(entry => entry.id === id))) break;
    await page.waitForTimeout(250);
  }
  const missing = NEW_IDS.filter(id => !saved.achievements.some(entry => entry.id === id));
  assert.deepEqual(missing, [], "new achievements missing from the pet record");
  for (const entry of saved.achievements) {
    assert.deepEqual(Object.keys(entry).sort().filter(key => !["category"].includes(key)), ["description", "earnedAt", "id", "title"], `unexpected fields on ${entry.id}`);
  }
  assert.equal(saved.petId, before.petId);
  assert.equal(saved.genome, before.genome);
  assert.equal(saved.proof, before.proof);
  assert.equal(saved.stage, before.stage);
  pass("saved into the pet record; genome, registration proof, id and stage unchanged");
  await page.getByRole("button", { name: "Expressions", exact: true }).click();
  await page.screenshot({ path: `${shots}/events-panel-expressions-filter.png`, fullPage: true });
  await page.getByRole("button", { name: "All", exact: true }).click();
  await axe(page, "panel with new categories (desktop)");

  // Reload: still unlocked, nothing re-announced, no duplicates.
  await page.reload();
  await page.locator("[data-achievement-id]").first().waitFor();
  await page.waitForTimeout(2500);
  await expectAllUnlocked(page, NEW_IDS);
  assert.equal(await page.locator("[data-achievement-toast]").count(), 0);
  const afterReload = await petRecord(page);
  const ids = afterReload.achievements.map(entry => entry.id);
  assert.equal(ids.length, new Set(ids).size, "duplicate achievements after reload");
  pass("reload keeps all 12, re-announces none, no duplicates", `${ids.length} achievements saved`);
  // Even with the ledger gone, the pet record keeps them (existing persistence path).
  await page.evaluate(key => localStorage.removeItem(key), LEDGER);
  await page.reload();
  await page.locator("[data-achievement-id]").first().waitFor();
  await page.waitForTimeout(2000);
  await expectAllUnlocked(page, NEW_IDS);
  pass("pet record alone restores them after the ledger is cleared");

  // Phone size.
  const phoneContext = await browser.newContext({ viewport: { width: 360, height: 780 }, bypassCSP: !enforceCsp, isMobile: true, hasTouch: true, acceptDownloads: true });
  const phone = await phoneContext.newPage();
  phone.on("pageerror", error => errors.push(error.message));
  phone.setDefaultTimeout(25_000);
  // Expressions draws the child's own creature, so a pet is registered first (as on the desktop run).
  await phone.goto(`${origin}/pet`);
  await phone.getByRole("link", { name: "Open Expressions" }).waitFor();
  await phone.waitForTimeout(1500);
  await phone.goto(`${origin}/expressions`);
  await phone.getByRole("heading", { name: "Sticker Factory" }).waitFor();
  await phone.getByRole("button", { name: "Meme Machine", exact: true }).click();
  await phone.getByRole("button", { name: "Save template" }).click();
  await toast(phone, "expressions-first-meme").waitFor();
  await phone.screenshot({ path: `${shots}/events-expressions-toast-mobile360.png` });
  await axe(phone, "Expressions with a toast showing (360px)", "body");
  await phone.goto(`${origin}/app/activities?tab=achievements`);
  await phone.locator("[data-achievement-id]").first().waitFor();
  await phone.screenshot({ path: `${shots}/events-panel-mobile360.png`, fullPage: true });

  assert.deepEqual(offsite, [], `off-site requests: ${offsite.join(" ")}`);
  pass("no off-site network requests");
  assert.deepEqual(errors, [], `page errors: ${errors.join(" | ")}`);
  pass("no page errors");
} finally {
  await browser.close();
}
console.log(`\n${passed} checks passed`);
