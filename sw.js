// GitHub Pages scoped cache. Network-first workout so online visits use the current README.
const PREFIX='classic-physique-workout-';
const CACHE=PREFIX+'v1';
const HOME=new URL('./',self.registration.scope).href;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.add(new Request(HOME,{cache:'reload'}));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
    await self.clients.claim();
  })());
});
async function save(key,response){
  if(response.ok&&response.status===200)try{await (await caches.open(CACHE)).put(key,response.clone());}catch{}
  return response;
}
async function navigate(request){
  try{return await save(HOME,await fetch(request,{cache:'no-cache'}));}
  catch{
    const cached=await caches.match(HOME,{cacheName:CACHE});
    if(cached){
      let html=await cached.text();
      html=html.replace('<html lang="en">','<html lang="en" data-saved-copy="true">');
      return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}});
    }
    return new Response('Offline. Reconnect to load your workout.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }
}
async function asset(request){
  try{return await save(request,await fetch(request));}
  catch{return await caches.match(request,{cacheName:CACHE})||Response.error();}
}
self.addEventListener('fetch',event=>{
  const request=event.request,u=new URL(request.url),scope=new URL(HOME);
  if(request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
  // Do not cache partial media responses or interfere with looping video.
  if(request.headers.has('range')||request.destination==='video'||/\.mp4$/i.test(u.pathname))return;
  if(request.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html')){
    event.respondWith(navigate(request));return;
  }
  if(request.destination==='image'&&u.pathname.startsWith(scope.pathname+'assets/'))event.respondWith(asset(request));
});
