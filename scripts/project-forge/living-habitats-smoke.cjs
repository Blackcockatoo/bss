const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const base = process.env.LIVING_HABITATS_BASE_URL || "http://127.0.0.1:3001";
const creek = "/app/living-habitats";
const school = "/schools/field/play/bridge-lab";

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    headless: true,
  });
  const errors = [];
  const button = (scope, name) => scope.getByRole("button", { name, exact: true });
  async function go(page, path) {
    assert.ok((await page.goto(base + path, { waitUntil: "domcontentloaded" }))?.ok(), path);
  }
  async function noOverflow(page) {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  async function open(context) {
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    page.on("pageerror", error => errors.push(error.message));
    return page;
  }

  try {
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await mobile.addInitScript(() => localStorage.setItem("metapet-onboarding-pet", "true"));
    const pet = await open(mobile);
    await go(pet, creek);
    await pet.getByRole("link", { name: "Build a bridge" }).click();
    await pet.getByText("Bridge picture guide", { exact: true }).click();
    await pet.getByRole("img", { name: /^The deck is the top surface/ }).waitFor();
    await button(pet, "Place at the creek").click();
    await pet.waitForURL("**/app/living-habitats");
    await pet.getByText("Picture map of the creek trip", { exact: true }).click();
    await pet.getByRole("list", { name: "Creek journey map" }).waitFor();
    await button(pet, "Test the crossing").click();
    await pet.getByRole("status").filter({ hasText: "The bridge bends" }).waitFor();
    assert.equal(await button(pet, "Collect creek seed").count(), 0);
    await pet.getByRole("link", { name: "Edit bridge in Forge" }).click();
    await button(pet, "Increase Brace pairs").click();
    await button(pet, "Place at the creek").click();
    await pet.waitForURL("**/app/living-habitats");
    await button(pet, "Test the crossing").click();
    await pet.getByRole("status").filter({ hasText: "spotted a seed" }).waitFor();
    await noOverflow(pet);
    await button(pet, "Collect creek seed").click();
    await pet.getByRole("link", { name: "Take seed to Geometry Garden" }).click();
    await button(pet, "Plant creek seed").click();
    await pet.getByRole("status").filter({ hasText: "grew into a Seed of Life" }).waitFor();
    await pet.reload({ waitUntil: "domcontentloaded" });
    await pet.getByText("Creek bloom", { exact: true }).waitFor();
    await go(pet, creek);
    await pet.getByRole("status").filter({ hasText: "remembers this crossing" }).waitFor();
    await pet.waitForFunction(() => (document.querySelector("[data-across]")?.getAnimations().length ?? 0) > 0);
    await pet.getByText("Creek discoveries", { exact: true }).click();
    await button(pet, "Clear seed and familiar route").click();
    await pet.getByRole("status").filter({ hasText: "Creek discoveries cleared" }).waitFor();
    assert.equal(await button(pet, "Test the crossing").isEnabled(), true);
    await mobile.close();

    const classroom = await browser.newContext({ viewport: { width: 1100, height: 850 }, reducedMotion: "reduce" });
    const lesson = await open(classroom);
    await go(lesson, "/schools/field/play");
    await lesson.getByRole("link", { name: /^Bridge Lab/ }).click();
    await lesson.getByText("Bridge picture guide", { exact: true }).click();
    await lesson.getByRole("img", { name: /^6 blocks on a three-bay bridge with 3 braced/ }).waitFor();
    await lesson.getByLabel("Your prediction").selectOption("b");
    await button(lesson, "Test both bridges").click();
    await lesson.getByRole("status").filter({ hasText: "Only bridge B holds" }).waitFor();
    const downloading = lesson.waitForEvent("download");
    await button(lesson, "Export comparison").click();
    const file = await downloading;
    const exported = JSON.parse(await fs.readFile(await file.path(), "utf8"));
    assert.deepEqual(exported.trials, [{
      bays: 4, load: 5, prediction: "b", result: "b",
      a: { braces: 2, index: 10, holds: false }, b: { braces: 4, index: 5, holds: true },
    }]);
    await lesson.reload({ waitUntil: "domcontentloaded" });
    assert.equal(await button(lesson, "Export comparison").isDisabled(), true);
    const manifest = await (await lesson.request.get(base + "/schools/field/pack.json")).json();
    assert.ok(manifest.routes.includes(school));
    await noOverflow(lesson);
    await classroom.close();
    assert.deepEqual(errors, []);
    console.log("Living Habitats smoke passed: bridge edits and outcomes, seed planting and recall, local reset, classroom comparison and pack inclusion.");
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
