/* Lets the family pages open without internet. Always uses the newest version when online. */
const C = "family-pages-v1";
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
const PAGES = ["./", "index.html", "medicine.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
const LIBS = ["firebase-app-compat.js", "firebase-auth-compat.js", "firebase-database-compat.js"].map(f => FB + f);
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(async c => {
    await c.addAll(PAGES);
    await Promise.all(LIBS.map(u => fetch(u, { mode: "no-cors" }).then(r => c.put(u, r)).catch(() => {})));
  }));
});
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("family-pages-") && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  const mine = u.origin === location.origin && u.pathname.startsWith(new URL("./", location).pathname);
  if (e.request.method !== "GET" || !(mine || LIBS.includes(u.href))) return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    const net = fetch(e.request).then(r => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()); return r; });
    net.catch(() => {});
    try { return await Promise.race([net, new Promise((_, no) => setTimeout(no, 5000))]); }
    catch (err) { return (await c.match(e.request, { ignoreSearch: true })) || net; }
  })());
});
