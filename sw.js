// Makes the second visit fast: files whose address carries a version (?v=N) never change, so they are kept on the device and
// used straight away. Pages, version.json, videos and the case studies' own files always go to the network as normal.
const STORE = "sijo-files-1";
const keep = (u) => u.origin === location.origin && u.searchParams.has("v") && !/^\/work\//.test(u.pathname) && /\.(js|css|webp|jpe?g|png|svg|glb|woff2)$/.test(u.pathname);
async function save(req, res) {
  const c = await caches.open(STORE), u = new URL(req.url);
  for (const k of await c.keys()) { const o = new URL(k.url); if (o.pathname === u.pathname && o.search !== u.search) await c.delete(k); }   // the older version goes
  await c.put(req.url, res);
}
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const q = e.request; if (q.method !== "GET" || q.headers.has("range") || !keep(new URL(q.url))) return;
  e.respondWith(caches.open(STORE).then((c) => c.match(q.url)).catch(() => null).then((hit) => hit || fetch(q).then((r) => {
    if (r.ok && r.status === 200 && r.type === "basic") { const copy = r.clone(); e.waitUntil(save(q, copy).catch(() => {})); }
    return r;
  })));
});
// the first visit loads before this file is active: the page sends the list of what it used, and it is copied from the browser's cache
self.addEventListener("message", (e) => { if (!Array.isArray(e.data)) return;
  e.waitUntil((async () => { const c = await caches.open(STORE); for (const u of e.data) try { if (keep(new URL(u)) && !(await c.match(u))) { const r = await fetch(u); if (r.ok && r.status === 200) await save(new Request(u), r); } } catch (_) {} })()); });
