/* LISA PDF offline helper (tablet/web copy). Keeps the app on the device so it opens with no internet.
   Only LISA's own files are kept; anything else, such as Tim's on/off list, always goes to the internet. */
const CACHE='lisa-pdf-3.16.4-b84676e8';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'];
// 2.4.0: the OCR engine (ocr/…, about 8 MB) is kept in its own store that survives new versions, so it is only
// downloaded again when the engine itself changes (OCRV). The fast engine and the words file are fetched in the
// background after install; the engine for older browsers (ocr-core.js) only when it is first used.
const OCRV='lisa-ocr-tess-5.1.1-a',OCRF=['ocr/lisa-ocr.js','ocr/ocr-core-simd.js','ocr/ocr-core.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith('lisa-pdf-')&&k!==CACHE)||(k.startsWith('lisa-ocr-')&&k!==OCRV)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
  caches.open(OCRV).then(async c=>{for(const f of OCRF.slice(0,2))if(!await c.match(f))await c.add(f).catch(()=>{})})});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.includes('/videos/'))return;   // 3.16.2: the how-to videos beside the tablet version are their own page
  const name=u.pathname.slice(u.pathname.lastIndexOf('/')+1)||'./';
  const oi=OCRF.findIndex(f=>u.pathname.endsWith('/'+f));
  if(oi>=0){e.respondWith(caches.open(OCRV).then(async c=>{const hit=await c.match(OCRF[oi]);if(hit)return hit;
    const res=await fetch(r);if(res.ok)c.put(OCRF[oi],res.clone());return res}));return}
  if(r.mode!=='navigate'&&!FILES.includes(name))return;  // anything else goes straight to the internet
  // the kept copy first (instant, works offline); a newer version is fetched in the background for next time
  e.respondWith(caches.open(CACHE).then(async c=>{
    const key=r.mode==='navigate'?'index.html':r;
    const hit=await c.match(key,{ignoreSearch:true});
    const net=fetch(r).then(res=>{if(res.ok&&r.mode!=='navigate')c.put(r,res.clone());return res}).catch(()=>null);
    return hit||(await net)||new Response('Offline',{status:503});
  }));
});
