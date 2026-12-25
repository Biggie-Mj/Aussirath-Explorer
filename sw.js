const VERSION='aussirath-explorer-1.1.0',urls=['./','index.html','manifest.webmanifest','style.css','icon.svg','core.js','render.js','state.js','view.js','panel.js','app.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(cache=>cache.addAll(urls.map(url=>new Request(new URL(url,self.registration.scope),{cache:"reload"}))))).then(()=>self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('aussirath-explorer-')&&k!==VERSION).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&urls.some(u=>new URL(u,self.registration.scope).href===e.request.url))
 e.respondWith(caches.open(VERSION).then(cache=>cache.match(e.request)).then(resp=>resp||fetch(e.request)))
});
