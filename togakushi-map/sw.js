const C='togakushi-map-v1';
const ASSETS=["./", "index.html", "data.js?v=1", "map.webp?v=1", "basemap.webp?v=1", "maplibre-gl.js?v=1", "maplibre-gl.css?v=1", "manifest.webmanifest", "icon-192.png", "icon-512.png", "terrain/11/1809/798.png?v=1", "terrain/11/1809/799.png?v=1", "terrain/12/3619/1597.png?v=1", "terrain/12/3619/1598.png?v=1", "terrain/13/7238/3195.png?v=1", "terrain/13/7238/3196.png?v=1", "terrain/13/7239/3195.png?v=1", "terrain/13/7239/3196.png?v=1", "terrain/14/14476/6390.png?v=1", "terrain/14/14476/6391.png?v=1", "terrain/14/14476/6392.png?v=1", "terrain/14/14477/6390.png?v=1", "terrain/14/14477/6391.png?v=1", "terrain/14/14477/6392.png?v=1", "terrain/14/14478/6390.png?v=1", "terrain/14/14478/6391.png?v=1", "terrain/14/14478/6392.png?v=1", "terrain/15/28952/12781.png?v=1", "terrain/15/28952/12782.png?v=1", "terrain/15/28952/12783.png?v=1", "terrain/15/28952/12784.png?v=1", "terrain/15/28953/12781.png?v=1", "terrain/15/28953/12782.png?v=1", "terrain/15/28953/12783.png?v=1", "terrain/15/28953/12784.png?v=1", "terrain/15/28954/12781.png?v=1", "terrain/15/28954/12782.png?v=1", "terrain/15/28954/12783.png?v=1", "terrain/15/28954/12784.png?v=1", "terrain/15/28955/12781.png?v=1", "terrain/15/28955/12782.png?v=1", "terrain/15/28955/12783.png?v=1", "terrain/15/28955/12784.png?v=1", "terrain/15/28956/12781.png?v=1", "terrain/15/28956/12782.png?v=1", "terrain/15/28956/12783.png?v=1", "terrain/15/28956/12784.png?v=1"];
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
