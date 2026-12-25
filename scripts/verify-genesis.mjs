// Local production builds only. Creates disposable browser data, never touches a live pet.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
const before = "http://127.0.0.1:3209";
const after = "http://127.0.0.1:3211";
const dir = process.env.GENESIS_SHOTS;
if (dir) await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.EXPRESSIONS_CHROMIUM || undefined,
  args: process.env.EXPRESSIONS_CHROMIUM_ARGS?.split(" ").filter(Boolean) });
const mobile = { viewport: { width:390, height:844 }, hasTouch:true, isMobile:true, deviceScaleFactor:1 };
const errors = [];
const requests = [];
const watch = p => {
  p.setDefaultTimeout(20000);
  p.on("pageerror", e => errors.push(e.message));
  p.on("request", r => requests.push({method:r.method(), url:r.url(), body:r.postData() || ""}));
};
async function open(p, origin) {
  watch(p);
  await p.goto(origin + "/pet");
  await p.locator('[data-alive-touch="auralia"]').waitFor();
  const skip = p.getByRole("button",{name:"Skip tutorial",exact:true});
  if (await skip.isVisible()) await skip.click();
  await p.locator("[data-alive-touch]").first().evaluate(el => el.scrollIntoView({block:"center"}));
}
async function pet(page) {
  return page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open("MetaPetRegistryDB", 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    try {
      const pet = await new Promise((resolve, reject) => {
        const req = db.transaction("petRecords").objectStore("petRecords").getAll();
        req.onsuccess = () => resolve(req.result[0]);
        req.onerror = () => reject(req.error);
      });
      return [pet.petId, pet.genome, pet.evolution.state, pet.registrationProof];
    } finally { db.close(); }
  });
}
async function profile(page, label) {
  await page.waitForTimeout(1500);
  const stats = await page.evaluate(() => new Promise(resolve => {
    const deltas = [];
    let first, last;
    function frame(now) {
      first ??= now;
      if (last) deltas.push(now-last);
      last = now;
      if (now-first < 5000) return requestAnimationFrame(frame);
      deltas.sort((a,b) => a-b);
      resolve({ fps: +(1000*deltas.length/(now-first)).toFixed(1), p95ms: +deltas[Math.floor(deltas.length*.95)].toFixed(1),
        overflow: document.documentElement.scrollWidth - innerWidth });
    }
    requestAnimationFrame(frame);
  }));
  console.log(label, stats);
  assert.ok(stats.overflow <= 0);
  if (dir) await page.locator("[data-alive-stage]").screenshot({path:dir + "/" + label + ".png"});
}
const button = (p, name) => p.getByRole("button",{name,exact:true});
const object = p => p.locator("[data-kind][data-alive-interactive]");
const key = "metapet:genesis:v1:";
async function read(p) {
  return p.evaluate(prefix => {
    const k = Object.keys(localStorage).find(k => k.startsWith(prefix));
    return k ? JSON.parse(localStorage.getItem(k)) : null;
  }, key);
}
async function panel(p) {
  const summary = p.locator("[data-genesis] summary");
  await summary.tap();
}
try {
  const old = await browser.newContext(mobile);
  const a = await old.newPage();
  await open(a,before);
  await profile(a,"before");
  const identity = await pet(a);
  assert.ok(identity[0] && identity[1]);
  const state = await old.storageState({indexedDB:true});
  state.origins = state.origins.filter(o => o.origin === before).map(o => ({...o,origin:after}));
  await old.close();
  const context = await browser.newContext({...mobile, storageState:state});
  const p = await context.newPage();
  await open(p,after);
  await profile(p,"after");
  assert.deepEqual(await pet(p),identity);
  await object(p).tap();
  assert.equal(await read(p),null);
  await panel(p);
  const start = requests.length;
  await button(p,"Remember pet habits").tap();
  await button(p,"Erase and switch off habits").waitFor();
  await object(p).tap();
  await object(p).tap();
  await p.locator("[data-genesis] summary").filter({hasText:"Exploring"}).waitFor();
  console.log("Habit window requests", requests.slice(start).map(r => [r.method,new URL(r.url).pathname]));
  if (dir) {
    const habits = p.locator("[data-genesis]");
    await habits.evaluate(el => el.scrollIntoView({block:"center",behavior:"instant"}));
    await habits.screenshot({path:dir+"/habits.png"});
  }
  assert.equal((await read(p)).explore,6);
  // Observe from document creation so a short welcome cannot finish before the assertion.
  await p.addInitScript(() => {
    const watch = new MutationObserver(() => {
      if (document.querySelector('[data-alive-cue="discovery"]')) {
        window.sawDiscovery = true;
        watch.disconnect();
      }
    });
    watch.observe(document,{ subtree:true, childList:true, attributes:true, attributeFilter:["data-alive-cue"] });
    setTimeout(() => watch.disconnect(), 20000);
  });
  await p.locator("[data-alive-touch]").first().evaluate(el => el.scrollIntoView({block:"center",behavior:"instant"}));
  await p.reload();
  await p.locator("[data-alive-touch]").first().evaluate(el => el.scrollIntoView({block:"center",behavior:"instant"}));
  await p.locator("[data-genesis] summary").filter({hasText:"Exploring"}).waitFor();
  await p.waitForFunction(() => window.sawDiscovery, undefined, {timeout:4000});
  console.log("Learned greeting after reload");
  const q = await context.newPage();
  await open(q,after);
  await panel(q);
  await button(q,"Erase and switch off habits").waitFor();
  await Promise.all([object(p).tap(), object(q).tap()]);
  await p.waitForFunction(k => JSON.parse(localStorage.getItem(k))?.explore === 12,key+identity[0]);
  await button(q,"Erase and switch off habits").tap();
  await p.locator("[data-genesis] summary").filter({hasText:"Off"}).waitFor();
  await q.close();
  assert.equal(await read(p),null);
  console.log("Concurrent taps and erase passed");
  await p.evaluate(k => localStorage.setItem(k, "{bad"),key+identity[0]);
  await p.reload();
  await panel(p);
  await p.getByText(/Unreadable habits/).waitFor();
  await button(p,"Erase and switch off habits").tap();
  await button(p,"Remember pet habits").tap();
  await button(p,"Erase and switch off habits").waitFor();
  await p.emulateMedia({reducedMotion:"reduce"});
  await p.locator('[data-light][data-still="true"]').waitFor();
  assert.equal(await p.locator("[data-light]").evaluate(el => el.getAnimations({subtree:true}).length),0);
  await context.setOffline(true);
  await object(p).tap();
  await p.waitForFunction(k => JSON.parse(localStorage.getItem(k))?.explore === 3,key+identity[0]);
  console.log("Offline touch and reduced motion passed");
  const offline = await p.reload({timeout:10000}).then(r=>r?.status()).catch(() => "unavailable");
  console.log("Offline navigation",offline);
  await context.setOffline(false);
  await p.goto(after+"/pet");
  await p.locator("[data-genesis]").waitFor();
  assert.equal((await read(p)).explore,3);
  assert.deepEqual(await pet(p),identity);
  await p.goto(after+"/schools/field");
  await p.waitForTimeout(1000);
  console.log("School path",new URL(p.url()).pathname);
  assert.equal(await p.locator("[data-genesis], [data-alive-stage]").count(),0);
  assert.equal(requests.filter(r => (r.url+r.body).includes(key) || /"gentle"\s*:/.test(r.body)).length,0);
  console.log("External origins", [...new Set(requests.map(r=>new URL(r.url).origin))].filter(o=>![before,after,"null"].includes(o)));
  console.log("Non-GET requests",requests.filter(r=>r.method !== "GET").map(r => new URL(r.url).pathname));
  assert.deepEqual(errors,[]);
  console.log("Same baseline save and genome, no page errors");
} finally { await browser.close(); }
