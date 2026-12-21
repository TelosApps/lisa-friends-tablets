/* LISA PDF offline helper (tablet/web copy). Keeps the app on the device so it opens with no internet.
   Only LISA's own files are kept; anything else, such as Tim's on/off list, always goes to the internet. */
const CACHE='lisa-pdf-2.2.1-655fdbaa';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('lisa-pdf-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  const name=u.pathname.slice(u.pathname.lastIndexOf('/')+1)||'./';
  if(r.mode!=='navigate'&&!FILES.includes(name))return;  // anything else goes straight to the internet
  // the kept copy first (instant, works offline); a newer version is fetched in the background for next time
  e.respondWith(caches.open(CACHE).then(async c=>{
    const key=r.mode==='navigate'?'index.html':r;
    const hit=await c.match(key,{ignoreSearch:true});
    const net=fetch(r).then(res=>{if(res.ok&&r.mode!=='navigate')c.put(r,res.clone());return res}).catch(()=>null);
    return hit||(await net)||new Response('Offline',{status:503});
  }));
});
