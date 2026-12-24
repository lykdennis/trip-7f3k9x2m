const C='palcall-map-v3';
const ASSETS=['./','index.html','data.js?v=3','map.webp?v=3','basemap.webp?v=3','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  // HTML / navigation: network-first so updates arrive on refresh; cache only as offline fallback
  if(req.mode==='navigate'||req.destination==='document'||url.pathname.endsWith('.html')||url.pathname.endsWith('/')){
    e.respondWith(fetch(req).then(r=>{
      const copy=r.clone();
      caches.open(C).then(c=>c.put('index.html',copy));
      return r;
    }).catch(()=>caches.match('index.html')));
    return;
  }
  // Static assets: stale-while-revalidate
  e.respondWith(caches.match(req).then(cached=>{
    const net=fetch(req).then(r=>{
      if(r&&r.ok){const copy=r.clone();caches.open(C).then(c=>c.put(req,copy));}
      return r;
    }).catch(()=>cached);
    return cached||net;
  }));
});
