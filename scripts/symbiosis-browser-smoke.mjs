import assert from "node:assert/strict";
import { chromium, devices } from "playwright";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = process.env.SYMBIOSIS_TEST_URL ?? "http://localhost:3373";
const route = "/pet/symbiosis";
const sample = "Frankston 🐍 test 568e86305f9946a68f36";
const temporary = await mkdtemp(join(tmpdir(), "symbiosis-browser-"));
const browser = await chromium.launch({ executablePath: process.env.SYMBIOSIS_CHROMIUM, args: ["--no-sandbox"] });
const outbound = [];

try {
  const android = await browser.newContext({ ...devices["Pixel 7"], acceptDownloads: true });
  const iphone = await browser.newContext({ ...devices["iPhone 13"], defaultBrowserType: undefined, acceptDownloads: true });
  const classroom = await browser.newContext();
  const a = await android.newPage();
  const b = await iphone.newPage();
  for (const page of [a, b]) {
    page.on("request", (request) => outbound.push({ url: request.url(), body: request.postData() }));
  }
  for (const page of [a, b]) await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start;
    window.__scoreStarts = 0;
    OscillatorNode.prototype.start = function (...args) {
      window.__scoreStarts++;
      return start.apply(this,args);
    };
  });
  const errors = [];
  const consoleOutput = [];
  for (const page of [a, b]) page.setDefaultTimeout(15_000);
  for (const page of [a, b]) {
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (entry) => consoleOutput.push(entry.text()));
  }
  const start = performance.now();
  const initial = await a.goto(base + route);
  await b.goto(base + route);
  assert.match(initial.headers()["content-security-policy"], /wasm-unsafe-eval/);
  assert.match(initial.headers()["permissions-policy"], /camera=\(self\)/);
  assert.match(initial.headers()["cache-control"], /no-store/);

  const click = (page, name) => page.getByRole("button", { name, exact: true }).click();
  const choose = (page, value) => page.getByLabel("I compared the full code and it matches").selectOption(value);
  const payload = (page) => page.getByRole("textbox", { name: "Shareable payload" }).last().inputValue();
  const paste = async (page, input) => page.getByLabel("Paste the envelope").fill(input);
  for (const [page, alias] of [[a, "Blue"], [b, "Amber"]]) {
    await page.getByLabel("Public alias").fill(alias);
    await click(page, "Create local identity");
    await page.getByRole("heading", { name: alias }).waitFor();
    await click(page, "Intersection");
    assert.equal(await page.getByRole("button", { name:"Handshake sound" }).getAttribute("aria-pressed"),"false");
    await click(page, "Handshake sound");
    await page.getByRole("button", { name:"Handshake sound", pressed:true }).waitFor();
  }
  await click(a, "Create invitation");
  await paste(b, await payload(a));
  await click(b, "Accept invitation");
  await paste(a, await payload(b));
  await click(a, "Import response");
  assert.equal(await a.evaluate(() => window.__scoreStarts),0);
  assert.equal(await b.evaluate(() => window.__scoreStarts),0);
  const aCode = await a.locator("code").last().textContent();
  const bCode = await b.locator("code").last().textContent();
  assert.equal(aCode, bCode);
  await choose(a, "in-person");
  await click(a, "Confirm matching code");
  await a.getByRole("heading", { name: "Send your signed confirmation" }).waitFor();
  await paste(b, await payload(a));
  await choose(b, "trusted-remote");
  await click(b, "Verify and create receipt");
  await b.getByRole("heading", { name: "Send this receipt to finish on the other device" }).waitFor();
  await paste(a, await payload(b));
  await click(a, "Import receipt and finish");
  await a.getByText("HANDSHAKE COMPLETE — RELATIONSHIP ESTABLISHED", { exact: true }).waitFor();
  await a.getByText("Two identities. One verified relationship.", { exact:true }).waitFor();
  await b.getByText("Two identities. One verified relationship.", { exact:true }).waitFor();
  assert.equal(await a.evaluate(() => window.__scoreStarts),7);
  assert.equal(await b.evaluate(() => window.__scoreStarts),7);
  console.log(`Two isolated contexts completed handshake in ${Math.round(performance.now() - start)} ms including test interactions.`);

  await click(a, "Singularity");
  await click(a, "Mathematics Observatory");
  await a.getByLabel("Generator").selectOption("Clifford torus");
  await a.getByLabel("Projection").selectOption("stereographic");
  await a.getByLabel("Rotation plane").selectOption("zw");
  await click(a, "Restore canonical view");
  assert.equal(await a.getByLabel("Generator").inputValue(),"Tesseract");
  await click(a, "Transmission");
  await a.getByLabel("Message", { exact: true }).fill(sample);
  await click(a, "Encrypt locally");
  const wire = await payload(a);
  await a.getByRole("figure",{name:"Encrypted transmission ready"}).waitFor();
  await click(a, "Show QR");
  await a.getByRole("button", { name: "QR PNG" }).waitFor();
  await a.waitForFunction(() => document.querySelector('canvas[aria-label="Machine-readable QR code"]')?.width > 300);
  assert.ok(await a.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), "QR export must fit the mobile screen");
  const qrPath = join(temporary, "test-qr.png");
  try {
    const [download] = await Promise.all([a.waitForEvent("download"), click(a, "QR PNG")]);
    await download.saveAs(qrPath);
  } catch (error) {
    const status = await a.getByRole("status").allTextContents();
    throw new Error(`QR export produced no downloadable PNG. UI status ${JSON.stringify(status)}. Browser errors ${JSON.stringify(errors)}.`, { cause: error });
  }

  const artworkPath = join(temporary, "test-artwork.png");
  await a.getByText("Printable B$S artwork", { exact: true }).click();
  await a.getByLabel("Art style").selectOption("Hypercube Gate");
  const [artwork] = await Promise.all([
    a.waitForEvent("download"),
    click(a, "Artwork PNG with readable QR"),
  ]);
  await artwork.saveAs(artworkPath);

  await b.reload();
  await click(b, "Resonance");
  await click(b, "Open local reader");
  await click(b, "Start rear camera");
  await b.getByText("Camera unavailable.", { exact: false }).waitFor();
  await b.getByLabel("Upload a QR image or envelope").setInputFiles(qrPath);
  await b.getByRole("button", { name: "Open local reader", exact: true }).waitFor();
  assert.equal(await b.getByLabel("Paste the envelope").inputValue(), wire);
  await b.getByLabel("Paste the envelope").clear();
  await click(b, "Open local reader");
  await b.getByLabel("Upload a QR image or envelope").setInputFiles(artworkPath);
  await b.getByRole("button", { name: "Open local reader", exact: true }).waitFor();
  assert.equal(await b.getByLabel("Paste the envelope").inputValue(), wire);
  await click(b, "Authenticate and decrypt");
  await b.getByText(sample, { exact: true }).waitFor();
  await b.getByRole("figure",{name:"Authenticated transmission"}).waitFor();
  await click(b, "Clear plaintext");
  assert.equal(await b.getByText(sample, { exact: true }).count(), 0);
  await paste(b, wire);
  await click(b, "Authenticate and decrypt");
  await b.getByText("MESSAGE ALREADY PROCESSED", { exact: true }).waitFor();
  await b.getByRole("figure",{name:"Transmission rejected"}).waitFor();
  assert.equal(await b.getByText(sample, { exact: true }).count(),0);

  await android.setOffline(true);
  await a.getByLabel("Message", { exact: true }).fill("Offline test packet");
  await click(a, "Encrypt locally");
  await a.waitForFunction((previous) => {
    const output = document.querySelector('textarea[aria-label="Shareable payload"]');
    return output?.value && output.value !== previous;
  }, wire);
  await android.setOffline(false);

  const school = await classroom.newPage();
  const schoolResponse = await school.goto(base + "/schools/field/play/symbiosis");
  assert.doesNotMatch(schoolResponse.headers()["content-security-policy"], /wasm-unsafe-eval/);
  await school.getByRole("heading", { name: "Security Laboratory" }).waitFor();
  assert.equal(await school.getByRole("button", { name: "Create local identity" }).count(), 0);
  await school.getByText("Try encoding, authentication and tampering", { exact: true }).click();
  await click(school, "Try changing one bit");
  await school.getByText("Tampering rejected. The receiver displays zero plaintext.", { exact: true }).waitFor();
  const classroomDbs = await school.evaluate(() => indexedDB.databases());
  assert.ok(!classroomDbs.some((db) => db.name === "bss-symbiosis-v1"));
  assert.deepEqual(errors, []);
  assert.ok(consoleOutput.every((value) => !value.includes(sample) && !value.includes(wire)));
  assert.ok(outbound.every(({ url, body }) => ![sample, encodeURIComponent(sample), wire].some((value) => (url + body).includes(value))));
  assert.ok(outbound.every(({ url }) => new URL(url).origin === new URL(base).origin));
  const widths = await Promise.all([a, b].map((page) => page.evaluate(() => ({
    viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth,
  }))));
  assert.ok(widths.every(({ viewport, document }) => document <= viewport + 1), JSON.stringify(widths));
  console.log(`Conventional and artwork QR PNG round-trips, permission denial, reload, replay, local plaintext clearing, offline send, school isolation, and ${outbound.length} request checks passed.`);
  console.log(`Chromium ${browser.version()} with Pixel 7 and iPhone 13 viewport emulation. ${JSON.stringify(widths)}`);
} finally {
  await browser.close();
  await rm(temporary, { recursive: true, force: true });
}
