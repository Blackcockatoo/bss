import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.ALIVE_TEST_URL ?? "http://127.0.0.1:3211";
const browser = await chromium.launch({
  executablePath: process.env.EXPRESSIONS_CHROMIUM || undefined,
  args: process.env.EXPRESSIONS_CHROMIUM_ARGS?.split(" ").filter(Boolean),
});
const errors = [], delays = [];
try {
  for (const form of ["auralia", "evolved", "geometry"]) {
    const quiet = form === "geometry";
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true,
      isMobile: true, reducedMotion: quiet ? "reduce" : "no-preference" });
    const page = await ctx.newPage();
    page.setDefaultTimeout(12000);
    page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(value => {
      localStorage.setItem("bss:meta-pet:pet-form:v1", value);
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      window.poolFrames = 0;
      CanvasRenderingContext2D.prototype.drawImage = function(...args) {
        if (this.canvas.hasAttribute("data-dream-pool")) window.poolFrames++;
        return draw.apply(this, args);
      };
    }, form);
    await page.goto(origin + "/pet", {waitUntil: "domcontentloaded", timeout: 60000});
    const stage = page.locator('[data-alive-touch="' + form + '"]');
    await stage.waitFor();
    const skip = page.getByRole("button", { name: "Skip tutorial", exact: true });
    if (await skip.isVisible()) await skip.click();
    await page.waitForTimeout(1300);
    const identity = () => page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const r = indexedDB.open("MetaPetRegistryDB");
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
      try {
        const all = await new Promise((resolve, reject) => {
          const r = db.transaction("petRecords").objectStore("petRecords").getAll();
          r.onsuccess = () => resolve(r.result);
          r.onerror = () => reject(r.error);
        });
        return all.map(p => [p.petId, p.genome, p.registrationProof, p.evolution.state]);
      } finally { db.close(); }
    });
    const original = await identity();
    assert.ok(original.length);
    const memory = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("metapet:interests:"))
      .map(k => JSON.parse(localStorage.getItem(k))));
    assert.deepEqual(await memory(), []);
    const requests = [];
    page.on("request", req => {
      if (["xhr", "fetch", "ping", "websocket"].includes(req.resourceType())) requests.push(new URL(req.url()).pathname);
    });
    await ctx.setOffline(true);
    console.log("Checking",form);
    const samples = [];
    for (let i = 0; i < 4; i++) {
      await stage.evaluate(el => {
        el.removeAttribute("data-pose-delay");
        el.addEventListener("pointerup", () => {
          const t = performance.now();
          const observer = new MutationObserver(() => {
            if (!el.hasAttribute("data-alive-cue") && !el.querySelector("[data-alive-cue]")) return;
            el.setAttribute("data-pose-delay", String(Math.round(performance.now() - t)));
            observer.disconnect();
          });
          observer.observe(el, { subtree: true, attributes: true, attributeFilter: ["data-alive-cue"] });
        }, { once: true });
      });
      await stage.tap();
      await page.locator("[data-pose-delay]").waitFor();
      samples.push(Number(await stage.getAttribute("data-pose-delay")));
      await page.waitForTimeout(1050);
    }
    console.log(form, {samples});
    delays.push(...samples);
    assert.deepEqual(await memory(), []);
    const panel = page.locator("details").filter({has: page.locator("summary", {hasText: "Creature memory"})}).last();
    await panel.locator("summary").click();
    await panel.getByText("Remember interests", {exact:true}).click();
    const stones = panel.getByRole("combobox", {name:"Stones"});
    await stones.selectOption("5");
    await page.waitForFunction(() => Object.keys(localStorage).some(k =>
      k.startsWith("metapet:interests:") && JSON.parse(localStorage.getItem(k)).stone === 5));
    const lab = page.locator("[data-dream-lab]");
    await lab.locator("summary").click();
    const pool = lab.locator("canvas");
    await pool.waitFor();
    await lab.evaluate(el => el.scrollIntoView({block:"center", behavior:"instant"}));
    const click = name => lab.getByRole("button", {name, exact:true}).click();
    await click("Stone");
    await pool.tap();
    await page.waitForTimeout(300);
    assert.equal((await memory())[0].stone, 6);
    await click("Rain");
    await page.waitForTimeout(400);
    const count = () => page.evaluate(() => [performance.now(), window.poolFrames]);
    const [t0,n0] = await count();
    await page.waitForTimeout(3500);
    const [t1,n1] = await count();
    const fps = (n1 - n0) * 1000 / (t1 - t0);
    console.log(form, {fps, requests});
    if (quiet) assert.equal(n0,n1);
    else { assert.ok(fps > 0); await click("Pause"); }
    await page.waitForTimeout(200);
    const [,before] = await count();
    await page.waitForTimeout(450);
    assert.equal((await count())[1], before);
    await click("Step 1s");
    assert.ok((await count())[1] > before);
    await click("Reset");
    assert.equal(await lab.getByRole("button",{name:"Rain"}).getAttribute("aria-pressed"), "false");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),390);
    await panel.getByText("Erase interests", {exact:true}).click();
    await panel.getByText("Erase all eight and turn off", {exact:true}).click();
    await panel.getByText("Remember interests", {exact:true}).waitFor();
    assert.deepEqual(await memory(), []);
    assert.deepEqual(await identity(), original);
    assert.deepEqual(requests, []);
    await ctx.close();
  }
  console.log("Tap release to DOM cue, p95 ms", delays.sort((a,b)=>a-b)[Math.ceil(delays.length*.95)-1]);
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
