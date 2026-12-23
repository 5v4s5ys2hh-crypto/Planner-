const V='bigplans-v44';
const CORE=['./','./index.html','./js/astro.js','./js/net.js','./js/motion.js','./js/safe.js','./js/cloud.js','./js/tarot.js','./js/money.js','./js/manifest.js','./js/sky.js','./js/coach.js','./js/chat.js','./js/chart.js','./js/vision.js','./js/themes.js','./js/welcome.js','./js/ipad.js','./js/aipick.js','./themes.css','./tarot-deck.js','./manifest.webmanifest','./glass/dist/glass.js','./glass/dist/glass.css','./fonts/crimson-pro.woff','./fonts/crimson-pro-italic.woff','./fonts/fira-sans-400.woff','./fonts/fira-sans-500.woff','./fonts/fira-sans-600.woff','./icons/icon-180.png','./icons/icon-192.png','./icons/icon-512.png'];
const PRE='bigplans-',KEEP=['bigplans-sched'],SEEN=null,SEENRE=/\/(slides|picbank)\//;
/* OPENING RULE: the app always opens from the copy saved on this phone, straight away. It never waits for the
   internet. (Asking the internet first left a black screen when the phone showed signal but nothing got through.)
   Updates arrive through this file: when V changes, the whole new version is saved first, and only then used.
   Pictures and fonts already on the phone are reused, so give a changed picture a new file name. */
const PAGE='./index.html',CODE=/\.(html|js|css|webmanifest)$/;
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(V),list=CORE.filter(x=>x!=='./');let i=0;
  const one=async u=>{
    let r=CODE.test(u)?null:await caches.match(u);
    if(!r)r=await fetch(CODE.test(u)?new Request(u+'?v='+encodeURIComponent(V),{cache:'reload'}):u);
    if(!r||!r.ok)throw new Error('could not save '+u);
    await c.put(u,r)};
  await Promise.all(Array.from({length:6},async()=>{while(i<list.length)await one(list[i++])}));
  /* The phone keeps the app as one page with all its code inside. Opening then needs a single read, so it can not
     come up half loaded (on a dead signal one of the separate files once failed and the app stayed empty). */
  try{let h=await(await c.match(PAGE)).text();
    for(const[tag,src]of[...h.matchAll(/<script src="([\w./-]+\.js)"><\/script>/g)]){const r=await c.match('./'+src);if(!r)continue;
      const js=(await r.text()).replace(/<\/script/gi,'<\\/script');if(/<!--[\s\S]*<script/i.test(js))continue;h=h.replace(tag,()=>'<script>\n'+js+'\n</scr'+'ipt>')}
    await c.put(PAGE,new Response(h,{headers:{'content-type':'text/html; charset=utf-8'}}))}catch(x){}
  await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys()){
    if(!k.startsWith(PRE)||k===V||KEEP.includes(k))continue;
    if(SEEN)try{const o=await caches.open(k),s=await caches.open(SEEN);for(const q of await o.keys())if(SEENRE.test(q.url)&&!(await s.match(q)))await s.put(q,await o.match(q))}catch(x){}
    await caches.delete(k)}
  await self.clients.claim()})())});
const NONET=()=>new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font:17px/1.5 -apple-system,sans-serif;margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px;background:#151512;color:#f3f1ea"><h1 style="font-size:22px">No internet right now</h1><p>Your data is safe on this phone. Connect once and the app will open again.</p><button onclick="location.reload()" style="font:600 17px -apple-system,sans-serif;padding:14px 22px;border:0;border-radius:999px">Try again</button>',{status:200,headers:{'content-type':'text/html;charset=utf-8'}});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),scope=new URL(self.registration.scope);
  if(u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return; // sign-ins, AI, cloud save and the other apps are left alone
  e.respondWith((async()=>{
    const c=await caches.open(V),home=r.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html');
    const m=home?await c.match(PAGE):(await c.match(r,{ignoreSearch:true})||await caches.match(r,{ignoreSearch:true}));
    if(m)return m;
    const net=fetch(r).then(res=>{if(SEEN&&res&&res.status===200&&SEENRE.test(u.pathname)){const cp=res.clone();caches.open(SEEN).then(s=>s.put(u.origin+u.pathname,cp)).catch(()=>{})}return res});
    if(r.mode!=='navigate')return net;
    return Promise.race([net.catch(NONET),new Promise(ok=>setTimeout(()=>ok(NONET()),20000))])})())});

