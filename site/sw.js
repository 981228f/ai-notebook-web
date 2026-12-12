const CACHE='ai-notebook-offline-1';
const STATIC=['./','./index.html','./icon.svg','./template.js','./install.js','./icon-192.png','./icon-512.png','./icon-180.png','./style.css','./notebook.js','./storage.js','./library.js','./kit.js','./words.js','./sync.js','./app.webmanifest'];
const allowed=new Set(STATIC.map(url=>new URL(url,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(
  caches.open(CACHE).then(cache=>cache.addAll(STATIC.map(url=>new Request(url,{cache:'reload'}))))
    .then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('ai-notebook-offline-')&&name!==CACHE)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!allowed.has(event.request.url))return;
  event.respondWith(caches.open(CACHE).then(async c=>(await c.match(event.request))||fetch(event.request)));
});
