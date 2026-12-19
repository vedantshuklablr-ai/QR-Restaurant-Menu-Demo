const CACHE='bistro-shell-v2';
const SHELL=['./','./index.html','./style.css','./app.js','./menu.json','./vendor/qrcode.js','./fonts/inter.woff2','./fonts/playfair.woff2'];
const PHOTOS=['s1','s2','s3','m1','m2','m3','m4','d1','d2','b1','b2','b3','t1','t2','t3'].map(id=>'./images/'+id+'.webp');
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);await cache.addAll(SHELL);
 await Promise.allSettled(PHOTOS.map(p=>cache.add(p)));await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('bistro-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){
  e.respondWith(fetch(e.request).catch(()=>caches.match('./index.html')));return;
 }
 const asset=/\/(images|fonts|vendor)\//.test(new URL(e.request.url).pathname);
 if(asset){
  e.respondWith((async()=>{const cached=await caches.match(e.request);if(cached)return cached;const r=await fetch(e.request);if(r.ok)(await caches.open(CACHE)).put(e.request,r.clone());return r;})());return;
 }
 e.respondWith(fetch(e.request).then(async r=>{if(r.ok)(await caches.open(CACHE)).put(e.request,r.clone());return r;}).catch(()=>caches.match(e.request)));
});
