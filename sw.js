const PAGE_CACHE='trip-page-v1'; const TILE_CACHE='trip-tiles-v1'; const MAX_TILES=800;
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(clients.claim())});
async function trimTiles(){const c=await caches.open(TILE_CACHE);const k=await c.keys();if(k.length>MAX_TILES){for(const r of k.slice(0,k.length-MAX_TILES))await c.delete(r)}}
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(u.hostname==='tile.googleapis.com'){
   const m=u.pathname.match(/\/2dtiles\/(\d+)\/(\d+)\/(\d+)/);
   const key=m?`https://tile.googleapis.com/v1/2dtiles/${m[1]}/${m[2]}/${m[3]}`:e.request.url;
   e.respondWith((async()=>{const c=await caches.open(TILE_CACHE);const hit=await c.match(key);if(hit)return hit;const r=await fetch(e.request);if(r.ok||r.type==='opaque'){c.put(key,r.clone()).then(trimTiles)}return r})());
   return;
 }
 if(e.request.mode==='navigate'||u.origin===location.origin){
   e.respondWith((async()=>{try{const r=await fetch(e.request,{cache:'no-cache'});const c=await caches.open(PAGE_CACHE);c.put(e.request,r.clone());return r}catch(err){const hit=await caches.match(e.request);if(hit)return hit;const idx=await caches.match('./index.html')||await caches.match('./');if(idx)return idx;throw err}})());
 }
});
