const C='boutique-v102';
const CDN=['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2','https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js','https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js','https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js'];
self.addEventListener('install',e=>{
  self.skipWaiting();
  // библиотеки кладём в кэш заранее; сбой одной не ломает установку
  e.waitUntil(caches.open(C).then(c=>Promise.all(CDN.concat(['./']).map(u=>c.add(u).catch(()=>{})))));
});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.hostname==='cdn.jsdelivr.net'){
    // библиотеки: сначала кэш (мгновенный запуск), при отсутствии — сеть с сохранением
    e.respondWith(caches.match(r.url).then(hit=>hit||fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(C).then(c=>c.put(r.url,cp)).catch(()=>{});}return res;})));
    return;
  }
  if(u.origin!==location.origin)return;
  // страница приложения: запрашиваем адрес с номером версии — так CDN Neocities и браузер не подсунут старую копию.
  // Ответ пересобираем: Safari не принимает от service worker ответ, прошедший через перенаправление.
  if(r.mode==='navigate'&&/\/(index\.html)?$/.test(u.pathname)){
    const clean=res=>res.redirected?res.blob().then(b=>new Response(b,{status:res.status,statusText:res.statusText,headers:res.headers})):res;
    e.respondWith(fetch('./?v='+C,{cache:'no-cache'}).then(clean).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put('./',cp)).catch(()=>{});return res;}return fetch(r).then(clean);})
      .catch(()=>caches.match('./').then(x=>x||fetch(r).then(clean))));
    return;
  }
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>res.redirected?res.blob().then(b=>new Response(b,{status:res.status,headers:res.headers})):res).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp)).catch(()=>{});return res;}).catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||(r.mode==='navigate'?(caches.match('./').then(x=>x||caches.match('index.html'))):undefined))));
});
