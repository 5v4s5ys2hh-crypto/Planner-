/* Big Plans: lessons, the daily coach card, and reminders.
   Lessons are short, in our own words, and work offline. One is picked for each day.
   Reminders: one manifestation nudge a day at a random time inside your window, never in the
   15 minutes before or 30 minutes after a prayer; new and full moon nudges; and a heads-up 10 minutes
   before each prayer (Riyadh times, same as the prayer tracker). Your Worker sends an empty push at
   those times; the app's service worker decides the words, so nothing personal leaves the phone. */
const LESSONS={
 L:[
 ['basics','What manifesting really is','Manifesting is getting clear on what you want, holding it with real feeling, and then acting like the person who already has it. It isn’t wishing and waiting. Think of it as aiming your attention, emotions and choices in one direction, every day.','Write one sentence: “This year I am…” and finish it with what matters most.'],
 ['basics','Get specific','Vague wishes give vague results. “More money” is foggy; “earning 12,000 SAR a month doing work I enjoy” is a target your mind can work with. Specific doesn’t mean rigid: you can stay open about how it comes.','Pick one manifestation and rewrite it with a number, a date or a clear picture.'],
 ['basics','Know your why','The why is the fuel. When you know why you want something, such as freedom, security, pride or love, you can feel it now, and the feeling is what keeps you going on hard days.','Under one manifestation, write three “because…” lines.'],
 ['basics','Feel it before you see it','The core idea: don’t wait for the result to feel good. Feel the gratitude and joy of having it now. Your body starts to live in the future you want, and your choices follow that feeling.','Close your eyes for 60 seconds and feel the moment your wish comes true. What do you see, hear and feel?'],
 ['basics','Act as if','Ask: “How would the version of me who already has this act today?” Then do one of those things. Small actions in character are how a new identity becomes real.','Choose one thing your future self would do today, and do it before tonight.'],
 ['intention','Present tense intentions','Write intentions as if they’re already true: “I am confident in interviews” rather than “I want to be confident”. The present tense tells your mind this is who you are, not something far away.','Rewrite today’s intention in the present tense on the Manifest page.'],
 ['intention','Fewer, stronger intentions','Three clear intentions beat ten scattered ones. Energy follows focus. Pick what matters most this cycle and let the rest wait.','Look at your open manifestations. Pick your top three for this moon cycle.'],
 ['intention','Scripting','Scripting is writing a page from the future, in the past tense, as if it already happened: “I’m so grateful I got the offer. When I read the email I…”. The more feeling and detail, the more real it becomes.','Write five lines of scripting in Manifest › Practice.'],
 ['intention','Repeat it daily','Affirmations work through repetition plus feeling. Saying words you don’t feel can backfire; say them slowly and look for the part you can believe today.','Say today’s affirmation three times slowly. On the third, really feel it.'],
 ['intention','Use your vision board','A vision board works when you look at it with feeling, not when it sits in a drawer. Make it the first or last thing you see each day.','Open your vision board and spend one minute imagining being inside one picture.'],
 ['emotion','Gratitude first','Gratitude is the feeling of already having. That’s why it’s so powerful for manifesting: it puts you in the state of receiving before anything arrives.','Write three specific things you’re grateful for today, including one small one.'],
 ['emotion','From stress to elevated','Stress, fear and anger keep your body in survival mode, focused on threats. Gratitude, joy, love and inspiration open you up to possibility. You can’t always skip the hard feelings, but you can choose not to live there.','Next time you feel stressed, name it, take three slow breaths, and think of one thing you’re thankful for.'],
 ['emotion','Notice your triggers','Most of our day runs on habits: the same thoughts, the same reactions. Noticing a trigger, such as a person, an app or a time of day, is the first step to choosing a new response.','Today, notice one moment you react on autopilot. Just notice it, and write it down.'],
 ['emotion','Breathe to change state','Slow breathing is the fastest way to calm your body. Breathe in for 4, hold for 4, out for 6. A calmer body makes room for clearer thoughts and better feelings.','Do five slow breaths right now.'],
 ['emotion','Heart-focused breathing','Put a hand on your chest, breathe slowly as if through your heart, and bring up a feeling of love or gratitude. Holding that feeling for a few minutes is a simple daily practice.','Try it for two minutes today.'],
 ['meditation','Small and daily','A five-minute meditation every day does more than an hour once a month. Consistency trains your mind to settle, and your streak builds trust in yourself.','Do a 5-minute meditation with the timer in Manifest › Practice.'],
 ['meditation','Step out of the old you','In meditation, notice the familiar thoughts of the old self (worries, the to-do list, old stories) and gently let them pass. Each time you return to your breath, you practise not being run by them.','In your next meditation, count how many times you come back to the breath. Every return is a win.'],
 ['meditation','Rehearse your future','Athletes rehearse in their mind before they compete. Do the same: picture a day in your future life in detail, from morning to night, and feel it.','Spend three minutes picturing tomorrow going exactly how you want.'],
 ['meditation','Morning and night','Just after waking and just before sleep, your mind is relaxed and open. That’s the best time for affirmations, visualising and gratitude.','Tonight before sleep, picture one manifestation as done and feel it.'],
 ['meditation','Be patient with your mind','A wandering mind isn’t failure; it’s the exercise. Meditation is a skill that grows slowly. Be kind to yourself.','Meditate today without judging how it went.'],
 ['beliefs','Spot a limiting belief','A limiting belief is a quiet “I can’t”, “people like me don’t” or “it’s too late”. These run in the background and shape your choices. You can’t change one you haven’t noticed.','Finish the line: “The reason I don’t have it yet is…”. Look at what you wrote: is it a fact or a belief?'],
 ['beliefs','Rewrite the belief','Take a limiting belief and write a new one you can almost believe: “It’s too late” can become “I’m building it now, step by step”. Then collect proof for the new one.','Rewrite one belief and add it to your “I am” list.'],
 ['beliefs','Collect evidence','Your mind believes what it sees proof of. Every small sign or win you log in the evidence log is proof that things are moving, and belief grows from it.','Log one win today, however small.'],
 ['beliefs','You are worthy','Many people block what they want because, deep down, they don’t feel they deserve it. Your worth isn’t earned by results. You’re allowed to want good things.','Write: “I deserve ___ because I am ___.” and read it twice.'],
 ['beliefs','Envy as a signpost','When you envy someone, it shows you what you want. Turn the feeling into a note: “I want that too, and it’s possible for me.”','Think of someone you envy. What exactly do you want that they have? Add it as a manifestation if it matters.'],
 ['action','Inspired action','Inspired action is the step that feels right, sometimes exciting and sometimes scary, but clear. It’s different from forcing or panicking. Follow the nudges.','What’s one step that’s been nudging you? Take it this week.'],
 ['action','One step a day','Big things are built from small daily steps. One email, one page, one call. Tick one step for your vision every day.','Add one small step for a manifestation to today’s top 3.'],
 ['action','Let go of the how','Be clear on the what and the why, and flexible on the how. Things often arrive in ways you didn’t plan. Gripping the how creates stress and blocks other doors.','Write: “I’m open to this coming in ways I haven’t thought of.”'],
 ['action','Trust the timing','Some things take time to grow, like a seed under the ground. Keep watering: keep feeling, acting and noticing signs. Effort plus trust works better than effort plus worry.','Read your evidence log and notice how far you’ve already come.'],
 ['action','Intention, effort and trust','Set a clear intention, give your full effort, then let go and trust. If you pray, bring your intentions into your dua, then keep going. Doing your part and then letting go is a calm way to live.','After your next prayer, hold one intention in your heart for a moment.'],
 ['action','Celebrate small wins','Celebrating tells your mind “this works”, which builds belief and momentum. Don’t wait for the big result to feel proud.','Celebrate one thing today: tell someone, treat yourself, or write it down.'],
 ['moon','New moon intentions','The new moon is a traditional time for beginnings. Sit quietly, then write up to three intentions in the present tense. Start a manifestation for each in your journal.','At the next new moon, open Manifest › Reviews › New moon reset.'],
 ['moon','Full moon release','The full moon is a time to celebrate what’s grown and let go of what’s heavy: a fear, a habit, a grudge. Writing it down and choosing to release it creates space.','At the next full moon, add one thing to your release list.']],
 i(){const n=Math.floor(Date.parse(TODAY+'T00:00:00Z')/864e5);return n%LESSONS.L.length},
 today(){return LESSONS.L[LESSONS.i()]},
 open:null,
 view(){const L=LESSONS.L,r=(S.mf&&S.mf.read)||{},t=LESSONS.i();if(LESSONS.open!=null){const x=L[LESSONS.open];return`<button class="back" data-act="lessonOpen" data-v="">‹ All lessons</button><div class="card gold"><div class="lbl" style="margin:0">${x[0]}</div><h2 style="margin:4px 0 8px">${esc(x[1])}</h2><p style="line-height:1.6">${esc(x[2])}</p><div class="lbl" style="margin:12px 0 2px">Try it</div><p>${esc(x[3])}</p><div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn sm" data-act="lessonDone" data-v="${LESSONS.open}">${r[LESSONS.open]?'Practised ✓':'Mark as practised'}</button>${typeof CHAT!=='undefined'?`<button class="btn alt sm" data-act="chatLesson" data-v="${LESSONS.open}">Ask my coach about this</button>`:''}</div></div>`}
  const cats=[['basics','The basics'],['intention','Intention'],['emotion','Emotion'],['meditation','Meditation'],['beliefs','Beliefs'],['action','Action'],['moon','Moon']];
  return`<div class="help" style="margin-top:0">${Object.keys(r).length} of ${L.length} practised. Today’s lesson is marked ★.</div>`+cats.map(([k,l])=>`<h3>${l}</h3><div class="card">${L.map((x,i)=>x[0]===k?`<div class="tx" data-act="lessonOpen" data-v="${i}" style="cursor:pointer"><div class="sp">${i===t?'★ ':''}${esc(x[1])}</div><span class="help" style="margin:0">${r[i]?'✓':''}</span></div>`:'').join('')}</div>`).join('')}
};
const COACH={
 card(){const x=LESSONS.today(),mo=moonInfo(Date.now()).name,w=S.word?`Your word: <b>${esc(S.word)}</b>. `:'';
  return`<div class="card gl coach"><div class="row"><div class="lbl sp" style="margin:0">Your coach · today</div><span class="help" style="margin:0">${esc(mo)}</span></div><div style="font:italic 600 21px 'Crimson Pro';color:var(--accent);margin:4px 0">${esc(x[1])}</div><p style="margin:2px 0 6px">${esc(x[3])}</p><div class="help" style="margin:0 0 8px">${w}${esc(SKYX.PH[SKYX.phaseKey(mo)][2])}</div>
  <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="lessonToday">Read the lesson</button>${typeof CHAT!=='undefined'?'<button class="btn alt sm" data-act="chatOpen">Ask my coach</button>':''}</div></div>`}};
