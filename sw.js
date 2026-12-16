const V='bigplans-v10';
const CORE=['./','./index.html','./manifest.webmanifest','./glass/dist/glass.js','./glass/dist/glass.css','./fonts/crimson-pro.woff','./fonts/crimson-pro-italic.woff','./fonts/fira-sans-400.woff','./fonts/fira-sans-500.woff','./fonts/fira-sans-600.woff','./icons/icon-180.png','./icons/icon-192.png','./icons/icon-512.png'];
const OK_HOSTS=['fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==self.location.origin&&!OK_HOSTS.includes(u.hostname))return; // never cache Google sign-in or Drive calls
  e.respondWith(fetch(r).then(res=>{
    if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}
    return res;
  }).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('./index.html'):undefined))));
});
