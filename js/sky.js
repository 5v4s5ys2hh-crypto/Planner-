/* Big Plans: Sky page, explained in plain words.
   1. What's happening now: phase, how lit, growing or fading, which sign the Moon is in.
   2. What it means for me: the tradition for this phase and one thing to do (manifestation-friendly).
   3. What's next: countdowns to the next new and full moon and what each is for.
   4. Manifestation moon calendar for the next 30 days.
   5. Retrogrades: what they are, what each planet traditionally affects, do and avoid.
   All of this is tradition for reflection, not science or prediction. Calculated on the phone. */
const SKYX={
 PH:{'New Moon':['The Moon is between us and the Sun, so we can’t see it. A new cycle begins.','Beginnings. Plant seeds: set intentions and start fresh.','Write 1–3 intentions in the present tense and start a new manifestation.','intend'],
  'Waxing Crescent':['A thin sliver after sunset, growing every night.','Hope and first steps. Energy is building.','Take one small action toward each intention.','act'],
  'First Quarter':['Half lit and growing. The first test of the cycle.','Decisions and pushing through resistance.','When something feels stuck, choose and keep moving.','act'],
  'Waxing Gibbous':['More than half lit and still growing; nearly full.','Refining and adjusting. Keep the faith.','Polish what you started. Read your scripting and visualise it done.','act'],
  'Full Moon':['The whole face is lit; the Moon is opposite the Sun.','Peak energy, emotions run high. Harvest and clarity.','Celebrate wins, write what’s manifested, and release what’s holding you back.','release'],
  'Waning Gibbous':['Still bright, starting to shrink.','Gratitude and sharing what you’ve learned.','Write a long gratitude list. Notice the evidence you’ve collected.','rest'],
  'Last Quarter':['Half lit, shrinking.','Letting go, forgiving and clearing space.','Declutter one area or habit. Forgive something small.','rest'],
  'Waning Crescent':['A thin sliver before sunrise, almost gone.','Rest, reflection and surrender before the next cycle.','Rest and meditate. Get ready to set new intentions.','rest']},
 RX:{mercury:['communication, messages, tech, travel and contracts','Re-read before sending, back up your phone, reconnect with old friends, review plans.','Signing big contracts in a rush or buying new tech without checking.'],
  venus:['love, relationships, money and beauty','Reflect on what you value, revisit old projects, review your spending.','Big makeovers, impulse purchases, or rushing a new relationship.'],
  mars:['energy, drive, anger and action','Finish what you started, train steadily, rest more.','Starting fights or forcing big new launches.'],
  jupiter:['growth, luck, learning and beliefs','Inner growth, study, rethinking your big goals.','Overpromising or expecting fast outside growth.'],
  saturn:['responsibility, structure, career and discipline','Review commitments and fix weak foundations.','Avoiding duties that need attention.']},
 phaseKey(n){return SKYX.PH[n]?n:'Waxing Crescent'},
 cal(){const out=[],now=new Date(TODAY+'T12:00:00'),ev=skyEvents();for(let i=0;i<30;i++){const d=new Date(now);d.setDate(d.getDate()+i);const ms=d.getTime(),m=moonInfo(ms),k=ds(d),e=ev.find(x=>(x.k==='new'||x.k==='full')&&ds(new Date(x.t))===k);
  out.push(`<div class="mc ${SKYX.PH[SKYX.phaseKey(m.name)][3]}${e?' ev':''}" title="${k} · ${m.name}"><small>${d.toLocaleDateString('en-GB',{weekday:'narrow'})}</small>${moonSVG(m.f,22)}<b>${d.getDate()}</b>${e?`<i>${e.k==='new'?'New':'Full'}</i>`:''}</div>`)}return out.join('')},
 countdown(t){const days=Math.round((new Date(ds(new Date(t))+'T00:00:00')-new Date(TODAY+'T00:00:00'))/864e5);return days===0?'today':days===1?'tomorrow':'in '+days+' days'},
 view(){const now=Date.now(),m=moonInfo(now),pk=SKYX.phaseKey(m.name),P=SKYX.PH[pk],ms=ASTRO.sign('moon',now),nx=ASTRO.nextIngress('moon',now),wax=m.f<.5,age=Math.round(m.f*29.53*10)/10,
  nm=skyEvents().find(e=>e.k==='new'&&e.t>now),fm=skyEvents().find(e=>e.k==='full'&&e.t>now),rn=retroNow(),ev=skyEvents().filter(e=>e.t>now-864e5).slice(0,12),hist=Object.keys(S.tarot).sort().reverse().slice(0,10),
  fd=t=>fmt(t,{weekday:'short',day:'numeric',month:'short'})+' · '+new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  return`<h2>Sky</h2><p class="sub">Calculated on your phone · times in your local time</p>
  <details class="card"><summary style="font-weight:600;color:var(--accent)">How to read this page</summary><div class="help">The Moon goes from new to full and back in about 29.5 days. <b>Waxing</b> means it’s growing (more lit each night), <b>waning</b> means it’s shrinking. “% lit” is how much of the face we can see. The Moon also passes through all 12 zodiac signs each month, about 2½ days in each. The meanings here come from astrology and manifestation tradition: use them for reflection and planning, not as facts or predictions.</div></details>
  <h3>What’s happening now</h3><div class="card gold hero" style="text-align:center">${moonSVG(m.f,140)}<div style="font:italic 600 26px 'Crimson Pro';color:var(--accent)">${m.name}</div>
  <div class="sub">${Math.round(m.ill*100)}% lit · ${wax?'growing':'shrinking'} · day ${age} of 29.5</div><p style="margin:8px 0 0">${P[0]}</p>
  <div class="row" style="justify-content:center;gap:8px;margin-top:10px;flex-wrap:wrap"><span class="pill">Moon in ${ms.gly} ${ms.name}</span><span class="pill">until ${fd(nx)}</span></div></div>
  <h3>What it means for me</h3><div class="card"><div class="lbl" style="margin:0">The tradition</div><p style="margin:4px 0 10px">${P[1]}</p>${typeof CHART!=='undefined'&&CHART.today()?`<div class="lbl" style="margin:0">For you</div><p style="margin:4px 0 10px">${esc(CHART.today())}</p>`:''}<div class="lbl" style="margin:0">Manifest</div><p style="margin:4px 0 8px">${P[2]}</p><button class="btn sm" data-act="tab" data-v="manifest">Open Manifest</button></div>
  <h3>What’s next</h3><div class="card">${nm?`<div class="ev"><div class="d">● New</div><div class="sp"><b>${SKYX.countdown(nm.t)}</b> · ${fd(nm.t)}<div class="help" style="margin:2px 0 0">For setting intentions and starting new manifestations.</div></div></div>`:''}${fm?`<div class="ev"><div class="d">○ Full</div><div class="sp"><b>${SKYX.countdown(fm.t)}</b> · ${fd(fm.t)}<div class="help" style="margin:2px 0 0">For celebrating, gratitude and releasing what no longer fits.</div></div></div>`:''}</div>
  <h3>Manifestation moon calendar</h3><div class="card"><div class="mcal">${SKYX.cal()}</div>
  <div class="mkey"><span class="intend">Set intentions</span><span class="act">Take action</span><span class="release">Celebrate & release</span><span class="rest">Let go & rest</span></div></div>
  <h3>Retrogrades</h3><div class="card"><details><summary style="font-weight:600;color:var(--accent)">What is a retrograde?</summary><div class="help">From Earth, a planet sometimes looks like it’s moving backwards across the sky. It isn’t really; it’s like passing a slower car on the motorway. In astrology these stretches are a time to review, redo and reflect rather than start new things in that planet’s area of life.</div></details></div>
  ${rn.map(x=>{const R=SKYX.RX[x.p];return`<div class="card ${x.r?'gold':''}"><div class="row"><b style="font:italic 600 19px 'Crimson Pro'">${PL[x.p][0]}</b><span class="sp"></span>${x.r?`<span class="pill r">℞ retrograde until ${x.end?fmt(x.end):'—'}</span>`:`<span class="pill">moving forward${x.next?' · next ℞ '+fmt(x.next):''}</span>`}</div><div class="help" style="margin:4px 0 0">Rules ${R[0]}.</div>${x.r?`<div style="margin-top:6px"><b>Do:</b> ${R[1]}</div><div style="margin-top:4px"><b>Avoid:</b> ${R[2]}</div>`:''}</div>`}).join('')}
  <h3>Coming up</h3><div class="card">${ev.map(e=>`<div class="ev"><div class="d">${fmt(e.t)}</div><div class="sp">${e.k==='full'?'○':e.k==='new'?'●':e.k==='rs'?'℞':'→'} ${e.l}</div></div>`).join('')}</div>
  <h3>Tarot history</h3><div class="card">${hist.length?hist.map(k=>{const c=dailyCard(k),t=TC(c.i);return`<div class="ev"><div class="d">${fmt(parse(k))}</div><div class="sp">${esc(t.name)}${c.rev?' (reversed)':''}</div></div>`}).join('')+'<button class="btn alt sm" data-act="tarotHist" style="margin-top:8px">See all</button>':'<div class="empty">Pull your first card on the Today tab</div>'}</div>`}
};
vSky=function(){return SKYX.view()};
A.tarotHist=function(){tab='plan';plan='tarot';render()};
