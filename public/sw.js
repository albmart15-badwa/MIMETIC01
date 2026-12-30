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

// Push carries no message text or member information. Actual notices stay behind login.
self.addEventListener('push',event=>{
  event.waitUntil((async()=>{
    let unread=0;
    try{
      const response=await fetch('/api/notifications',{credentials:'include',cache:'no-store'});
      if(response.status===401||response.status===403)return;
      if(response.ok)unread=(await response.json()).unread||0;
    }catch{}
    await self.registration.showNotification('MIMETIC · Nueva transmisión',{
      body:unread>1?unread+' avisos sin leer. Abre MIMETIC para consultarlos.':'Abre MIMETIC para consultar tus avisos.',
      icon:'/icons/mimetic-192.png',badge:'/icons/mimetic-192.png',tag:'mimetic-communications',data:{path:'/?seccion=avisos'}
    });
  })());
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const client=tabs.find(c=>{const url=new URL(c.url);return url.origin===self.location.origin&&url.pathname==='/'&&!url.searchParams.has('perfil')&&!url.searchParams.has('vista')&&url.searchParams.get('seccion')!=='login'});
    if(client){client.postMessage({type:'mimetic-notifications'});await client.focus()}
    else await self.clients.openWindow('/?seccion=avisos');
  })());
});
