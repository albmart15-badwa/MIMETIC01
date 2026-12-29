// MIMETIC: offline screen only. Member data and authenticated requests always stay on the network.
const CACHE='mimetic-offline-v1';
const OFFLINE='/offline.html';
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.add(new Request(OFFLINE,{cache:'reload'}))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('mimetic-offline-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||request.mode!=='navigate')return;
  const url=new URL(request.url);
  // Only actual app documents, never API, media, asset, or third-party requests.
  if(url.origin!==self.location.origin||!['/','/index.html'].includes(url.pathname))return;
  event.respondWith(fetch(request).catch(async()=>{
    const cache=await caches.open(CACHE);
    return (await cache.match(OFFLINE))||new Response('MIMETIC · Sin conexión. Vuelve a intentarlo.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
  }));
});
