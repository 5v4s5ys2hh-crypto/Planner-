/* v31 welcome screen: shows when you open the app. It greets you for the time of day (Riyadh prayer times),
   reads yesterday's mood, lets you log today's mood with one tap, then gets out of the way.
   Everything is set in Settings → Welcome screen. */
const WDEF={on:true,every:'3h',name:'',ai:false,words:{low:'',mid:'',good:'',none:''}};
if(!S.welcome||typeof S.welcome!=='object')S.welcome=JSON.parse(JSON.stringify(WDEF));
for(const k in WDEF)if(S.welcome[k]===undefined)S.welcome[k]=JSON.parse(JSON.stringify(WDEF[k]));
if(!S.welcome.words||typeof S.welcome.words!=='object')S.welcome.words={...WDEF.words};
/* mood colours, low → great. Becoming rose is the app icon's palette; dark looks get brighter ones. */
const MOODPAL={rose:['#f7ecea','#e7b9bd','#c98591','#9a4a5c','#4e1626'],sunset:['#4a3a46','#7a4fd0','#e0526e','#f08a4c','#f6c37a'],
 sage:['#f6f9f3','#cfdfc8','#9fbf98','#6f9a6c','#3e6644'],desk:['#e6ecf6','#b9cff2','#7fa9ea','#4a8be6','#1d2945'],night:['#4a3940','#7d4a5c','#b0607a','#e08aa4','#f6c3d2']};
function moodPal(){const k=typeof curSkin==='function'?curSkin():'classic';return MOODPAL[k==='sunset'?'sunset':k==='sage'?'sage':k==='desk'?'desk':document.documentElement.classList.contains('dark')?'night':'rose']}

function wPeriod(){let t;try{t=prayerTimes(ds(new Date()))}catch(e){}const n=typeof ryNow==='function'?ryNow():new Date().getHours()*60;
 if(!t)return n<300?'night':n<720?'morning':n<1020?'afternoon':'evening';
 if(n<t.fajr)return'night';if(n<t.sunrise+30)return'fajr';if(n<t.dhuhr)return'morning';if(n<t.asr)return'afternoon';if(n<t.maghrib)return'late';if(n<t.isha+60)return'evening';return'night'}
const WGREET={fajr:['Fajr light','A quiet start. The day is yours.'],morning:['Good morning','Fresh page, clear head.'],afternoon:['Good afternoon','Halfway there. Keep the pace kind.'],
 late:['Late afternoon','Golden hour. Finish one thing well.'],evening:['Good evening','Slow down and look at what you did today.'],night:['Late night','Rest is part of the plan.']};
function wYesterday(){const d=new Date();d.setDate(d.getDate()-1);const x=S.days[ds(d)];return x?{mood:+x.mood||0,feel:x.feel||[],pri:x.pri||[]}:{mood:0,feel:[],pri:[]}}
function wGroup(m){return !m?'none':m<=2?'low':m===3?'mid':'good'}
const WWORDS={none:'New day, new page. Start wherever you are.',low:'Yesterday felt heavy. Go gently today: one small step is enough.',mid:'Yesterday was steady. Let’s make today a little brighter.',good:'Yesterday was a good day. Keep it going.'};
function wStep(g){const t=(day(ds(new Date())).pri||[]).find(p=>p.t&&!p.d);if(t)return(g==='low'?'One small step: ':'First up: ')+t.t;
 return g==='low'?'One small step: a glass of water and five slow breaths.':g==='good'?'Pick your top 3 and ride the wave.':'Pick your top 3 for today.'}
function wSquares(){let h='';for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=ds(d),m=S.days[k]&&+S.days[k].mood;h+=`<i title="${k}" style="background:${m?moodPal()[m-1]:'transparent'};${m?'':'border:1.5px dashed var(--line)'}${i===0?';outline:2px solid var(--accent);outline-offset:2px':''}"></i>`}return h}
function wHTML(){const p=wPeriod(),y=wYesterday(),g=wGroup(y.mood),W=S.welcome,nm=(W.name||'').trim(),[hi,sub]=WGREET[p];
 const msg=(W.words[g]||'').trim()||WWORDS[g],feel=y.feel&&y.feel.length?`<div class="wfeel">Yesterday you felt ${esc(y.feel.slice(0,2).join(' and ').toLowerCase())}.</div>`:'';
 const now=day(ds(new Date())).mood||0;
 return `<div class="wcard"><div class="wtime">${esc(sub)}</div><h1 class="whi">${esc(hi)}${nm?',<br>'+esc(nm):''}</h1>
 <div class="wsq" aria-label="Your last 7 days of mood">${wSquares()}</div>
 <p class="wmsg" id="wmsg">${esc(msg)}</p>${feel}<p class="wstep">${esc(wStep(g))}</p>
 <div class="wq">How are you feeling right now?</div><div class="wmoods">${MOODS.map((e,i)=>`<button class="${now===i+1?'on':''}" data-act="wMood" data-v="${i+1}" aria-label="Mood ${i+1} of 5">${e}</button>`).join('')}</div>
 <button class="wgo" data-act="wClose">${now?'Let’s go':'Skip for now'} →</button></div>`}
