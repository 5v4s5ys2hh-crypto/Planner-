/* Big Plans: data safety.
   - Never lets a backup with less in it overwrite a fuller one in Drive (asks first).
   - Notices when another copy of the planner (for example Safari) wrote to Drive, and offers to merge.
   - Keeps one Drive version per day for 30 days and one per week (Sundays) for a year.
   - Restore shows what is inside first, can merge instead of replace, and can be undone.
   - Export / import a backup file (a copy outside Google), with a monthly reminder.
   - Warns when this phone cannot save (storage full). Asks the browser to keep the data. */
const SAFE={
 dev(){let d='';try{d=localStorage.getItem(KEY+'.dev')||''}catch(e){}if(!d){d=uid()+uid();try{localStorage.setItem(KEY+'.dev',d)}catch(e){}}return d},
 ls(k,v){try{if(v===undefined)return localStorage.getItem(KEY+'.'+k);if(v===null)localStorage.removeItem(KEY+'.'+k);else localStorage.setItem(KEY+'.'+k,v)}catch(e){return null}},
 dayHas(x){return!!x&&!!((x.journal&&x.journal.trim())||x.mood||(x.feel&&x.feel.length)||Object.keys(x.pray||{}).some(p=>x.pray[p])||(x.pri||[]).some(p=>p&&p.t)||Object.keys(x.hab||{}).some(h=>x.hab[h])||x.grat||x.intent||x.emo)},
 counts(o){o=o||S;const days=o.days||{};let dd=0,jd=0;for(const k in days){const x=days[k];if(SAFE.dayHas(x))dd++;if(x&&x.journal&&x.journal.trim())jd++}
  const mf=o.mf||{},mfn=['items','wins','scripts','med','notes','reviews','release','iam'].reduce((a,k)=>a+((mf[k]||[]).length),0);
  return{days:dd,journal:jd,saved:(o.saved||[]).length,posts:(o.posts||[]).length,tx:((o.money||{}).tx||[]).length,tarot:Object.keys(o.tarot||{}).length,mf:mfn}},
 score(c){return c.days*3+c.journal*3+c.saved+c.posts+c.tx+c.tarot+c.mf*2},
 empty(o){return SAFE.score(SAFE.counts(o))===0},
 lessThan(local,remote){return local<remote-Math.max(3,Math.round(remote*0.05))},
 rows(c){return[['Days with entries',c.days],['Journal entries',c.journal],['Manifestation entries',c.mf],['Saved in Content',c.saved],['Content calendar posts',c.posts],['Money entries',c.tx],['Tarot readings',c.tarot]]},
 table(a,b,la,lb){const A_=SAFE.rows(a),B_=SAFE.rows(b);return`<table class="cmp"><tr><th></th><th>${la}</th><th>${lb}</th></tr>${A_.map((r,i)=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${B_[i][1]}</td></tr>`).join('')}</table>`},
 ago(t){if(!t)return'never';const m=Math.round((Date.now()-t)/6e4);if(m<1)return'just now';if(m<60)return m+' min ago';const h=Math.round(m/60);if(h<24)return h+' h ago';const d=Math.round(h/24);return d+(d===1?' day ago':' days ago')},
 clone(o){return JSON.parse(JSON.stringify(o))},
 data(){return Object.assign({},S,{stage:undefined})},

 /* Merge two copies without losing anything: lists join by id (newest edit wins), ticks and
    filled fields win over empty ones, and two different journal texts for the same day are both kept. */
 merge(L,R){
  const isE=v=>v==null||v===''||v===0||v===false||(Array.isArray(v)&&v.every(isE))||(typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>isE(v[k])));
  const t=x=>(x&&(x.mod||x.ts))||0;
  const byId=(a,b)=>{const m=new Map();a.forEach(x=>m.set(x.id,x));b.forEach(x=>{const l=m.get(x.id);if(!l)m.set(x.id,x);else if(t(x)>t(l))m.set(x.id,x)});return[...m.values()]};
  const deep=(l,r,key)=>{
   if(r===undefined)return l;if(isE(l))return SAFE.clone(r);if(isE(r))return l;
   if(Array.isArray(l)&&Array.isArray(r)){
    const ids=x=>x&&typeof x==='object'&&x.id!=null;
    if(l.length&&r.length&&l.every(ids)&&r.every(ids))return byId(l,r);
    if(l.every(x=>typeof x!=='object')&&r.every(x=>typeof x!=='object'))return[...new Set([...l,...r])];
    const n=Math.max(l.length,r.length),o=[];for(let i=0;i<n;i++)o.push(deep(l[i],r[i],key));return o}
   if(typeof l==='object'&&typeof r==='object'&&!Array.isArray(l)&&!Array.isArray(r)){const o={};new Set([...Object.keys(l),...Object.keys(r)]).forEach(k=>o[k]=deep(l[k],r[k],k));return o}
   if(typeof l==='string'&&typeof r==='string'&&l!==r){if(l.includes(r))return l;if(r.includes(l))return r;if(key==='journal'||key==='text'||key==='note')return l+'\n\n— from your other copy —\n'+r}
   return l};
  const out=deep(SAFE.clone(L),SAFE.clone(R),'');
  const del=out.cdel||{},gone=x=>x&&x.id!=null&&del[x.id]&&del[x.id]>=t(x);
  ['saved','posts'].forEach(k=>{if(Array.isArray(out[k]))out[k]=out[k].filter(x=>!gone(x))});
  if(out.money&&Array.isArray(out.money.tx))out.money.tx=out.money.tx.filter(x=>!gone(x));
  if(out.mf)Object.keys(out.mf).forEach(k=>{if(Array.isArray(out.mf[k]))out.mf[k]=out.mf[k].filter(x=>!gone(x))});
  if(Array.isArray(out.saved))out.saved.sort((a,b)=>t(b)-t(a));
  return out},

 /* Keep a copy of this device's data before any restore, merge or import, so it can be undone. */
 async keepUndo(){const body=JSON.stringify(SAFE.data());let ok=false;try{localStorage.setItem(KEY+'.undo',body);localStorage.setItem(KEY+'.undoAt',String(Date.now()));ok=true}catch(e){}
  if(GD.on())try{await GD.upFile('bigplans-undo.json',body,{kind:'undo'});ok=true;SAFE.ls('undoAt',String(Date.now()))}catch(e){}
  if(!ok)throw new Error('Could not keep a safety copy first, so nothing was changed. Export a backup file, then try again.')},
 async undo(){let body=SAFE.ls('undo');if(!body&&GD.on()){const f=await GD.findName('bigplans-undo.json',true);if(f){const r=await GD.api('https://www.googleapis.com/drive/v3/files/'+f.id+'?alt=media',null,true);body=await r.text()}}
  if(!body)throw new Error('No safety copy found');const o=JSON.parse(body);
  if(!(await SAFE.ask('Undo the last restore?','This puts back what was on this device before the last restore, merge or import.','Undo')))return;
  S=Object.assign(DEF(),o);S.stage=[];save();GD.lastBody='';GD.seen=0;SAFE.ls('seen',null);$('sheet').innerHTML='';render();SAFE.toast('Restored the earlier copy','success')},
 ask(title,desc,ok){return window.PlannerGlass?PlannerGlass.confirm({title,description:desc,confirm:ok}):Promise.resolve(confirm(title+'\n\n'+desc))},
 toast(t,k){try{if(window.PlannerGlass)PlannerGlass.toast(t,k||'info');else{const e=$('gdmsg');if(e)e.textContent=t}}catch(e){}},

 /* Apply a backup that the person chose, after showing what is in it. */
 pending:null,
 preview(o,label){if(!o||typeof o!=='object'||!o.days){SAFE.toast('That file is not a Big Plans backup','error');return}
  SAFE.pending={o,label};const a=SAFE.counts(S),b=SAFE.counts(o);
  $('sheet').innerHTML=`<div class="sheet" data-act="closeSheet"><div><div class="row"><h2 class="sp" style="margin:0">Check before restoring</h2><button class="iconbtn" data-act="closeSheet">✕</button></div>
  <p class="sub">${esc(label)}</p>${SAFE.table(a,b,'This phone','Backup')}
  <div class="help" style="margin:10px 0">Merge keeps everything from both. Replace makes this phone match the backup exactly. Either way, a safety copy of this phone is kept first, and you can undo it in Settings.</div>
  <button class="btn" data-act="safeApply" data-v="merge" style="width:100%">Merge into this phone (recommended)</button>
  <button class="btn alt" data-act="safeApply" data-v="replace" style="width:100%;margin-top:8px">Replace this phone with the backup</button></div></div>`},
 async apply(how){const p=SAFE.pending;if(!p)return;try{await SAFE.keepUndo()}catch(e){SAFE.toast(e.message,'error');return}
  const next=how==='replace'?SAFE.clone(p.o):SAFE.merge(SAFE.data(),p.o);
  S=Object.assign(DEF(),next);S.stage=[];SAFE.pending=null;save();GD.lastBody='';
  if(GD.on()){GD.seen=Date.now();SAFE.ls('seen',String(GD.seen));GD.conflict=null;GD.pending=true;try{await GD.push(true,1)}catch(e){}}
  $('sheet').innerHTML='';render();SAFE.toast(how==='replace'?'Restored from the backup':'Merged. Nothing was lost.','success')},

 /* Backup file outside Google: saved through the share sheet (Save to Files) or downloaded. */
 async exportFile(){const d=ds(new Date()),name='BigPlans-backup-'+d+'.json',body=JSON.stringify({app:'big-plans',v:26,at:new Date().toISOString(),data:SAFE.data()});
  const blob=new Blob([body],{type:'application/json'});let done=false;
  try{const f=new File([blob],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});done=true}}catch(e){if(e&&e.name==='AbortError')return}
  if(!done){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
  S.lastExport=Date.now();save();if(tab==='today')render(1);SAFE.toast('Backup file ready. Keep it in Files or iCloud Drive.','success')},
 importFile(file){const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);SAFE.preview(j&&j.data?j.data:j,'From the file '+file.name)}catch(e){SAFE.toast('Could not read that file','error')}};r.readAsText(file)},

 saveFailed:0,
 onSaveError(){if(Date.now()-SAFE.saveFailed<60000)return;SAFE.saveFailed=Date.now();SAFE.toast('This phone could not save your last change (storage is full). Remove some photos, then export a backup.','error');if(tab==='today')setTimeout(()=>render(1),50)},

 banners(){let h=(typeof CS!=='undefined'?CS.banner():'');const st=SAFE.status();
  if(SAFE.saveFailed)h+=`<div class="card gl warn"><b>This phone is full.</b> Your last changes may not be saved on this phone. Remove a few photos (Content or Vision board), then tap Export a backup file in Settings.</div>`;
  if(GD.conflict)h+=`<div class="card gl warn"><b>${GD.conflict.other?'Another copy of your planner backed up to Drive.':'Your Drive backup has more in it than this phone.'}</b><div class="help" style="margin:4px 0 8px">Backups are paused so nothing gets overwritten. Merge keeps everything from both.</div><button class="btn sm" data-act="safeConflict" data-v="merge">Check and merge</button> <button class="btn alt sm" data-act="safeConflict" data-v="mine">Keep this phone’s version</button></div>`;
  const ex=S.lastExport||0;if(!SAFE.empty(S)&&Date.now()-ex>30*864e5)h+=`<div class="card gl"><div class="row"><div class="sp" style="font-size:14px">${ex?'It’s been a month since your last backup file.':'Save a backup file to Files or iCloud Drive, just in case.'}</div><button class="btn sm" data-act="safeExport">Export</button></div></div>`;
  return h+`<div class="bkst ${st.c}" data-act="settings">${st.t}</div>`},
 status(){const cs=typeof CS!=='undefined'&&CS.status();if(cs)return cs;if(!GD.on())return{c:'bad',t:'☁ Cloud save is off. Tap to set it up'};if(GD.conflict)return{c:'bad',t:'☁ Backup paused: check the message above'};if(GD.need)return{c:'bad',t:'☁ Backup paused: sign in again'};
  const t=+SAFE.ls('gdlast')||0;if(!t)return{c:'mid',t:'☁ Not backed up yet'};return{c:Date.now()-t>864e5?'bad':'ok',t:'☁ Backed up '+SAFE.ago(t)}}
};

/* ---- Drive: versions, guard, metadata ---- */
Object.assign(GD,{
 seen:+(SAFE.ls('seen')||0),conflict:null,
 async findName(name,i){const r=await GD.api('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q='+encodeURIComponent("name='"+name+"'")+'&fields=files(id,modifiedTime,appProperties)',null,i);const j=await r.json();return(j.files&&j.files[0])||null},
 async find(i){return GD.findName('planner-backup.json',i)},
 async meta(id,i){const r=await GD.api('https://www.googleapis.com/drive/v3/files/'+id+'?fields=id,modifiedTime,appProperties',null,i);return r.json()},
 props(extra){const c=SAFE.counts(S),p={dev:SAFE.dev(),score:String(SAFE.score(c)),v:'26'};Object.keys(c).forEach(k=>p[k]=String(c[k]));return Object.assign(p,extra||{})},
 async upFile(name,body,extra,id,i){const b='pl'+Date.now(),n='\r\n',meta=id?{appProperties:GD.props(extra)}:{name,parents:['appDataFolder'],appProperties:GD.props(extra)};
  const mp='--'+b+n+'Content-Type: application/json; charset=UTF-8'+n+n+JSON.stringify(meta)+n+'--'+b+n+'Content-Type: application/json'+n+n+body+n+'--'+b+'--';
  if(!id){const f=await GD.findName(name,i);if(f)id=f.id}
  const r=await GD.api('https://www.googleapis.com/upload/drive/v3/files'+(id?'/'+id:'')+'?uploadType=multipart&fields=id,modifiedTime',{method:id?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body:mp},i);return r.json()},
 async remoteScore(f,i){const ap=f.appProperties||{};if(ap.score!=null)return+ap.score;const r=await GD.api('https://www.googleapis.com/drive/v3/files/'+f.id+'?alt=media',null,i);return SAFE.score(SAFE.counts(await r.json()))},
 /* i = tapped by the person. force = they already confirmed overwriting. */
 async push(i,force){const body=JSON.stringify(SAFE.data());if(body===GD.lastBody&&!i){GD.pending=false;return}
  if(SAFE.empty(S)&&!force){GD.pending=false;if(i)SAFE.toast('This phone has nothing to back up yet, so your Drive backup was left as it is.','info');return}
  let f=GD.fid?await GD.meta(GD.fid,i).catch(e=>{if(/ 404$/.test(e.message)){GD.fid='';return null}throw e}):null;if(!f)f=await GD.find(i);
  if(f&&!force){const ap=f.appProperties||{},mt=Date.parse(f.modifiedTime)||0;
   if(ap.dev&&ap.dev!==SAFE.dev()&&mt>GD.seen){GD.conflict={other:1,id:f.id};GD.pending=false;if(tab==='today')render(1);return}
   const rs=await GD.remoteScore(f,i),ls_=SAFE.score(SAFE.counts(S));
   if(SAFE.lessThan(ls_,rs)){GD.conflict={other:0,id:f.id};GD.pending=false;if(tab==='today')render(1);return}}
  const res=await GD.upFile('planner-backup.json',body,{},f&&f.id,i);GD.fid=res.id||GD.fid;GD.seen=Date.parse(res.modifiedTime)||Date.now();SAFE.ls('seen',String(GD.seen));
  GD.lastBody=body;GD.pending=false;GD.conflict=null;SAFE.ls('gdlast',String(Date.now()));
  GD.msg('Backed up to Drive at '+new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),!i);
  GD.version(body).catch(()=>{})},
 /* One version file per day, refreshed at most every 30 minutes; old ones pruned. */
 async version(body){const d=ds(new Date()),last=+(SAFE.ls('verAt')||0);if(SAFE.ls('verDay')===d&&Date.now()-last<18e5)return;
  await GD.upFile('bigplans-'+d+'.json',body,{day:d});SAFE.ls('verDay',d);SAFE.ls('verAt',String(Date.now()));
  if(SAFE.ls('pruned')!==d){SAFE.ls('pruned',d);const L=await GD.versions(false),now=new Date(d+'T00:00:00');
   for(const f of L){const fd=new Date(f.day+'T00:00:00'),age=(now-fd)/864e5;if(age>30&&!(fd.getDay()===0&&age<=366))await GD.api('https://www.googleapis.com/drive/v3/files/'+f.id,{method:'DELETE'},false).catch(()=>{})}}},
 async versions(i){const r=await GD.api('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&pageSize=500&q='+encodeURIComponent("name contains 'bigplans-2'")+'&fields=files(id,name,modifiedTime,appProperties)',null,i);const j=await r.json();
  return(j.files||[]).map(f=>({id:f.id,day:(f.name.match(/(\d{4}-\d\d-\d\d)/)||[])[1],mt:f.modifiedTime,ap:f.appProperties||{}})).filter(f=>f.day).sort((a,b)=>b.day.localeCompare(a.day))},
 async pull(){$('sheet').innerHTML=`<div class="sheet" data-act="closeSheet"><div><div class="row"><h2 class="sp" style="margin:0">Restore or merge</h2><button class="iconbtn" data-act="closeSheet">✕</button></div><div class="help">Loading your backups…</div></div></div>`;
  const [f,L]=await Promise.all([GD.find(true),GD.versions(true).catch(()=>[])]);
  const fmtT=t=>new Date(t).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),sub=ap=>ap.score!=null?`${ap.journal||0} journal · ${ap.tx||0} money · ${ap.saved||0} saved${ap.mf&&+ap.mf?' · '+ap.mf+' manifest':''}`:'';
  const row=(id,t,s)=>`<button class="vrow" data-act="safeOpen" data-v="${id}"><b>${t}</b><span class="help" style="margin:0">${s}</span></button>`;
  $('sheet').innerHTML=`<div class="sheet" data-act="closeSheet"><div><div class="row"><h2 class="sp" style="margin:0">Restore or merge</h2><button class="iconbtn" data-act="closeSheet">✕</button></div>
  <p class="sub">Pick a backup. You’ll see what’s in it before anything changes.</p>
  ${f?row(f.id,'Latest backup · '+fmtT(f.modifiedTime),sub(f.appProperties||{})):'<div class="help">No main backup in Drive yet.</div>'}
  ${L.length?'<span class="lbl">Daily versions</span>'+L.map(v=>row(v.id,new Date(v.day+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'}),sub(v.ap))).join(''):''}</div></div>`},
 async open(id){const r=await GD.api('https://www.googleapis.com/drive/v3/files/'+id+'?alt=media',null,true);SAFE.preview(await r.json(),'From Google Drive')}
});
GD.banner=()=>SAFE.banners();

Object.assign(A,{
 safeApply(v){SAFE.apply(v)},
 safeExport(){SAFE.exportFile()},
 safeImport(){const i=$('impf');if(i)i.click()},
 async safeUndo(){try{await SAFE.undo()}catch(e){SAFE.toast(e.message,'error')}},
 async safeOpen(v){try{await GD.open(v)}catch(e){SAFE.toast('Could not open that backup: '+e.message,'error')}},
 async gdRestore(){try{await GD.pull()}catch(e){$('sheet').innerHTML='';GD.msg('Could not load backups: '+e.message)}},
 async safeConflict(v){const c=GD.conflict;if(!c)return;
  if(v==='merge'){try{await GD.open(c.id)}catch(e){SAFE.toast('Could not load the Drive backup: '+e.message,'error')}return}
  if(await SAFE.ask('Overwrite the Drive backup with this phone?','The Drive backup has things this phone doesn’t. Yesterday’s and older daily versions stay in Drive, so you can still get them back.','Overwrite')){GD.conflict=null;try{await GD.push(true,1);render(1)}catch(e){SAFE.toast('Could not back up: '+e.message,'error')}}},
 async gdBack(){GD.msg('Backing up…');try{await GD.push(true);GD.setNeed(false);if(GD.conflict){GD.msg('Paused: Drive has more than this phone. See the message on Today.');render(1)}}catch(e){GD.msg('Could not back up: '+e.message)}},
 async gdConnect(){const v=($('gdcid')||{}).value;if(v&&v.trim())SAFE.ls('gdcid',v.trim());GD.msg('Connecting…');
  try{await GD.auth(true);SAFE.ls('gdon','1');const old=await GD.find(true);
   if(old&&!SAFE.empty(S)){GD.seen=0;GD.conflict={other:1,id:old.id};await GD.open(old.id)}
   else if(old){await GD.open(old.id)}
   else{await GD.push(true);$('sheet').innerHTML=settings()}GD.msg(GD.last)}catch(e){GD.msg('Could not connect: '+e.message)}}
});
document.addEventListener('change',e=>{if(e.target.id==='impf'&&e.target.files[0]){SAFE.importFile(e.target.files[0]);e.target.value=''}});
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
