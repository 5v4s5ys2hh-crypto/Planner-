/* Cloud save to your own Cloudflare Worker.
   Automatic: saves by itself about 10 seconds after you stop changing things (at most once a minute
   while you keep going) and when you leave the app. No Google sign-in, no pop-ups.
   Safe: a copy with clearly less in it, or an older copy from another phone, never overwrites the
   cloud without asking. The Worker also keeps an end-of-day copy for 31 days.
   Each app has its own Worker, its own storage and its own restore code. Nothing is shared between apps.
   Needs window.CS_CFG = {name, url(), setUrl(v), data(), home, ar()} set before this file loads. */
const CS={
 cfg:window.CS_CFG,
 tx(en,ar){try{return CS.cfg.ar()&&ar?ar:en}catch(e){return en}},
 code(){let c=SAFE.ls('cscode');if(!/^[a-f0-9]{24}$/.test(c||'')){c=[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('');SAFE.ls('cscode',c)}return c},
 url(){try{return String(CS.cfg.url()||'').trim().replace(/\/+$/,'')}catch(e){return''}},
 on(){return!!CS.url()},
 ok(){return CS.on()&&!!SAFE.ls('csat')},
 t:0,first:0,tries:0,rt:0,last:'',busy:false,again:false,conflict:null,err:'',
 seen(){return+(SAFE.ls('csseen')||0)},
 refresh(){try{if(typeof tab!=='undefined'&&tab===CS.cfg.home)render(1)}catch(e){}const m=document.getElementById('csmsg');if(m)m.textContent=CS.line()},
 sched(){if(!CS.on())return;const now=Date.now();if(!CS.first)CS.first=now;clearTimeout(CS.t);CS.t=setTimeout(CS.flush,Math.max(0,Math.min(10000,CS.first+60000-now)))},
 flush(){clearTimeout(CS.t);CS.t=0;CS.first=0;return CS.push(false).catch(()=>{})},
 async push(force,manual){
  if(!CS.on()){if(manual)SAFE.toast(CS.tx('Add your Worker link first','أضف رابط الـ Worker أول'),'error');return}
  if(navigator.onLine===false){CS.err=CS.tx('offline: it will save when you are back online','بدون نت: بينحفظ أول ما يرجع النت');CS.refresh();return}
  const data=CS.cfg.data(),body=JSON.stringify(data);
  if(!force&&body===CS.last){if(manual)SAFE.toast(CS.tx('Already saved ✓','محفوظ ✓'),'success');return}
  if(!force&&SAFE.empty(data)){if(manual)SAFE.toast(CS.tx('Nothing to save yet, so the cloud copy was left as it is.','ما فيه شي ينحفظ للحين، فالنسخة اللي في السحابة ما تغيرت.'),'info');return}
  if(CS.busy){CS.again=true;return}CS.busy=true;
  try{const sc=SAFE.score(SAFE.counts(data)),hide=document.visibilityState==='hidden';
   const r=await fetch(CS.url()+'/save/'+CS.code()+'?score='+sc+'&dev='+encodeURIComponent(SAFE.dev())+'&seen='+CS.seen()+(force?'&force=1':''),{method:'PUT',body,keepalive:hide&&body.length<60000});
   if(r.status===409){const j=await r.json().catch(()=>({}));CS.conflict={other:j.error==='other'};CS.err='';CS.refresh();return}
   if(r.status===404||r.status===405)throw new Error(CS.tx('your Worker needs the new code (Settings, Help and repair)','الـ Worker يحتاج الكود الجديد (الخطوات في الشات)'));
   if(r.status===413)throw new Error(CS.tx('too big for the cloud. Save a backup file instead','كبير على السحابة. احفظ ملف نسخة بداله'));
   if(!r.ok)throw new Error(CS.tx('your Worker said ','الـ Worker رد بـ ')+r.status);
   const j=await r.json();CS.last=body;CS.err='';CS.tries=0;CS.conflict=null;SAFE.ls('csseen',String(j.at));SAFE.ls('csat',String(j.at));
   if(manual)SAFE.toast(CS.tx('Saved to the cloud ✓','انحفظ في السحابة ✓'),'success');CS.refresh()}
  catch(e){CS.err=(e&&e.message)||'failed';CS.again=false;CS.tries=Math.min(10,CS.tries+1);clearTimeout(CS.rt);CS.rt=setTimeout(()=>CS.sched(),CS.tries*30000);if(manual)SAFE.toast(CS.tx('Could not save: ','ما قدرنا نحفظ: ')+CS.err,'error');CS.refresh()}
  finally{CS.busy=false;if(CS.again){CS.again=false;CS.sched()}}},
 async get(code,day){const r=await fetch(CS.url()+'/save/'+code+(day?'/day/'+day:''),{cache:'no-store'});
  if(r.status===404){let j={};try{j=await r.json()}catch(e){}throw new Error(j.error==='none'?CS.tx('no cloud copy for that code yet','ما فيه نسخة بهالكود للحين'):CS.tx('your Worker needs the new code (Settings, Help and repair)','الـ Worker يحتاج الكود الجديد'))}
  if(!r.ok)throw new Error(CS.tx('your Worker said ','الـ Worker رد بـ ')+r.status);return r.json()},
 /* Opens a cloud copy in the app's own "check before restoring" screen: merge (nothing lost) or replace, with undo. */
 async load(code,day){if(!CS.on())throw new Error(CS.tx('Add your Worker link first','أضف رابط الـ Worker أول'));
  code=String(code||CS.code()).trim().toLowerCase();if(!/^[a-f0-9]{24}$/.test(code))throw new Error(CS.tx('that restore code does not look right','كود الاسترجاع مو صحيح'));
  const j=await CS.get(code,day);if(code!==CS.code())SAFE.ls('cscode',code);
  if(!day&&j.meta&&j.meta.at)SAFE.ls('csseen',String(j.meta.at));CS.conflict=null;CS.last='';
  SAFE.preview(j.data,CS.tx('Cloud copy','نسخة السحابة')+(day?' · '+day:'')+(j.meta&&j.meta.at?' · '+new Date(j.meta.at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''))},
 async days(){const r=await fetch(CS.url()+'/save/'+CS.code()+'/days',{cache:'no-store'});if(!r.ok)throw new Error(CS.tx('your Worker said ','الـ Worker رد بـ ')+r.status);return(await r.json()).days||[]},
 line(){if(!CS.on())return CS.tx('Off: add your Worker link below.','مطفي: أضف رابط الـ Worker تحت.');
  if(CS.conflict)return CS.tx('Paused: check the message on the home screen.','موقف: شوف الرسالة في الصفحة الرئيسية.');
  const at=+(SAFE.ls('csat')||0);return(CS.err?CS.tx('Waiting: ','ينتظر: ')+CS.err+'. ':'')+(at?CS.tx('Last saved ','آخر حفظ ')+SAFE.ago(at)+'. ':CS.tx('Not saved yet. ','ما انحفظ للحين. '))+CS.tx('Saves by itself a few seconds after each change, and when you leave the app. Everything is kept in your own Worker’s private storage.','ينحفظ لحاله بعد كل تغيير بثواني، ولما تطلع من التطبيق. كل شي ينحفظ في تخزين الـ Worker الخاص فيك.')},
 status(){if(!CS.on())return null;if(CS.conflict)return{c:'bad',t:CS.tx('☁ Cloud save paused: check the message above','☁ الحفظ موقف: شوف الرسالة فوق')};
  const at=+(SAFE.ls('csat')||0);if(!at)return{c:'mid',t:CS.tx('☁ Cloud save is on, waiting for the first save','☁ الحفظ في السحابة شغال، ينتظر أول حفظ')};
  return{c:CS.err||Date.now()-at>3*864e5?'bad':'ok',t:CS.tx('☁ Saved to the cloud · ','☁ محفوظ في السحابة · ')+SAFE.ago(at)}},
 banner(){if(!CS.conflict)return'';return`<div class="card warn"><b>${esc(CS.conflict.other?CS.tx('Your cloud copy has newer changes from another phone or browser.','نسختك في السحابة فيها تغييرات أحدث من جوال أو متصفح ثاني.'):CS.tx('Your cloud copy has more in it than this phone.','نسختك في السحابة فيها أشياء أكثر من هالجوال.'))}</b>
  <div class="help">${esc(CS.tx('Nothing was overwritten. Merge keeps everything from both.','ما انمسح شي. الدمج يحفظ كل شي من الاثنين.'))}</div>
  <div class="row wrap" style="margin-top:8px"><button class="btn sm" data-act="csMerge">${esc(CS.tx('Check and merge','افحص وادمج'))}</button><button class="btn alt sm" data-act="csForce">${esc(CS.tx('Keep this phone','خل نسخة الجوال'))}</button></div></div>`},
 section(){const u=CS.url();
  return`<span class="lbl">${esc(CS.tx('Cloud save (your own Worker)','الحفظ في السحابة (الـ Worker حقك)'))}</span>
  ${u?`<div class="help" id="csmsg">${esc(CS.line())}</div>
  <div class="row wrap" style="margin-top:8px;gap:8px"><button class="btn sm" data-act="csNow">${esc(CS.tx('Save to cloud now','احفظ الحين'))}</button><button class="btn alt sm" data-act="csLoad">${esc(CS.tx('Load from cloud','استرجع من السحابة'))}</button><button class="btn alt sm" data-act="csDays">${esc(CS.tx('Earlier days','الأيام السابقة'))}</button></div>
  <div class="help" style="margin-top:10px">${esc(CS.tx('Your restore code (keep it private):','كود الاسترجاع حقك (خله سري):'))}</div>
  <div class="help" style="font-family:ui-monospace,Menlo,monospace;user-select:all;-webkit-user-select:all;border:1px dashed var(--line);border-radius:12px;padding:10px 12px;margin-top:4px">${CS.code()}</div>
  <input type="text" id="cscode" placeholder="${esc(CS.tx('New phone? Paste your restore code','جوال جديد؟ الصق كود الاسترجاع'))}" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin-top:8px">
  <button class="btn alt sm" data-act="csLoadCode" style="margin-top:8px">${esc(CS.tx('Load with this code','استرجع بهالكود'))}</button>`
  :`<div class="help">${esc(CS.tx('Paste your Worker link (it ends in .workers.dev) and your data saves by itself. No sign-in.','الصق رابط الـ Worker (ينتهي بـ .workers.dev) وبياناتك تنحفظ لحالها. بدون تسجيل دخول.'))}</div>
  <input type="text" id="csurl" placeholder="https://…workers.dev" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url" style="margin-top:8px"><button class="btn sm" data-act="csUrl" style="margin-top:8px">${esc(CS.tx('Turn on cloud save','شغل الحفظ في السحابة'))}</button>`}`}
};
Object.assign(A,{
 csNow(){CS.push(false,true)},
 async csLoad(){try{await CS.load()}catch(e){SAFE.toast(CS.tx('Could not load: ','ما قدرنا نسترجع: ')+e.message,'error')}},
 async csLoadCode(){const v=((document.getElementById('cscode')||{}).value||'').trim();if(!v){SAFE.toast(CS.tx('Paste your restore code first','الصق كود الاسترجاع أول'),'error');return}
  try{await CS.load(v)}catch(e){SAFE.toast(CS.tx('Could not load: ','ما قدرنا نسترجع: ')+e.message,'error')}},
 async csMerge(){try{await CS.load()}catch(e){SAFE.toast(CS.tx('Could not load: ','ما قدرنا نسترجع: ')+e.message,'error')}},
 async csForce(){if(!(await SAFE.ask(CS.tx('Keep this phone’s copy?','تخلي نسخة هالجوال؟'),CS.tx('The cloud copy will be replaced by this phone’s copy. End-of-day copies from earlier days stay in the cloud.','نسخة السحابة بتتبدل بنسخة هالجوال. نسخ الأيام السابقة تبقى في السحابة.'),CS.tx('Keep this phone','خل نسخة الجوال'))))return;CS.conflict=null;CS.last='';await CS.push(true,true);CS.refresh()},
 async csDays(){const sh=document.getElementById('sheet');try{const L=await CS.days();
  sh.innerHTML=`<div class="sheet" data-act="closeSheet"><div><div class="row"><h2 class="sp" style="margin:0">${esc(CS.tx('Earlier days','الأيام السابقة'))}</h2><button class="iconbtn" data-act="closeSheet" aria-label="Close">✕</button></div>
  <p class="help">${esc(CS.tx('How your data looked at the end of each day (kept for 31 days). Pick one to check it before restoring.','كيف كانت بياناتك آخر كل يوم (تنحفظ ٣١ يوم). اختار يوم وافحصه قبل الاسترجاع.'))}</p>
  ${L.length?L.map(d=>`<button class="vrow" data-act="csDay" data-v="${esc(d.day)}" style="display:block;width:100%;text-align:start;margin-top:8px;padding:12px 14px;border-radius:14px;border:1px solid var(--line);background:var(--card)"><b>${esc(new Date(d.day+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'}))}</b></button>`).join(''):`<div class="help">${esc(CS.tx('None yet. The first one is kept tomorrow.','ما فيه للحين. أول نسخة تنحفظ بكرة.'))}</div>`}</div></div>`}
  catch(e){SAFE.toast(CS.tx('Could not load: ','ما قدرنا نسترجع: ')+e.message,'error')}},
 async csDay(v){try{await CS.load(null,v)}catch(e){SAFE.toast(CS.tx('Could not load: ','ما قدرنا نسترجع: ')+e.message,'error')}},
 csUrl(){const v=((document.getElementById('csurl')||{}).value||'').trim().replace(/\/+$/,'');if(!/^https:\/\/[^\s/]+\.workers\.dev$/.test(v)){SAFE.toast(CS.tx('That does not look like a Worker link (…workers.dev)','هذا مو رابط Worker (…workers.dev)'),'error');return}
  CS.cfg.setUrl(v);CS.last='';SAFE.toast('✓','success');try{document.getElementById('sheet').innerHTML=settings()}catch(e){}CS.sched()}
});
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')CS.flush();else CS.sched()});
addEventListener('pagehide',()=>CS.flush());
addEventListener('online',()=>CS.sched());
setTimeout(()=>CS.sched(),3000);
