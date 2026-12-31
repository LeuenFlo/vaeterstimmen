// Hält besuchte Kapitel offline bereit. Seiten: zuerst Netz. Schriften und Daten: zuerst Speicher, im Hintergrund erneuert.
const C='vs-4';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('vs-')&&n!=C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!='GET'||u.origin!=location.origin||!u.pathname.startsWith(new URL(registration.scope).pathname)||u.pathname.endsWith('.mp4'))return; // der Film bleibt draußen
  if(u.pathname.startsWith(new URL('bericht/',registration.scope).pathname))return e.respondWith(caches.open('bericht').then(c=>c.match(r.url)).then(a=>a||fetch(r))); // PDF aus dem Browser
  const netz=()=>fetch(r,{cache:'no-cache'}).then(a=>{if(a.ok){const k=a.clone();e.waitUntil(caches.open(C).then(c=>c.put(r,k)))}return a});
  const da=()=>caches.match(r,{ignoreSearch:!/\.(css|js)$/.test(u.pathname)});
  if(/\.(json|woff2|svg|png)$/.test(u.pathname))e.respondWith(da().then(a=>{const n=netz();if(a){e.waitUntil(n.catch(()=>{}));return a}return n}));
  else e.respondWith(netz().catch(()=>da().then(a=>a||Response.error())));
});
