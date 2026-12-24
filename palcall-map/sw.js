const C='palcall-map-v5';
const ASSETS=["./", "index.html", "data.js?v=5", "map.webp?v=5", "basemap.webp?v=5", "maplibre-gl.js?v=5", "maplibre-gl.css?v=5", "manifest.webmanifest", "icon-192.png", "icon-512.png", "terrain/11/1811/800.png?v=5", "terrain/12/3622/1600.png?v=5", "terrain/12/3623/1600.png?v=5", "terrain/13/7245/3200.png?v=5", "terrain/13/7245/3201.png?v=5", "terrain/13/7246/3200.png?v=5", "terrain/13/7246/3201.png?v=5", "terrain/13/7247/3200.png?v=5", "terrain/13/7247/3201.png?v=5", "terrain/14/14491/6401.png?v=5", "terrain/14/14491/6402.png?v=5", "terrain/14/14492/6401.png?v=5", "terrain/14/14492/6402.png?v=5", "terrain/14/14493/6401.png?v=5", "terrain/14/14493/6402.png?v=5", "terrain/14/14494/6401.png?v=5", "terrain/14/14494/6402.png?v=5", "terrain/15/28983/12803.png?v=5", "terrain/15/28983/12804.png?v=5", "terrain/15/28983/12805.png?v=5", "terrain/15/28984/12803.png?v=5", "terrain/15/28984/12804.png?v=5", "terrain/15/28984/12805.png?v=5", "terrain/15/28985/12803.png?v=5", "terrain/15/28985/12804.png?v=5", "terrain/15/28985/12805.png?v=5", "terrain/15/28986/12803.png?v=5", "terrain/15/28986/12804.png?v=5", "terrain/15/28986/12805.png?v=5", "terrain/15/28987/12803.png?v=5", "terrain/15/28987/12804.png?v=5", "terrain/15/28987/12805.png?v=5", "terrain/15/28988/12803.png?v=5", "terrain/15/28988/12804.png?v=5", "terrain/15/28988/12805.png?v=5"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  if(req.mode==='navigate'||req.destination==='document'||url.pathname.endsWith('.html')||url.pathname.endsWith('/')){
    e.respondWith(fetch(req).then(r=>{
      const copy=r.clone();
      caches.open(C).then(c=>c.put('index.html',copy));
      return r;
    }).catch(()=>caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(cached=>{
    const net=fetch(req).then(r=>{
      if(r&&r.ok){const copy=r.clone();caches.open(C).then(c=>c.put(req,copy));}
      return r;
    }).catch(()=>cached);
    return cached||net;
  }));
});
