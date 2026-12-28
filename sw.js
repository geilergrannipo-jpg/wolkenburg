// Wolkenburg ohne Internet: alles einmal laden, danach immer vom Gerät starten.
// Neue Versionen werden im Hintergrund komplett geholt und gelten beim nächsten Öffnen.
const C='wolkenburg-2a527c24',F=["./", "buehne.js", "daten.js", "fonts/grandstander-latin-600-normal.woff2", "fonts/grandstander-latin-800-normal.woff2", "fonts/nunito-latin-600-normal.woff2", "fonts/nunito-latin-800-normal.woff2", "icon-180.png", "icon-192.png", "icon-512.png", "kampf.js", "manifest.webmanifest", "modelle.js", "optik.js", "spiel.js", "three.min.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('wolkenburg-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.open(C).then(c=>(r.mode==='navigate'?c.match('./'):c.match(r,{ignoreSearch:true})).then(m=>m||fetch(r))))});
