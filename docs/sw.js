const scope = self.registration.scope;
const prefix = 'beachvolley:' + scope + ':';
const cacheName = prefix + 'v-dev';
const shell = ['index.html','app.mjs','overview.mjs','king.mjs','modes/crown.svg','modes.mjs','manual.mjs','modes/double.png','modes/elimination.png','modes/monster.png','modes/robin.png','modes/rounds.png','modes/standing.png','modes/eliminated.svg','modes/swiss.png','modes/whist.png','engine.mjs','legacy.mjs','draws.mjs','shuffle.mjs','bracket.mjs','whist.mjs','style.css','app.webmanifest','icon-192.png','icon-512.png'];
const urls = shell.map(asset => new URL(asset,scope).href);
self.addEventListener('install',event => event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(key=>key.startsWith(prefix)&&key!==cacheName).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=request.mode==='navigate' && request.url.startsWith(scope) ? urls[0] : request.url;
  if(urls.includes(url))event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(url))||fetch(request)));
});
