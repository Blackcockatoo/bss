// Separate from Field Pack. Only a live, authorised /pet client can warm a shell.
// No saved state, RSC, API responses, query strings on navigations or redirects.
export const consumerWorker = String.raw`
const PET_CACHE = "meta-pet-consumer-v1";
const PET = absolute("/pet");
const petAsset = url => url.origin === self.location.origin &&
  url.pathname.startsWith("/_next/static/") && /\.(css|js|woff2?)$/.test(url.pathname);
let generation = 0;
let warming;
function revokePet() {
  generation++;
  return caches.delete(PET_CACHE);
}
async function permitted() {
  if (!self.cookieStore || /(^|\.)metapet\.school\.?$/i.test(self.location.hostname)) return false;
  const field = await self.cookieStore.get("metapet-field-ui");
  return !field && (await self.cookieStore.get("metapet-pet-window"))?.value === "open";
}
async function preparePet(assets) {
  const ticket = generation;
  const page = await fetch(PET, { cache:"no-store", redirect:"error", headers:{"X-Pet-Shell":"warm"} });
  if (!page.ok || page.url !== PET || page.headers.get("X-Pet-Shell") !== "consumer" ||
      !page.headers.get("content-type")?.includes("text/html") || !(await permitted())) return;
  const html = await page.clone().text();
  const urls = new Set();
  for (const path of [...discoverAssets(html,PET), ...assets.slice(0,160)]) {
    const url = new URL(path,PET);
    if (petAsset(url)) urls.add(url.href);
  }
  if (!urls.size || urls.size > 240 || ticket !== generation) return;
  const cache = await caches.open(PET_CACHE);
  // Publish HTML last. Failed installation cannot replace a functioning shell.
  const queue = [...urls];
  const added = [];
  let published = false;
  try {
    while (queue.length && ticket === generation) {
      // Wait for every sibling before cleanup. An early rejection can otherwise
      // leave a late cache.put behind even after a new warm-up starts.
      const batch = await Promise.allSettled(queue.splice(0,8).map(async url => {
        if (await cache.match(url)) return;
        const response = await fetch(url,{redirect:"error"});
        if (!response.ok || response.headers.get("content-type")?.includes("html")) throw Error("Asset missing");
        await cache.put(url,response);
        added.push(url);
      }));
      const failure = batch.find(item => item.status === "rejected");
      if (failure) throw failure.reason;
    }
    if (!(await permitted()) || ticket !== generation) return;
    await cache.put(PET,page);
    published = true;
  } finally {
    if (!published) await Promise.allSettled(added.map(url => cache.delete(url)));
  }
  for (const key of await cache.keys()) {
    if (key.url !== PET && !urls.has(key.url)) await cache.delete(key);
  }
}
async function petNavigation(event) {
  try {
    const response = (await event.preloadResponse) || await fetch(event.request);
    if (!response.ok || response.redirected || response.url !== PET) await revokePet().catch(()=>{});
    return response;
  } catch {
    const unavailable = new Response("Reconnect to open MetaPet.", {status:503});
    try {
      const ticket = generation;
      if (!(await permitted())) return unavailable;
      const page = await (await caches.open(PET_CACHE)).match(PET,{ignoreVary:true});
      if (!page) return unavailable;
      const headers = new Headers(page.headers);
      const policy = headers.get("Content-Security-Policy") || "";
      const nonce = policy.match(/'nonce-([^']+)'/)?.[1];
      if (!nonce) return unavailable;
      const fresh = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
      const html = (await page.text()).replaceAll(nonce,fresh);
      headers.set("Content-Security-Policy",policy.replaceAll(nonce,fresh));
      for (const h of ["content-length","content-encoding","etag"]) headers.delete(h);
      if (!(await permitted()) || ticket !== generation) return unavailable;
      return new Response(html,{headers});
    } catch { return unavailable; }
  }
}
self.addEventListener("message", event => {
  if (event.data?.type !== "PREPARE_PET" || !Array.isArray(event.data.assets) ||
      !event.source?.url || new URL(event.source.url).pathname !== "/pet" || !self.cookieStore) return;
  warming ??= preparePet(event.data.assets).catch(()=>{}).finally(()=>{warming=undefined;});
  event.waitUntil(warming);
});
`;