// Push (empty payload from the worker): message chosen here by Riyadh time of day
const MSGS={
  1:[['Still up? 🌙','Close the shopping tabs. The cart will still be there tomorrow. Draw a card, then rest.']],
  4:[['Fajr is near 🌙','Pray, then pull your daily card. Start the day centred.']],
  6:[['How did you wake up? ☀️','Check in with yourself: rested, tired, or somewhere in between?']],
  8:[['Good morning Faisal ✨✨','Don’t forget to check me out before you start your day.']],
  10:[['How are you feeling so far?','Mid-morning check-in: any tension to unclench? Take one slow breath.']],
  11:[['Dhuhr is near','Pause, pray, then pull a card for your afternoon. 🔮']],
  13:[['Halfway through the day 💛','How’s your energy? Water, a snack, a stretch, then keep going.']],
  14:[['Back to your plan ✨','Pick one thing from your top 3 and give it 20 calm minutes.']],
  16:[['Maghrib is near','Pray first. Then ask the cards about tonight. 🔮']],
  18:[['Isha is near 🌙','Wrap up what you’re doing, then pray. The rest can wait.'],['You’re closer than you think 💪','Every small step today moves your big plans forward.']],
  19:[['How was your day, Faisal?','Good, rough or in between? Jot one line in your journal.']],
  20:[['You’ve got this 💪','Big plans are built one tick at a time. Open me and tick one thing.']],
  21:[['Money check 💸','Before you spend tonight: need it or want it? Sleep on it.']],
  23:[['Pause before you pay 🌙','Late-night buys feel better at night than in the morning. Wait until tomorrow.']]
};
const DEFAULT=['Small steps count ✨','Open me for today’s plan, habits and cards.'];
function pickMsg(now){
  const h=Math.round(now/3600000+3)%24,day=Math.floor((now+3*3600000)/86400000),L=MSGS[h];
  return L?L[day%L.length]:DEFAULT;
}
// Scheduled reminders: the planner writes the times into a cache; the Worker pushes at those times.
const MAN=[['A manifest moment ✨','Close your eyes for 60 seconds and feel your wish as if it already happened.'],['Who are you becoming? 🌱','Do one thing today the future you would do.'],['Gratitude check 💛','Name three things you’re grateful for, slowly.'],['Read your “I am” list','Say one line out loud and mean it.'],['Any signs today? 👀','Log one small win in Manifest. Proof builds belief.'],['Breathe and reset 🌬️','Five slow breaths. Then choose how you want to feel.'],['Script it ✍️','Write two lines about your goal as if it’s already done.'],['Today’s lesson is waiting','Open your coach for a two-minute practice.'],['Act as if 💫','How would the version of you who has it spend the next hour?'],['Small step, big plan','One tiny action toward your vision. Just one.']];
const SCHEDMSG={new:['New moon tonight 🌑','A fresh start. Set up to three intentions and plant a manifestation.'],full:['Full moon tonight 🌕','Celebrate what’s grown and write one thing you’re releasing.'],ch:['Your challenge this week ✦','Have you done it yet? Open Manifest and mark it done, or take one small step today.']};
const ALT={4:['Rise and shine soon 🌙','Pull your daily card when you’re up.'],11:['Midday check-in','How’s your energy? Water and a stretch.'],16:['Afternoon reset','Take a breath and look at your top 3.'],18:['One small step more ✨','Finish one thing from your top 3. Future you is already grateful.']};
async function sched(){try{const r=await caches.match(new URL('./__sched.json',self.registration.scope).href,{cacheName:'bigplans-sched'});return r?await r.json():null}catch(e){return null}}
async function shownSet(add){const c=await caches.open('bigplans-sched'),k=new URL('./__shown.json',self.registration.scope).href;let L=[];try{const r=await c.match(k);if(r)L=await r.json()}catch(e){}if(add!=null){L=L.filter(x=>x>Date.now()-864e5).concat([add]);await c.put(k,new Response(JSON.stringify(L)))}return L}
async function choose(now){const s=await sched(),list=(s&&s.list)||[],shown=await shownSet();
  const hit=list.filter(x=>Math.abs(x.t-now)<10*6e4&&!shown.includes(x.t)).sort((a,b)=>Math.abs(a.t-now)-Math.abs(b.t-now))[0];
  if(hit){await shownSet(hit.t);if(hit.k==='pray')return[hit.p+' in 10 minutes 🕌','Time to get ready to pray.'];if(hit.k==='man')return MAN[(hit.n||0)%MAN.length];return SCHEDMSG[hit.k]||DEFAULT}
  const h=Math.round(now/3600000+3)%24,fresh=s&&Date.now()-s.at<3*864e5&&list.some(x=>x.k==='pray');if(fresh&&ALT[h])return ALT[h];return pickMsg(now)}
self.addEventListener('push',e=>{
  e.waitUntil(choose(Date.now()).catch(()=>pickMsg(Date.now())).then(m=>self.registration.showNotification(m[0],{body:m[1],icon:'./icons/icon-192.png',badge:'./icons/icon-192.png',tag:'bigplans-'+Date.now(),data:{url:'./?tab=today'}})));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const u=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus'in c){c.navigate&&c.navigate(u);return c.focus()}}return self.clients.openWindow(u)}));
});
