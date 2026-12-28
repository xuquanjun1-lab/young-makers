
const VERSION='live-offline-20261228-1';
const CACHE='YM_LIVE_'+VERSION;
const INDEX=new URL('index.html',self.location).href;
const ASSETS=["assets/2d921bc30e133e0f.webp", "assets/a0e2929f9050a150.webp", "assets/ed102878aa6ded7b.webp", "assets/fast/142255e460805188.webp", "assets/fast/235111aee6d414ba.webp", "assets/fast/2ce4b6882df89a2d.webp", "assets/fast/2e384a6dbab59cdc.webp", "assets/fast/46e48fb51dd018f7.webp", "assets/fast/61cd7a44baa5b31f.webp", "assets/fast/7a720570a789b475.webp", "assets/fast/7b0d750c9ead640f.webp", "assets/fast/849240edaab90217.webp", "assets/fast/9a4c2bc8cda5e299.webp", "assets/fast/a7b21755ccec3131.webp", "assets/fast/c380d9cd8513e70f.webp", "assets/fast/c398b5465ffb3d5b.webp", "assets/fast/c57db3014c93951a.webp", "assets/fast/c7555a065e50ba67.webp", "assets/fast/ccd8e54490ca49b7.webp", "assets/fast/cedc95c0f7d02ce8.webp", "assets/fast/d5c6a09882a6b90a.webp", "assets/fast/e3317a7b98e20b38.webp", "assets/fast/e90f9b6a4551c365.webp", "assets/fast/e941a4db0a5a99f9.webp", "assets/fast/edc410e72234aab4.webp", "assets/fast/f4023116db57721a.webp", "assets/fast/f4fcba873c20ad25.webp", "assets/fast/fab036f592ceb4cb.webp", "assets/fast/thumb-2d5b880746d93c17.webp", "assets/fast/thumb-3bbd54c38308b158.webp", "assets/fast/thumb-3f89c36686c2998c.webp", "assets/fast/thumb-3fac8e9c08dd6d30.webp", "assets/fast/thumb-4c47f846bc793fed.webp", "assets/fast/thumb-5e2f47f0f38edf89.webp", "assets/fast/thumb-75b98f4416acd608.webp", "assets/fast/thumb-7b7c548de805d7d3.webp", "assets/fast/thumb-7ea50385ea123ed6.webp", "assets/fast/thumb-8226ff35e64e9b6f.webp", "assets/fast/thumb-889a65dbc3ee1184.webp", "assets/fast/thumb-88bab1c04b07ba4e.webp", "assets/fast/thumb-92d7bb8e077a410b.webp", "assets/fast/thumb-92e2be582f85b80d.webp", "assets/fast/thumb-9c3ea3a132ff3a2a.webp", "assets/fast/thumb-9e9804284c39b747.webp", "assets/fast/thumb-a155fe94aa764b65.webp", "assets/fast/thumb-addac60edb713464.webp", "assets/fast/thumb-b65b3522b2436f68.webp", "assets/fast/thumb-b73b48a751453eba.webp", "assets/fast/thumb-c7ed1af120808526.webp", "assets/fast/thumb-ce48cc0ca7f8f2f1.webp", "assets/fast/thumb-d5262b881a1675b1.webp", "assets/fast/thumb-e3c6b73d61e9b66f.webp", "assets/fast/thumb-e449a0752cea8d5f.webp", "assets/fast/thumb-e57a3ebb215fee02.webp", "assets/fast/thumb-e9e5ceb168624c2d.webp", "assets/fast/thumb-f2c704d3ed31bc76.webp", "assets/fast/thumb-f8151e9dfe50ea4c.webp", "assets/fast/thumb-f968fd8783354da4.webp", "assets/fast/thumb-fe6ed5074fa0111c.webp", "assets/fast/thumb-ffce71fea896edd5.webp", "assets/parent-talk/page-01.webp", "assets/parent-talk/page-02.webp", "assets/parent-talk/page-03.webp", "assets/parent-talk/page-04.webp", "assets/parent-talk/page-05.webp", "assets/parent-talk/page-06.webp", "assets/parent-talk/page-07.webp", "assets/parent-talk/page-08.webp", "assets/parent-talk/page-09.webp", "assets/parent-talk/page-10.webp", "assets/parent-talk/page-11.webp", "assets/parent-talk/page-12.webp", "assets/parent-talk/page-13.webp", "assets/parent-talk/page-14.webp", "assets/parent-talk/page-15.webp", "assets/parent-talk/page-16.webp", "assets/parent-talk/page-17.webp", "assets/parent-talk/page-18.webp", "assets/parent-talk/page-19.webp", "assets/parent-talk/page-20.webp", "assets/parent-talk/page-21.webp", "assets/parent-talk/page-22.webp", "assets/parent-talk/page-23.webp", "assets/parent-talk/page-24.webp", "assets/parent-talk/page-25.webp", "assets/parent-talk/page-26.webp", "assets/parent-talk/page-27.webp", "assets/parent-talk/page-28.webp", "assets/parent-talk/page-29.webp", "assets/parent-talk/page-30.webp", "island.html", "lab.html"].map(path=>new URL(path,self.location).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const response=await fetch(INDEX+'?offline='+VERSION,{cache:'reload'});
 if(!response.ok)throw Error('Course page unavailable');
 await(await caches.open(CACHE)).put(INDEX,response);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||request.headers.has('range')||url.pathname.endsWith('.mp4'))return;
 const main=url.pathname===new URL('./',self.location).pathname||url.pathname===new URL(INDEX).pathname;
 if(main&&request.mode==='navigate'){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   const network=fetch(request).then(async response=>{if(!response.ok)throw Error('Page unavailable');await cache.put(INDEX,response.clone());return response;});
   const fallback=(await cache.match(INDEX));
   if(!fallback)return network;
   const update=network.catch(()=>null);event.waitUntil(update);
   return await Promise.race([network,new Promise(resolve=>setTimeout(()=>resolve(fallback),1800))]).catch(()=>fallback);
  })());return;
 }
 if(!ASSETS.includes(url.href))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),stored=await cache.match(request);
  if(stored)return stored;
  const response=await fetch(request);
  if(response.ok)await cache.put(request,response.clone());
  return response;
 })());
});
let preparing;
async function prepare(){
 const cache=await caches.open(CACHE);let cursor=0,completed=0,failed=0;
 const announce=async()=>{for(const client of await self.clients.matchAll())client.postMessage({type:'live-offline',completed,total:ASSETS.length,failed,ready:completed===ASSETS.length&&failed===0});};
 async function consume(){while(cursor<ASSETS.length){const url=ASSETS[cursor++];try{if(!await cache.match(url)){const response=await fetch(url,{priority:'low'});if(!response.ok)throw Error();await cache.put(url,response);}completed++;}catch{failed++;}await announce();}}
 await Promise.all([consume(),consume()]);await announce();
}
self.addEventListener('message',event=>{
 if(event.data?.type!=='prepare-live-offline')return;
 if(!preparing)preparing=prepare().finally(()=>{preparing=null});
 event.waitUntil(preparing);
});
