const CACHE="forge-shell-v30-0";
const FILES=["./","./index.html","./styles.css","./app.js","./coach.js","./adaptive.js","./intelligence.js","./guides.js","./controls.js","./progress.js","./planner.js","./milestones.js","./performance.js","./training-tools.js","./coach-report.js","./forge-dialogs.js","./personalisation.js","./circuit-mode.js","./forge-upgrades.js","./forge-grouping.js","./cloud-auth.js","./oauth/consent.html","./oauth/consent.css","./oauth/consent.js","./manifest.webmanifest","./icon.svg"];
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
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 if(request.mode==="navigate"){
  event.respondWith(fetch(request).then(response=>{
   const copy=response.clone();
   caches.open(CACHE).then(cache=>cache.put("./index.html",copy));
   return response;
  }).catch(()=>caches.match("./index.html")));
  return;
 }
 event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
  if(response&&response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}
  return response;
 }).catch(()=>caches.match("./index.html"))));
});
