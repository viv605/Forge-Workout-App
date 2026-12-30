const CACHE="forge-shell-v30-2";
const FILES=["./","./index.html","./styles.css","./app.js","./coach.js","./adaptive.js","./intelligence.js","./guides.js","./controls.js","./progress.js","./planner.js","./milestones.js","./performance.js","./workout-finish.js","./training-tools.js","./coach-report.js","./forge-dialogs.js","./personalisation.js","./circuit-mode.js","./forge-upgrades.js","./forge-grouping.js","./cloud-auth.js","./sync-engine.js","./oauth/consent.html","./oauth/consent.css","./oauth/consent.js","./manifest.webmanifest","./icon.svg"];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(FILES);
  await self.skipWaiting();
 })());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith("forge-shell-")&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
// Only serve the installed shell. API, auth, external scripts and unknown
// routes always use the network. Never cache navigation tokens or API data.
const shell = new Set(FILES.map(path => new URL(path, self.registration.scope).href));
self.addEventListener("fetch", event => {
 const request = event.request;
 if (request.method !== "GET" || request.headers.has("authorization")) return;
 const url = new URL(request.url);
 url.search = "";
 url.hash = "";
 if (!shell.has(url.href)) return;
 event.respondWith(caches.open(CACHE).then(async cache => {
  const asset = await cache.match(url.href);
  return asset || fetch(request);
 }));
});
