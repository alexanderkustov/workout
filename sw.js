---
layout: null
---
{%- capture build_version -%}{% include build-version.html %}{%- endcapture %}
'use strict';

// One immutable build snapshot. Never cache a different plan under this key.
const VERSION={{ build_version | strip | jsonify }};
const PREFIX='classic-physique-workout-';
const CACHE=PREFIX+VERSION;
const SCOPE=new URL(self.registration.scope);
const HOME=SCOPE.href;
const urlFor=relative=>new URL(relative,SCOPE).href;
const core=['./','workout.json','llms.txt','llms-full.txt','manifest.webmanifest','pwa.js'];
const files=[
{%- for file in site.static_files -%}
{%- assign relative = file.path | remove_first: "/" -%}
{%- assign root = relative | split: "/" | first -%}
{%- if root == "assets" or root == "viewer3d" -%}
{%- assign ext = file.extname | downcase -%}
{%- unless ext == ".mp4" or ext == ".webm" or ext == ".gif" -%}
{{ relative | jsonify }},
{%- endunless -%}
{%- endif -%}
{%- endfor %}
];
const PACK=[...new Set([...core,...files].map(urlFor))];
const ALLOWED=new Set(PACK);
const DYNAMIC=new Set(['workout.json','llms.txt','llms-full.txt'].map(urlFor));

async function packReady(cache){
  const keys=new Set((await cache.keys()).map(request=>request.url));
  return PACK.every(key=>keys.has(key));
}
async function snapshotMatches(cache){
  const html=await (await cache.match(HOME)).text();
  const plan=await (await cache.match(urlFor('workout.json'))).json();
  const llms=await (await cache.match(urlFor('llms.txt'))).text();
  const full=await (await cache.match(urlFor('llms-full.txt'))).text();
  return html.includes('name="workout-version" content="'+VERSION+'"')&&plan.version===VERSION&&llms.includes('Version: '+VERSION)&&full.includes('Version: '+VERSION);
}
async function installPack(){
  const existed=await caches.has(CACHE);
  const cache=await caches.open(CACHE);
  if(existed&&await packReady(cache)&&await snapshotMatches(cache))return;
  try {
    // Chunk requests; preserve the previous worker/cache if the new pack fails.
    for(let i=0;i<PACK.length;i+=6){
      await cache.addAll(PACK.slice(i,i+6).map(key=>new Request(key,{cache:'reload'})));
    }
    // Guard against a deployment/CDN race yielding mixed build versions.
    if(!await snapshotMatches(cache)){
      throw new Error('Workout build versions disagree; keeping the previous offline copy.');
    }
    if(!await packReady(cache))throw new Error('Incomplete offline pack');
  } catch(error){
    if(!existed)await caches.delete(CACHE);
    throw error;
  }
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{await installPack();await self.skipWaiting();})());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
    await self.clients.claim();
  })());
});

async function cached(key){
  return (await caches.open(CACHE)).match(key);
}
async function network(request, timeout=4500){
  const controller=new AbortController();
  const id=setTimeout(()=>controller.abort(),timeout);
  try {
    const response=await fetch(request,{cache:'no-cache',signal:controller.signal});
    if(!response.ok)throw new Error('HTTP '+response.status);
    return response;
  } finally {clearTimeout(id)}
}
async function navigation(request){
  try{return await network(request);}
  catch{
    const copy=await cached(HOME);
    if(!copy)return new Response('Offline. Open Workout online once to download the offline pack.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    const html=(await copy.text()).replace(/<html\s+lang="en">/i,'<html lang="en" data-saved-copy="true">');
    return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  }
}
async function currentData(request,key){
  try{return await network(request);}
  catch{return await cached(key)||Response.error();}
}
async function staticFile(request,key){
  // Files in the versioned pack are immutable for this worker. URL query
  // strings modify viewer state/cache-busters, not the static file itself.
  return await cached(key)||await network(request);
}
self.addEventListener('fetch',event=>{
  const request=event.request,u=new URL(request.url);
  if(request.method!=='GET'||u.origin!==SCOPE.origin||!u.pathname.startsWith(SCOPE.pathname))return;
  const relative=u.pathname.slice(SCOPE.pathname.length);
  const key=urlFor(relative);
  if(request.mode==='navigate'&&(relative===''||relative==='index.html')){
    event.respondWith(navigation(request));return;
  }
  if(DYNAMIC.has(key)||(relative==='pwa.js'&&u.searchParams.has('v')&&u.searchParams.get('v')!==VERSION)){
    event.respondWith(currentData(request,key));return;
  }
  if(!ALLOWED.has(key))return;
  if(request.headers.has('Range'))return;
  event.respondWith(staticFile(request,key));
});
self.addEventListener('message',event=>{
  if(event.data?.type!=='WORKOUT_CACHE_STATUS'||!event.ports[0])return;
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    event.ports[0].postMessage({version:VERSION,ready:await packReady(cache),files:PACK.length});
  })());
});
