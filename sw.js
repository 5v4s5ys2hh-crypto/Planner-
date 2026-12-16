const V='bigplans-v11';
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

// Push (empty payload from the worker): message chosen here by Riyadh time of day
self.addEventListener('push',e=>{
  const h=(new Date().getUTCHours()+3)%24,m=h<12?['Good morning','Plan your day: your top 3 and habits are waiting.']:h<18?['Afternoon check-in','Tick off your habits and prayers.']:['Evening','Close the day: journal a few lines.'];
  e.waitUntil(self.registration.showNotification(m[0],{body:m[1],icon:'./icons/icon-192.png',badge:'./icons/icon-192.png',tag:'bigplans',data:{url:'./?tab=today'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const u=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus'in c){c.navigate&&c.navigate(u);return c.focus()}}return self.clients.openWindow(u)}));
});
