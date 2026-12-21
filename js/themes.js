/* v30 themes: pick a look in Settings, or let it change by itself between a day look and a night look
   (night = from Maghrib to Fajr, Riyadh time). Classic keeps the old Auto / Light / Dark. */
const SKINS=[
 ['classic','Classic',null,'#eeecef','linear-gradient(170deg,#f6f4f7,#e9e6ec)','rgba(255,255,255,.7)','#c25f80'],
 ['sage','Sage Glow','light','#e7eee4','radial-gradient(70% 50% at 50% 0%,#fff,transparent 70%),linear-gradient(175deg,#f2f6ef,#c9dbc5)','rgba(255,255,255,.7)','#5f8a66'],
 ['desk','Clean Desk','light','#f4f5f8','linear-gradient(90deg,#1d2945 0 22%,#f4f5f8 22%)','#fff','#4a8be6'],
 ['becoming','Becoming','light','#f1dedd','linear-gradient(170deg,#f7e9e7,#e6c5c8)','rgba(255,249,247,.8)','#6c1a2e'],
 ['sunset','Sunset Night','dark','#0d0a0c','radial-gradient(90% 60% at 50% 110%,#f2785a,transparent 70%),linear-gradient(180deg,#0b090b,#2a1216)','linear-gradient(140deg,rgba(242,138,104,.5),rgba(120,80,200,.35))','#f28a68']];
if(!S.skin)S.skin='classic';
if(!S.design)S.design='match';
/* each look comes with its own design; the Design picker can override it */
const SKIN_DESIGN={classic:'glass',sage:'glass',desk:'clean',becoming:'paper',sunset:'glow'};
const DESIGNS=[['match','Match look'],['glass','Glass'],['clean','Clean'],['paper','Paper'],['glow','Glow']];
function curDesign(){return S.design&&S.design!=='match'?S.design:SKIN_DESIGN[curSkin()]||'glass'}
if(!S.skinPair||typeof S.skinPair!=='object')S.skinPair={on:false,day:'sage',night:'sunset'};
function skinNight(){try{const t=prayerTimes(TODAY),n=ryNow();return n>=t.maghrib||n<t.fajr}catch(e){const h=new Date().getHours();return h>=18||h<5}}
function curSkin(){const p=S.skinPair;return p&&p.on?(skinNight()?p.night:p.day):S.skin||'classic'}
const _applyTheme0=applyTheme;
applyTheme=function(){_applyTheme0();const h=document.documentElement,k=curSkin(),sk=SKINS.find(x=>x[0]===k)||SKINS[0];
 h.dataset.design=curDesign();if(sk[2]){h.dataset.skin=k;h.dataset.t=sk[2];h.classList.toggle('dark',sk[2]==='dark')}else delete h.dataset.skin;
 const m=document.querySelector('meta[name=theme-color]');if(m)m.content=sk[2]?sk[3]:(h.classList.contains('dark')?'#0d0c10':'#eeecef');
 try{localStorage.setItem('bp.skin',sk[2]?k+':'+sk[2]:'');localStorage.setItem('bp.design',h.dataset.design)}catch(e){}};
setInterval(()=>{if(S.skinPair&&S.skinPair.on&&document.documentElement.dataset.skin!==curSkin())applyTheme()},120000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.skinPair&&S.skinPair.on)applyTheme()});

function skinSwatch(x,on,act){return `<button class="skin${on?' on':''}" data-act="${act}" data-v="${x[0]}" aria-pressed="${on}"><span class="sw" style="background:${x[4]}"><i style="background:${x[5]}"></i><b style="background:${x[6]}"></b></span><span class="nm">${esc(x[1])}</span></button>`}
function designSwatch(d,on){const st={match:'background:conic-gradient(from 45deg,#cfe0c9,#fff,#f1dedd,#2a1216,#cfe0c9);border-radius:10px',glass:'background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.9);border-radius:12px;box-shadow:inset 0 1px 0 #fff,0 4px 10px rgba(0,0,0,.08)',
 clean:'background:#fff;border:1px solid rgba(0,0,0,.12);border-radius:5px',paper:'background:repeating-linear-gradient(#fffaf3 0 7px,#e8cfd3 7px 8px);border:1px solid rgba(108,26,46,.2);border-radius:3px;box-shadow:2px 2px 0 rgba(108,26,46,.12)',
 glow:'background:linear-gradient(140deg,#f28a68,#7850c8);border-radius:14px;box-shadow:0 0 12px rgba(242,138,104,.7)'}[d[0]];
 return `<button class="skin dsg${on?' on':''}" data-act="design" data-v="${d[0]}" aria-pressed="${on}"><span class="sw" style="background:var(--bg)"><i style="${st}"></i></span><span class="nm">${esc(d[1])}</span></button>`}
function lookBlock(){const p=S.skinPair;
 return `<span class="lbl">look</span><div class="skins">${SKINS.map(x=>skinSwatch(x,!p.on&&S.skin===x[0],'skin')).join('')}</div>
 <div class="seg" style="margin-top:10px"><button class="${p.on?'':'on'}" data-act="skinPairT" data-v="0">One look</button><button class="${p.on?'on':''}" data-act="skinPairT" data-v="1">Day &amp; night</button></div>${p.on?'<div class="help">Night look starts at Maghrib and ends at Fajr (Riyadh time).</div>':''}
 <span class="lbl">design</span><div class="skins">${DESIGNS.map(d=>designSwatch(d,(S.design||'match')===d[0])).join('')}</div><div class="help">“Match look” uses each look’s own design: Sage Glow is glass, Clean Desk is clean, Becoming is paper, Sunset Night glows.</div>
 ${p.on?`<span class="lbl">day look</span><div class="skins">${SKINS.map(x=>skinSwatch(x,p.day===x[0],'skinDay')).join('')}</div><span class="lbl">night look</span><div class="skins">${SKINS.map(x=>skinSwatch(x,p.night===x[0],'skinNight')).join('')}</div>`:''}`}
const _settingsT=settings;
settings=function(){let h=_settingsT();const i=h.indexOf('<span class="lbl">theme</span>');if(i<0)return h;
 const classic=!S.skinPair.on&&S.skin==='classic';
 return h.slice(0,i)+lookBlock()+(classic?'<span class="lbl">classic: auto / light / dark</span>':'')+h.slice(i+'<span class="lbl">theme</span>'.length).replace('<div class="seg">',classic?'<div class="seg">':'<div class="seg" style="display:none">')};
function skinRefresh(){save();applyTheme();const sh=$('sheet'),y=sh.querySelector('.sheet>div')?.scrollTop||0;sh.innerHTML=settings();const d=sh.querySelector('.sheet>div');if(d)d.scrollTop=y}
Object.assign(A,{
 design(v){S.design=v;skinRefresh()},
 skin(v){S.skin=v;S.skinPair.on=false;skinRefresh()},
 skinPairT(v){S.skinPair.on=v==='1';skinRefresh()},
 skinDay(v){S.skinPair.day=v;skinRefresh()},
 skinNight(v){S.skinPair.night=v;skinRefresh()}
});
