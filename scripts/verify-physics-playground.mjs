// Play-tests the /pet Physics playground (drag the orb onto the gold pad) against a running build:
//   npm run build && npx next start -p 3211 &
//   PLAYGROUND_TEST_URL=http://127.0.0.1:3211 node scripts/verify-physics-playground.mjs
// Optional: PLAYGROUND_SHOTS=/some/dir saves screenshots of each viewport.
import fs from "node:fs";
import ts from "typescript";
import { chromium } from "playwright";

const origin = process.env.PLAYGROUND_TEST_URL ?? process.env.ALIVE_TEST_URL ?? "http://127.0.0.1:3211";
const shots = process.env.PLAYGROUND_SHOTS;
const PROMPT_KEY = "metapet-wellness-sync-prompted-at";
const GUARDIAN_KEY = "auralia_guardian_state";

// Use the game's own physics to choose launches with known outcomes.
const source = fs.readFileSync(new URL("../src/lib/petPhysics/playground.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const physics = await import("data:text/javascript," + encodeURIComponent(compiled));
const garden = physics.habitats[0];
function simulate(launch) {
  let orb = physics.beginOrb(launch);
  const bounces = [];
  while (!orb.settled) {
    const before = orb.bounces;
    orb = physics.advanceOrb(orb, garden);
    if (orb.bounces > before) bounces.push(orb.x);
  }
  return { orb, bouncedOnPad: bounces.some(x => physics.onTarget(x, garden)) };
}
function findLaunch(test) {
  // Same ranges and steps as the Height, Angle and Speed sliders.
  for (let height = .5; height <= 3; height += .5) for (let angle = -35; angle <= 65; angle += 5) for (let speed = 1; speed <= 9; speed++) {
    const launch = { height, angle, speed };
    if (test(simulate(launch))) return launch;
  }
  throw new Error("No launch found for a playground check");
}
const bounceHit = findLaunch(({ orb, bouncedOnPad }) => orb.hitTarget && bouncedOnPad);
const rollOn = findLaunch(({ orb, bouncedOnPad }) => !bouncedOnPad && physics.onTarget(orb.x, garden));

const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });
const browser = await chromium.launch({
  executablePath: process.env.EXPRESSIONS_CHROMIUM || undefined,
  args: process.env.EXPRESSIONS_CHROMIUM_ARGS?.split(" ").filter(Boolean),
});

async function openPlayground(options, { guardianReduce = false } = {}) {
  const context = await browser.newContext(options);
  await context.addInitScript(([promptKey, guardianKey, guardianReduce]) => {
    localStorage.setItem(promptKey, String(Date.now() + 864e5));
    if (guardianReduce) localStorage.setItem(guardianKey, JSON.stringify({
      seedName: "AURALIA", energy: 50, curiosity: 50, bond: 50, health: 80, bondHistory: [], activatedPoints: [],
      createdAt: Date.now(), lastSaved: Date.now(), totalInteractions: 0, dreamCount: 0, gamesWon: 0, highContrast: false,
      offspring: [], breedingPartner: "", accessibility: { reduceMotion: true, highContrast: false, audioOffByDefault: true },
    }));
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", event => window.__csp.push(`${event.violatedDirective} ${event.blockedURI}`));
  }, [PROMPT_KEY, GUARDIAN_KEY, guardianReduce]);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const errors = [];
  page.on("console", message => { if (message.type() === "error") errors.push(message.text().slice(0, 200)); });
  page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
  await page.goto(origin + "/pet");
  await page.locator("[data-alive-touch]").first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1_000);
  const skip = page.getByRole("button", { name: "Skip tutorial", exact: true });
  if (await skip.isVisible()) await skip.click();
  const game = page.locator("#physics-playground");
  await game.locator("summary").click();
  const surface = page.getByLabel("Orb playground");
  await surface.waitFor();
  await surface.scrollIntoViewIfNeeded();
  return { context, page, errors, game, surface };
}

