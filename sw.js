const V='bigplans-v37';
const CORE=['./','./index.html','./js/astro.js','./js/safe.js','./js/cloud.js','./js/tarot.js','./js/money.js','./js/manifest.js','./js/sky.js','./js/coach.js','./js/chat.js','./js/chart.js','./js/vision.js','./js/themes.js','./js/welcome.js','./js/ipad.js','./js/aipick.js','./themes.css','./tarot-deck.js','./manifest.webmanifest','./glass/dist/glass.js','./glass/dist/glass.css','./fonts/crimson-pro.woff','./fonts/crimson-pro-italic.woff','./fonts/fira-sans-400.woff','./fonts/fira-sans-500.woff','./fonts/fira-sans-600.woff','./icons/icon-180.png','./icons/icon-192.png','./icons/icon-512.png'];
const OK_HOSTS=['fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('bigplans-')&&x!==V&&x!=='bigplans-sched').map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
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
const MSGS={
  1:[['Still up? 🌙','Close the shopping tabs. The cart will still be there tomorrow. Draw a card, then rest.']],
  4:[['Fajr is near 🌙','Pray, then pull your daily card. Start the day centred.']],
  6:[['How did you wake up? ☀️','Check in with yourself: rested, tired, or somewhere in between?']],
  8:[['Good morning Faisal ✨✨','Don’t forget to check me out before you start your day.']],
  10:[['How are you feeling so far?','Mid-morning check-in: any tension to unclench? Take one slow breath.']],
  11:[['Dhuhr is near','Pause, pray, then pull a card for your afternoon. 🔮']],
  13:[['Halfway through the day 💛','How’s your energy? Water, a snack, a stretch, then keep going.']],
  14:[['Exam time 📚','2 to 6 is your study window. One focused block, phone away.']],
  16:[['Maghrib is near','Pray first. Then ask the cards about tonight. 🔮']],
  18:[['Isha is near, one more block 📚','Finish one more topic, then pray. Future you is already grateful.'],['You’re closer than you think 💪','Every page you study today is a point on exam day.']],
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
const ALT={4:['Rise and shine soon 🌙','Pull your daily card when you’re up.'],11:['Midday check-in','How’s your energy? Water and a stretch.'],16:['Afternoon reset','Take a breath and look at your top 3.'],18:['One more block 📚','Finish one more topic. Future you is already grateful.']};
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