Object.assign(A,{
 lessonOpen(v){LESSONS.open=v===''||v==null?null:+v;MF.sub='learn';render()},
 lessonToday(){tab='manifest';plan=null;MF.sub='learn';LESSONS.open=LESSONS.i();render()},
 lessonDone(v){const m=MF.d();m.read=m.read||{};if(m.read[v])delete m.read[v];else m.read[v]=TODAY;save();render(1)}});

/* ---------------- reminders ---------------- */
const REM={
 cfg(){const r=S.rem=Object.assign({man:true,moon:true,pray:true,from:9,to:22},S.rem||{});return r},
 utc(date,min){return Date.parse(date+'T00:00:00Z')-RY.tz*36e5+min*6e4},
 busy(date){const t=prayerTimes(date);return PR.map(p=>[t[p[0]]-15,t[p[0]]+30])},
 free(date,min,B){return!B.some(([a,b])=>min>=a&&min<=b)},
 build(){const c=REM.cfg(),out=[],now=Date.now();
  for(let i=0;i<14;i++){const d=new Date(TODAY+'T12:00:00');d.setDate(d.getDate()+i);const date=ds(d),B=REM.busy(date),pt=prayerTimes(date);
   if(c.pray)PR.forEach(p=>out.push({t:REM.utc(date,pt[p[0]]-10),k:'pray',p:p[2]}));
   if(c.man){const ok=[];for(let m=c.from*60;m<=c.to*60;m+=5)if(REM.free(date,m,B))ok.push(m);if(ok.length)out.push({t:REM.utc(date,ok[hash('rem|'+date)%ok.length]),k:'man',n:hash('remmsg|'+date)})}
   if(c.moon){const e=skyEvents().find(x=>(x.k==='new'||x.k==='full')&&ds(new Date(x.t))===date);if(e){let m=20*60;while(!REM.free(date,m,B)&&m<23*60)m+=5;out.push({t:REM.utc(date,m),k:e.k})}}}
  return out.filter(x=>x.t>now).sort((a,b)=>a.t-b.t)},
 async sync(force){const u=PN.url();if(!u||!PN.on())return;const L=REM.build(),body=JSON.stringify(L),sig=body.slice(0,400)+body.length;
  try{const c=await caches.open('bigplans-sched');await c.put('./__sched.json',new Response(JSON.stringify({at:Date.now(),list:L}),{headers:{'content-type':'application/json'}}))}catch(e){}
  if(!force&&SAFE.ls('remsig')===sig&&Date.now()-(+SAFE.ls('remAt')||0)<6*36e5)return;
  try{const r=await fetch(u+'/sched/'+PN.tok(),{method:'PUT',headers:{'content-type':'text/plain'},body:JSON.stringify(L.map(x=>({t:x.t,k:x.k}))),credentials:'omit',referrerPolicy:'no-referrer'});if(r.ok){SAFE.ls('remsig',sig);SAFE.ls('remAt',String(Date.now()));SAFE.ls('remOk','1')}else SAFE.ls('remOk',null)}catch(e){}},
 settings(){if(!PN.on())return'';const c=REM.cfg(),h=n=>`${n%12||12}${n<12?' am':' pm'}`;
  return`<span class="lbl">Reminders</span><div class="help">Times avoid the 15 minutes before and 30 minutes after every prayer.</div>
  <label class="chk"><input type="checkbox" data-k="rem.pray" data-rr ${c.pray?'checked':''}> 10 minutes before each prayer</label>
  <label class="chk"><input type="checkbox" data-k="rem.man" data-rr ${c.man?'checked':''}> One manifestation reminder a day, at a random time</label>
  <div class="grid2" style="margin:4px 0 0 26px"><div><span class="lbl">not before</span><select data-k="rem.from" data-rr>${[6,7,8,9,10,11,12].map(n=>`<option value="${n}" ${c.from==n?'selected':''}>${h(n)}</option>`).join('')}</select></div><div><span class="lbl">not after</span><select data-k="rem.to" data-rr>${[18,19,20,21,22,23].map(n=>`<option value="${n}" ${c.to==n?'selected':''}>${h(n)}</option>`).join('')}</select></div></div>
  <label class="chk"><input type="checkbox" data-k="rem.moon" data-rr ${c.moon?'checked':''}> New moon and full moon</label>
  ${SAFE.ls('remOk')?'':'<div class="help">These start once you’ve pasted the new Worker code.</div>'}`}
};
setTimeout(()=>REM.sync(),3000);
document.addEventListener('change',e=>{if(e.target.dataset&&/^rem\./.test(e.target.dataset.k||''))setTimeout(()=>{S.rem.from=+S.rem.from;S.rem.to=+S.rem.to;save();REM.sync(true);try{$('sheet').innerHTML=settings()}catch(_){}},50)});