try {
  for (const viewport of ["desktop", "mobile"]) {
    const mobile = viewport === "mobile";
    const { context, page, errors, game, surface } = await openPlayground(mobile
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
      : { viewport: { width: 1280, height: 800 } });
    const status = game.getByRole("status").last();
    const handle = game.getByRole("button", { name: "Launch orb" });
    const rows = () => game.locator("tbody tr").count();
    const settle = () => page.waitForFunction(() => {
      const button = [...document.querySelectorAll("#physics-playground button")].find(node => node.textContent.trim() === "Launch");
      return button && !button.disabled;
    }, null, { timeout: 15_000 });
    async function drag(fx, fy) {
      await surface.scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      const from = await handle.boundingBox();
      const field = await surface.boundingBox();
      const sx = from.x + from.width / 2, sy = from.y + from.height / 2;
      const tx = field.x + field.width * fx, ty = field.y + field.height * fy;
      if (mobile) {
        const cdp = await context.newCDPSession(page);
        const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
        await touch("touchStart", sx, sy);
        for (let step = 1; step <= 8; step++) await touch("touchMove", sx + (tx - sx) * step / 8, sy + (ty - sy) * step / 8);
        await touch("touchEnd");
      } else {
        await page.mouse.move(sx, sy);
        await page.mouse.down();
        for (let step = 1; step <= 8; step++) await page.mouse.move(sx + (tx - sx) * step / 8, sy + (ty - sy) * step / 8);
        await page.mouse.up();
      }
    }
    async function launchWith(launch) {
      for (const [key, label] of [["height", "Height"], ["angle", "Angle"], ["speed", "Speed"]]) {
        await game.getByLabel(label, { exact: true }).fill(String(launch[key]));
      }
      await game.getByRole("button", { name: "Launch", exact: true }).click();
      await settle();
      return status.textContent();
    }

    // Nothing sits on top of the gold pad.
    const padClear = await page.evaluate(() => {
      const pad = document.querySelector('[aria-label="Orb playground"] .bg-amber-300').getBoundingClientRect();
      const top = document.elementFromPoint(pad.left + pad.width / 2, pad.top + pad.height / 2);
      return top?.classList.contains("bg-amber-300") || top?.getAttribute("aria-label") === "Orb playground";
    });
    check(`${viewport}: the gold pad is not covered`, padClear);
    if (shots) await game.screenshot({ path: `${shots}/${viewport}-playground.png` });

    await surface.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const scrollBefore = await page.evaluate(() => scrollY);
    await drag(.45, .35);
    await page.waitForTimeout(250);
    check(`${viewport}: dragging from the orb launches a shot`, await game.getByRole("button", { name: "Pause" }).isVisible() || await rows() > 0);
    const scrollAfter = await page.evaluate(() => scrollY);
    check(`${viewport}: aiming does not scroll the page`, Math.abs(scrollAfter - scrollBefore) < 4, `${scrollBefore} -> ${scrollAfter}`);
    if (await game.getByRole("button", { name: "Pause" }).isVisible()) {
      await game.getByRole("button", { name: "Pause" }).click();
      const orb = game.locator('[data-orb="moving"], span.size-4.border-white').first();
      const first = await orb.getAttribute("style");
      await page.waitForTimeout(500);
      check(`${viewport}: Pause freezes the orb`, first === await orb.getAttribute("style"));
      await game.getByRole("button", { name: "Resume" }).click();
    }
    await settle();
    check(`${viewport}: the first shot is logged`, await rows() === 1);
    const canDragAgain = await handle.isVisible();
    check(`${viewport}: the orb can be dragged again after a shot`, canDragAgain);
    if (canDragAgain) {
      await drag(.6, .3);
      await page.waitForTimeout(300);
      await settle();
    }
    check(`${viewport}: a second drag shot is logged`, await rows() === 2);

    const hitText = await launchWith(bounceHit);
    check(`${viewport}: landing on the pad ${JSON.stringify(bounceHit)} is credited`, /landed on the gold pad/i.test(hitText), hitText);
    if (shots) await game.screenshot({ path: `${shots}/${viewport}-hit.png` });
    const rollText = await launchWith(rollOn);
    check(`${viewport}: rolling to a stop on the pad ${JSON.stringify(rollOn)} is credited`, /rolled onto the gold pad/i.test(rollText), rollText);

    await game.getByRole("button", { name: "Drop straight down" }).click();
    await settle();
    await game.getByRole("button", { name: "Repeat last trial" }).click();
    await page.waitForTimeout(150);
    await game.getByRole("button", { name: "Low-Gravity Relay" }).click();
    await page.waitForTimeout(300);
    check(`${viewport}: switching habitat mid-flight resets the shot`, await handle.isVisible() && !await game.getByRole("button", { name: "Pause" }).isVisible());
    await game.getByRole("button", { name: "Repeat last trial" }).click();
    await settle();
    check(`${viewport}: the same drop in two habitats is compared`, /Same launch, different habitat/.test(await game.textContent()));

    const beforeKey = await rows();
    const keyboardReady = await handle.isVisible();
    if (keyboardReady) {
      await handle.focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(200);
      await settle();
    }
    check(`${viewport}: Enter on the orb launches`, keyboardReady && (await rows() > beforeKey || beforeKey === 3));

    await game.getByRole("button", { name: "Spring Deck" }).click();
    await game.getByRole("button", { name: "Launch", exact: true }).click();
    await page.waitForTimeout(200);
    await page.setViewportSize(mobile ? { width: 844, height: 390 } : { width: 900, height: 700 });
    await page.waitForTimeout(300);
    check(`${viewport}: the orb stays inside the field after a resize`, await page.evaluate(() => {
      const field = document.querySelector('[aria-label="Orb playground"]').getBoundingClientRect();
      const orb = document.querySelector("#physics-playground [data-orb], #physics-playground span.size-4.border-white")?.getBoundingClientRect();
      return !orb || (orb.left >= field.left - 10 && orb.right <= field.right + 10 && orb.top >= field.top - 10 && orb.bottom <= field.bottom + 10);
    }));
    await settle();
    await game.getByRole("button", { name: "Launch", exact: true }).click();
    await page.waitForTimeout(150);
    await page.goto(origin + "/expressions");
    await page.goBack();
    await page.locator("[data-alive-touch]").first().waitFor({ timeout: 30_000 });
    const csp = await page.evaluate(() => window.__csp ?? []);
    check(`${viewport}: no console errors`, errors.length === 0, errors.slice(0, 3).join(" | "));
    check(`${viewport}: no CSP violations`, csp.length === 0, csp.join(" | "));
    await context.close();
  }

  // Reduced motion, from the device or from MetaPet's own switch, resolves a launch at once.
  for (const [label, options, guardianReduce] of [
    ["device reduced motion", { viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" }, false],
    ["in-app Reduce Motion", { viewport: { width: 1280, height: 800 } }, true],
  ]) {
    const { context, page, game } = await openPlayground(options, { guardianReduce });
    await game.getByRole("button", { name: "Launch", exact: true }).click();
    await page.waitForTimeout(100);
    check(`${label}: a launch resolves instantly with a logged trial`,
      await game.locator("tbody tr").count() === 1 && !await game.getByRole("button", { name: "Pause" }).isVisible());
    await context.close();
  }
} finally {
  await browser.close();
}

for (const { name, ok, detail } of results) console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail && !ok ? ` — ${detail}` : ""}`);
const failed = results.filter(result => !result.ok).length;
console.log(`${results.length - failed}/${results.length} playground checks passed.`);
process.exitCode = failed ? 1 : 0;
