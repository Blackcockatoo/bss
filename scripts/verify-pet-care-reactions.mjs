// Main-screen care reactions on /pet, against a running production build:
//   npm run build && npx next start -p 3211 &
//   PET_TEST_URL=http://127.0.0.1:3211 node scripts/verify-pet-care-reactions.mjs
// Checks that Feed, Clean, Play and Sleep visibly answer on the main stage for every form,
// that the pet is on screen when the care buttons are, that reduced motion keeps the reply
// still, and that the self-care prompt waits for the reaction instead of covering it.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.PET_TEST_URL ?? process.env.ALIVE_TEST_URL ?? "http://127.0.0.1:3211";
const FORM_KEY = "bss:meta-pet:pet-form:v1";
const PROMPT_KEY = "metapet-wellness-sync-prompted-at";
const browser = await chromium.launch({
  executablePath: process.env.EXPRESSIONS_CHROMIUM || undefined,
  args: process.env.EXPRESSIONS_CHROMIUM_ARGS?.split(" ").filter(Boolean),
});
const VIEWPORTS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};

async function open(viewport, { form = "auralia", prompt = false, reducedMotion = "no-preference" } = {}) {
  const context = await browser.newContext({ ...VIEWPORTS[viewport], reducedMotion });
  await context.addInitScript(([formKey, form, promptKey, prompt]) => {
    localStorage.setItem(formKey, form);
    if (!prompt) localStorage.setItem(promptKey, String(Date.now() + 864e5));
  }, [FORM_KEY, form, PROMPT_KEY, prompt]);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const errors = [];
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(origin + "/pet");
  await page.locator(`[data-alive-touch="${form}"]`).waitFor();
  const skip = page.getByRole("button", { name: "Skip tutorial", exact: true });
  await page.waitForTimeout(800);
  if (await skip.isVisible()) await skip.click();
  // Watch the main stage's director cue with a MutationObserver, so short cues are not missed.
  await page.evaluate(() => {
    const stage = document.querySelector("[data-alive-stage]");
    window.__cues = [];
    new MutationObserver(() => {
      const id = stage.querySelector("[data-alive-cue]")?.getAttribute("data-alive-cue") ?? null;
      if (window.__cues.at(-1)?.id !== id) window.__cues.push({ id, at: performance.now() });
    }).observe(stage, { subtree: true, attributes: true, attributeFilter: ["data-alive-cue"], childList: true });
  });
  return { context, page, errors };
}

/** Scroll only as far as needed for the Feed button to clear the fixed bottom navigation. */
async function reachCareButtons(page) {
  return page.evaluate(() => {
    const feed = [...document.querySelectorAll("button")].find(button => button.textContent.trim() === "Feed");
    const nav = document.querySelector('nav[aria-label="Meta-Pet navigation"]')?.firstElementChild;
    const bottom = nav ? nav.getBoundingClientRect().top : innerHeight;
    window.scrollBy(0, Math.max(0, feed.getBoundingClientRect().bottom - (bottom - 12)));
    const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    const creature = document.querySelector("[data-alive-touch]").getBoundingClientRect();
    const shown = Math.max(0, Math.min(bottom, creature.bottom) - Math.max(header, creature.top));
    return shown / creature.height;
  });
}

async function care(page, action) {
  const mark = await page.evaluate(() => performance.now());
  await page.getByRole("button", { name: action, exact: true }).click();
  return mark;
}

async function cuesSince(page, mark) {
  return page.evaluate(mark => window.__cues.filter(cue => cue.at >= mark).map(cue => cue.id), mark);
}

try {
  // 1. Auralia answers every care action from the living director, repeats included.
  for (const viewport of ["desktop", "mobile"]) {
    const { context, page, errors } = await open(viewport);
    const visible = await reachCareButtons(page);
    if (viewport === "mobile") assert.ok(visible >= .95, `the pet should be on screen with the care buttons (${visible.toFixed(2)})`);
    console.log(`${viewport}: ${Math.round(visible * 100)}% of the creature is on screen when Feed is reachable.`);
    const expected = { Feed: "thanks", Play: "zoomies", Clean: "splash", Sleep: "yawn" };
    for (const action of ["Feed", "Play", "Play", "Clean", "Sleep"]) {
      const mark = await care(page, action);
      await page.waitForFunction(([mark, id]) => window.__cues.some(cue => cue.at >= mark && cue.id === id), [mark, expected[action]], { timeout: 2_000 });
      // The reply finishes and the stage returns to rest (or to ambient idle motion).
      await page.waitForFunction(([mark, id]) => {
        const after = window.__cues.filter(cue => cue.at >= mark);
        const index = after.findIndex(cue => cue.id === id);
        return index >= 0 && after.slice(index + 1).some(cue => cue.id !== id);
      }, [mark, expected[action]], { timeout: 4_000 });
      const seen = await cuesSince(page, mark);
      assert.ok(seen.includes(expected[action]), `${action} should play ${expected[action]}, saw ${seen.join(",")}`);
    }
    assert.deepEqual(errors, []);
    console.log(`${viewport}: Auralia answered Feed, Play twice, Clean and Sleep on the main stage and returned to rest.`);
    await context.close();
  }

  // 2. Evolved and Geometry keep their native care choreography, without console errors.
  for (const form of ["evolved", "geometry"]) {
    const { context, page, errors } = await open("desktop", { form });
    await reachCareButtons(page);
    for (const action of ["Feed", "Play", "Clean", "Sleep"]) {
      await care(page, action);
      await page.waitForTimeout(1_200);
    }
    if (form === "geometry") {
      await care(page, "Play");
      await page.locator('[data-geometry-movement="dance"]').waitFor();
    }
    assert.deepEqual(errors, [], `${form} care actions logged errors`);
    console.log(`${form}: care actions performed with no console errors.`);
    await context.close();
  }

  // 3. Device reduced motion: the reply is announced as a still pose, not an animation.
  {
    const { context, page, errors } = await open("desktop", { reducedMotion: "reduce" });
    await reachCareButtons(page);
    const mark = await care(page, "Play");
    const poses = new Set();
    for (let sample = 0; sample < 6; sample++) {
      poses.add(await page.evaluate(() => document.querySelector("[data-alive-stage] [data-alive-cue]")?.getAttribute("transform") ?? ""));
      await page.waitForTimeout(120);
    }
    assert.ok((await cuesSince(page, mark)).includes("zoomies"));
    assert.ok(poses.size <= 1, `reduced motion should hold one pose, saw ${poses.size}`);
    assert.deepEqual(errors, []);
    console.log("Reduced motion: the Play reply holds a single still pose.");
    await context.close();
  }

  // 4. The once-an-hour self-care prompt waits until the reaction has played.
  {
    const { context, page } = await open("mobile", { prompt: true });
    await reachCareButtons(page);
    const mark = await care(page, "Feed");
    await page.waitForTimeout(1_500);
    assert.ok((await cuesSince(page, mark)).includes("thanks"));
    assert.equal(await page.getByRole("button", { name: "Good", exact: true }).isVisible(), false, "the prompt covered the reaction");
    await page.getByRole("button", { name: "Good", exact: true }).waitFor({ timeout: 4_000 });
    console.log("The self-care prompt opened only after the Feed reaction.");
    await context.close();
  }
} finally {
  await browser.close();
}