const WL={shown:false,
 due(){const W=S.welcome;if(!W||!W.on)return false;let last=0;try{last=+localStorage.getItem('bp.wlast')||0}catch(e){}const gap=Date.now()-last;
  return W.every==='open'?gap>5*60e3:W.every==='day'?new Date(last).toDateString()!==new Date().toDateString():gap>3*36e5},
 show(force){if(WL.shown||(!force&&!WL.due()))return;WL.shown=true;let el=$('welcome');if(!el){el=document.createElement('div');el.id='welcome';document.body.appendChild(el)}
  el.innerHTML=wHTML();el.className='on';document.documentElement.classList.add('wopen');try{localStorage.setItem('bp.wlast',String(Date.now()))}catch(e){}
  if(S.welcome.ai)WL.ai()},
 hide(){const el=$('welcome');if(!el)return;el.className='off';document.documentElement.classList.remove('wopen');setTimeout(()=>{el.className='';el.innerHTML='';WL.shown=false},420)},
 async ai(){const k='bp.wai.'+ds(new Date())+'.'+wPeriod();let t='';try{t=localStorage.getItem(k)||''}catch(e){}
  if(!t){if(typeof AIH==='undefined'||!PN.url()||navigator.onLine===false)return;const y=wYesterday();
   try{const j=await AIH.call('You write one warm, honest welcome line for a personal planner app. One sentence, max 22 words, no emojis, no quotes, no clichés like "you got this".',
    [{role:'user',content:`Time of day: ${wPeriod()} (Riyadh). Yesterday's mood: ${y.mood?y.mood+'/5':'not logged'}${y.feel.length?', felt '+y.feel.join(', '):''}. Write the line.`}],{max:80,timeout:9000,task:'welcome'});
    t=String(j.text||'').replace(/^["“]|["”]$/g,'').trim().slice(0,200);if(t)localStorage.setItem(k,t)}catch(e){return}}
  const m=$('wmsg');if(m&&t&&WL.shown)m.textContent=t}};
Object.assign(A,{
 wMood(v){const d=day(ds(new Date()));d.mood=+v;save();const el=$('welcome');if(el){el.querySelectorAll('.wmoods button').forEach((b,i)=>b.classList.toggle('on',i+1===+v));const sq=el.querySelector('.wsq');if(sq)sq.innerHTML=wSquares();const go=el.querySelector('.wgo');if(go)go.textContent='Let’s go →'}
  setTimeout(()=>{WL.hide();render(1)},650)},
 wClose(){WL.hide()},
 wPreview(){$('sheet').innerHTML='';setTimeout(()=>WL.show(true),250)},
 wOn(v){S.welcome.on=v==='1';skinRefresh()},
 wEvery(v){S.welcome.every=v;skinRefresh()},
 wAI(v){S.welcome.ai=v==='1';skinRefresh()}
});
function welcomeBlock(){const W=S.welcome,seg=(act,cur,opts)=>`<div class="seg">${opts.map(([v,l])=>`<button class="${cur===v?'on':''}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
 return `<span class="lbl">welcome screen</span>${seg('wOn',W.on?'1':'0',[['1','On'],['0','Off']])}
 ${W.on?`<span class="lbl">show it</span>${seg('wEvery',W.every,[['open','Every open'],['3h','After 3h away'],['day','Once a day']])}
 <span class="lbl">your name (optional)</span><input type="text" data-k="welcome.name" value="${esc(W.name||'')}" placeholder="e.g. Faisal" autocomplete="off">
 <span class="lbl">the line it says</span>${seg('wAI',W.ai?'1':'0',[['0','My words'],['1','AI writes it']])}${W.ai?'<div class="help">Uses your Worker. If it’s offline or busy, your words below show instead.</div>':''}
 <div class="help">Leave a box empty to use the built-in line.</div>
 ${[['none','No mood logged yesterday',WWORDS.none],['low','Yesterday felt low (1–2)',WWORDS.low],['mid','Yesterday was okay (3)',WWORDS.mid],['good','Yesterday was good (4–5)',WWORDS.good]].map(([k,l,ph])=>`<span class="lbl">${l}</span><textarea rows="2" data-k="welcome.words.${k}" placeholder="${esc(ph)}">${esc(W.words[k]||'')}</textarea>`).join('')}
 <button class="btn sm" data-act="wPreview" style="margin-top:10px">Preview the welcome screen</button>`:''}`}
const _settingsW=settings;
settings=function(){const h=_settingsW(),k='<span class="lbl">layout</span>',i=h.indexOf(k);return i<0?h:h.slice(0,i)+welcomeBlock()+h.slice(i)};
/* show on open, and when you come back to the app */
setTimeout(()=>WL.show(false),60);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)WL.show(false)});
