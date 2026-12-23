// Big Plans Worker, version 3 (Cloudflare). Stores push subscriptions in KV and sends
// EMPTY pushes (no payload, no personal data) at the cron times. The planner's
// service worker decides what the notification says. Secrets: VAPID_PRIVATE_JWK,
// VAPID_PUBLIC (base64url), VAPID_SUBJECT (mailto:...), ALLOW_ORIGIN.
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const enc=s=>new TextEncoder().encode(s);
async function jwt(env,aud){
  const key=await crypto.subtle.importKey('jwk',JSON.parse(env.VAPID_PRIVATE_JWK),{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const h=b64u(enc(JSON.stringify({typ:'JWT',alg:'ES256'}))),
        p=b64u(enc(JSON.stringify({aud,exp:Math.floor(Date.now()/1000)+12*3600,sub:env.VAPID_SUBJECT||'mailto:nobody@example.com'}))),
        sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc(h+'.'+p));
  return h+'.'+p+'.'+b64u(sig);
}
async function sendOne(env,sub){
  const aud=new URL(sub.endpoint).origin;
  return fetch(sub.endpoint,{method:'POST',headers:{Authorization:'vapid t='+await jwt(env,aud)+', k='+env.VAPID_PUBLIC,TTL:'3600',Urgency:'normal','Content-Length':'0'}});
}
const cors=env=>({'Access-Control-Allow-Origin':env.ALLOW_ORIGIN||'*','Access-Control-Allow-Methods':'POST,PUT,GET,OPTIONS','Access-Control-Allow-Headers':'content-type'});
const idOf=async e=>b64u(await crypto.subtle.digest('SHA-256',enc(e))).slice(0,32);

// AI for the planner's tarot readings, coach and welcome line. The app can pick one (prefer: gemini, groq, openrouter or
// cloudflare); otherwise Gemini first (secret GEMINI_KEY), then Groq (secret GROQ_KEY), then OpenRouter free models (secret OPENROUTER_KEY), then Cloudflare Workers AI (binding AI). Prompts come from the planner; this only relays them,
// with size limits and a daily cap per code (AI_DAILY, default 80).
/* ---------- AI that looks after itself (v3) ----------
   Free AI models are switched off every few months. So this part tries the usual names first and, when they are gone,
   asks each company which models exist today and uses a free one. No model name here has to be right for ever.
   Keys live only in Cloudflare (Settings, Variables and Secrets): GEMINI_KEY, GROQ_KEY, OPENROUTER_KEY. Binding AI = Workers AI.
   Optional text variables, only if you want to force a model: GEMINI_MODEL, GROQ_MODELS, OR_MODELS, CF_MODEL (comma lists). */
const AI_V=3,AI_ORDER=['gemini','groq','openrouter','cloudflare'],AI_GONE={},AI_LIST={},AI_KEEP=6*36e5;
const aiReady=env=>AI_ORDER.filter(p=>({gemini:env.GEMINI_KEY,groq:env.GROQ_KEY,openrouter:env.OPENROUTER_KEY,cloudflare:env.AI})[p]);
const aiCsv=(...a)=>a.filter(Boolean).join(',').split(',').map(x=>x.trim()).filter(Boolean);
const aiFree=id=>id==='openrouter/free'||String(id).endsWith(':free');
const AI_FIRST={
  gemini:env=>[...aiCsv(env.GEMINI_MODEL),'gemini-flash-latest','gemini-flash-lite-latest'],
  groq:env=>[...aiCsv(env.GROQ_MODEL,env.GROQ_MODELS),'openai/gpt-oss-120b','openai/gpt-oss-20b'],
  openrouter:env=>[...aiCsv(env.OR_MODELS),'openrouter/free'].filter(aiFree),
  cloudflare:env=>[...aiCsv(env.CF_MODEL),'@cf/google/gemma-4-26b-a4b-it','@cf/qwen/qwen3.8-27b','@cf/meta/llama-3.3-70b-instruct-fp8-fast']};
const aiFetch=async(url,opt,ms)=>{const r=await fetch(url,Object.assign({signal:AbortSignal.timeout(Math.max(2000,Math.round(ms)||20000))},opt));
  if(!r.ok){let b='';try{b=(await r.text()).replace(/\s+/g,' ')}catch(e){}const er=new Error(r.status+' '+((b.match(/"message"\s*:\s*"([^"]{0,110})/)||[])[1]||b.slice(0,80)));er.status=r.status;er.gone=r.status===404||r.status===410||(r.status===400&&/decommission|deprecat|not found|does not exist|no longer|retired|not supported/i.test(b));throw er}
  return r.json()};
const aiClean=t=>{t=String(t==null?'':typeof t==='object'?JSON.stringify(t):t).replace(/<think>[\s\S]*?<\/think>/g,'').trim();if(!t)throw new Error('empty answer');return t};
const aiNum=s=>+((String(s).match(/\d+(\.\d+)?/)||['0'])[0]);
// Which models exist today. Kept for 6 hours while this Worker is awake.
async function aiFind(env,p,ms){
  const c=AI_LIST[p];if(c&&Date.now()-c.at<AI_KEEP)return c.list;let L=[];
  if(p==='gemini'){const j=await aiFetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000',{headers:{'x-goog-api-key':env.GEMINI_KEY}},ms);
    const n=(j.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>String(m.name).replace(/^models\//,'')).filter(x=>/^gemini-/.test(x)&&!/image|tts|audio|live|embed|robot|computer|transcri|speech|latest/.test(x));
    const rank=x=>(/flash/.test(x)?1e4:0)+(/preview|exp|-\d{3,}/.test(x)?0:5e3)+aiNum(x)*100-(/lite/.test(x)?1:0);L=n.sort((a,b)=>rank(b)-rank(a))}
  if(p==='groq'){const j=await aiFetch('https://api.groq.com/openai/v1/models',{headers:{authorization:'Bearer '+env.GROQ_KEY}},ms);
    const rank=x=>/gpt-oss/.test(x)?3:/qwen/.test(x)?2:/llama/.test(x)?1:0;
    L=(j.data||[]).filter(m=>m.active!==false).map(m=>m.id).filter(x=>!/whisper|guard|tts|orpheus|speech|playai|embed|ocr/i.test(x)).sort((a,b)=>rank(b)-rank(a))}
  if(p==='openrouter'){const j=await aiFetch('https://openrouter.ai/api/v1/models',{},ms);
    L=(j.data||[]).filter(m=>aiFree(m.id)&&m.id!=='openrouter/free'&&!(+((m.pricing||{}).prompt)>0)&&!(+((m.pricing||{}).completion)>0)&&!/guard|safety|embed|code|image|audio/i.test(m.id)).sort((a,b)=>(b.created||0)-(a.created||0)).map(m=>m.id)}
  if(p==='cloudflare'&&env.AI&&env.AI.models){const a=await env.AI.models({task:'Text Generation',per_page:100});
    const old=m=>(m.properties||[]).some(x=>/deprecat/i.test(x.property_id||'')&&Date.parse(x.value)<Date.now()),rank=x=>/gemma/.test(x)?4:/qwen/.test(x)?3:/llama/.test(x)?2:/mistral|gpt-oss/.test(x)?1:0;
    L=(a||[]).filter(m=>!old(m)&&(!m.task||/text generation/i.test(m.task.name||''))).map(m=>String(m.name)).filter(x=>x.startsWith('@cf/')&&!/lora|guard|embed|code/i.test(x)).sort((a,b)=>rank(b)-rank(a))}
  if(L.length)AI_LIST[p]={at:Date.now(),list:L};return L}
// One question to one model. q = {system, msgs, json, max, img, search}
const aiOpen=async(url,key,m,q,ms,extra,more)=>{
  const h=Object.assign({'content-type':'application/json',authorization:'Bearer '+key},extra||{}),base={model:m,messages:[...(q.system?[{role:'system',content:q.system}]:[]),...q.msgs],max_tokens:Math.min(q.max+1024,2560)},plus=Object.assign({temperature:.8},more||{},q.json?{response_format:{type:'json_object'}}:{});
  const go=b=>aiFetch(url,{method:'POST',headers:h,body:JSON.stringify(b)},ms);let j;
  try{j=await go(Object.assign({},base,plus))}catch(e){if(e.status!==400||e.gone)throw e;j=await go(base)}
  return{text:aiClean((((j.choices||[])[0]||{}).message||{}).content)}};
const AI_CALL={
  async gemini(env,m,q,ms){
    const contents=q.msgs.map(x=>({role:x.role==='assistant'?'model':'user',parts:[{text:x.content}]}));if(q.img)contents[contents.length-1].parts.push({inline_data:{mime_type:'image/jpeg',data:q.img}});
    const body=Object.assign({contents,generationConfig:Object.assign({temperature:.8,maxOutputTokens:Math.max(q.max,1024)*2+1024},q.json&&!q.search?{responseMimeType:'application/json'}:{})},q.system?{systemInstruction:{parts:[{text:q.system}]}}:{},q.search?{tools:[{google_search:{}}]}:{});
    const j=await aiFetch('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent',{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':env.GEMINI_KEY},body:JSON.stringify(body)},ms);
    const c0=(j.candidates||[])[0]||{},text=aiClean(((c0.content||{}).parts||[]).filter(x=>!x.thought).map(x=>x.text||'').join(''));
    return{text,sources:((c0.groundingMetadata||{}).groundingChunks||[]).map(g=>g.web).filter(Boolean).slice(0,8).map(w=>({uri:w.uri,title:w.title||''}))}},
  groq:(env,m,q,ms)=>aiOpen('https://api.groq.com/openai/v1/chat/completions',env.GROQ_KEY,m,q,ms,null,/gpt-oss/.test(m)?{reasoning_effort:'low'}:null),
  openrouter:(env,m,q,ms)=>aiOpen('https://openrouter.ai/api/v1/chat/completions',env.OPENROUTER_KEY,m,q,ms,{'X-Title':'Big Plans'}),
  async cloudflare(env,m,q,ms){let t;const r=await Promise.race([env.AI.run(m,{messages:[...(q.system?[{role:'system',content:q.system}]:[]),...q.msgs],max_tokens:Math.min(q.max+800,2048)}),new Promise((_,no)=>{t=setTimeout(()=>no(new Error('too slow')),ms)})]).finally(()=>clearTimeout(t));
    return{text:aiClean(r&&(r.response||(r.result&&r.result.response)||(((r.choices||[])[0]||{}).message||{}).content))}}};
// Ask: the app's pick first, then the others. o = {prefer, only}. Gives {text,src,model,sources} or null, and fills why[].
async function aiAsk(env,q,o,why){
  o=o||{};why=why||[];const all=o.ms||44000,end=Date.now()+all,rd=aiReady(env),pick=AI_ORDER.includes(o.prefer)?o.prefer:'';
  const order=(q.img||q.search?['gemini']:o.only&&pick?[pick]:[pick,...AI_ORDER]).filter((x,i,a)=>x&&a.indexOf(x)===i&&rd.includes(x));
  for(const p of order){const seen=new Set();let dead=false;
    const go=async L=>{for(const m of L){if(dead||seen.has(m)||seen.size>=5||Date.now()-(AI_GONE[p+m]||0)<AI_KEEP||end-Date.now()<3000)continue;seen.add(m);
      try{const r=await AI_CALL[p](env,m,q,Math.min(q.search||q.img?30000:Math.min(20000,all*.5),end-Date.now()));return Object.assign({src:p,model:m,sources:[]},r)}
      catch(e){why.push(p+' '+String(e&&e.message||e).slice(0,120)+' ('+m+')');if(e&&e.gone||/no such model|not found|deprecat/i.test(String(e&&e.message)))AI_GONE[p+m]=Date.now();if(e&&(e.status===401||/api key/i.test(e.message||'')||/Timeout|Abort/.test(e.name||'')||e.message==='too slow'))dead=true}}return null};
    let r=await go(AI_FIRST[p](env));if(r)return r;
    if(!dead&&end-Date.now()>4000){let L=[];try{L=await aiFind(env,p,Math.min(10000,end-Date.now()))}catch(e){why.push(p+' '+String(e&&e.message||e).slice(0,80)+' (list of models)')}r=await go(L);if(r)return r}}
  return null}
// ---- Cloud save (automatic, no sign-in) ----------------------------------------------------
// PUT  /save/<code>?score=&dev=&seen=[&force=1]  saves the app's data (the code is 24 random hex from the app)
// GET  /save/<code>                               latest copy   ->  {"meta":{...},"data":{...}}
// GET  /save/<code>/days                          end-of-day copies kept for 31 days
// GET  /save/<code>/day/YYYY-MM-DD                one of those copies
// Never lets a copy with clearly less in it, or an older copy from another phone, overwrite the
// cloud without the person agreeing (409). Uses the SUBS KV binding. One KV write per save.
async function cloudSave(req,env,c){
  const u=new URL(req.url),m=u.pathname.match(/^\/save\/([a-f0-9]{24})(?:\/(days|day\/(\d{4}-\d\d-\d\d)))?$/);if(!m)return null;
  const jh={...c,'Access-Control-Allow-Methods':'GET,PUT,OPTIONS','content-type':'application/json','cache-control':'no-store'},J=(o,s)=>new Response(JSON.stringify(o),{status:s||200,headers:jh});
  if(req.method==='OPTIONS')return new Response(null,{headers:jh});
  if(!env.SUBS)return J({error:'no storage'},503);
  const k='save:'+m[1],q=u.searchParams;
  if(req.method==='GET'){
    if(m[2]==='days'){const l=await env.SUBS.list({prefix:k+':'});return J({days:l.keys.map(x=>Object.assign({day:x.name.slice(-10)},x.metadata||{})).sort((a,b)=>b.day.localeCompare(a.day))})}
    const r=await env.SUBS.getWithMetadata(m[3]?k+':'+m[3]:k);if(r.value==null)return J({error:'none'},404);
    return new Response('{"meta":'+JSON.stringify(r.metadata||{})+',"data":'+r.value+'}',{headers:jh})}
  if(req.method==='PUT'){
    const t=await req.text();if(t.length>20e6)return J({error:'too big'},413);try{JSON.parse(t)}catch(e){return J({error:'bad json'},400)}
    const score=+q.get('score')||0,dev=String(q.get('dev')||'').slice(0,64),seen=+q.get('seen')||0,force=q.get('force')==='1';
    const old=await env.SUBS.getWithMetadata(k,{type:'stream'}),om=old.metadata;try{if(old.value)await old.value.cancel()}catch(e){}
    if(om&&!force){
      if(om.dev&&om.dev!==dev&&om.at>seen)return J({error:'other',meta:om},409);
      if(score<(om.score||0)-Math.max(3,Math.round((om.score||0)*.05)))return J({error:'less',meta:om},409)}
    const at=Date.now(),day=new Date(at+3*36e5).toISOString().slice(0,10),meta={at,score,dev,day};
    if(om&&om.day&&om.day!==day){const prev=await env.SUBS.get(k);if(prev)await env.SUBS.put(k+':'+om.day,prev,{metadata:om,expirationTtl:31*86400})}
    await env.SUBS.put(k,t,{metadata:meta});
    return J({ok:true,at})}
  return J({error:'method'},405)}

export default{
  async fetch(req,env){
    const c=cors(env);
    {const sv=await cloudSave(req,env,c);if(sv)return sv}
    if(req.method==='OPTIONS')return new Response(null,{headers:c});
    const path=new URL(req.url).pathname;
    const m=path.match(/^\/snap\/([A-Za-z0-9_-]{24,64})$/);
    if(m){
      const k='n:'+m[1];
      if(req.method==='PUT'){const t=await req.text();if(t.length>8000)return new Response('too big',{status:413,headers:c});try{JSON.parse(t)}catch(e){return new Response('bad json',{status:400,headers:c})}await env.SUBS.put(k,t,{expirationTtl:2592000});return new Response('ok',{headers:c})}
      if(req.method==='GET'){const t=await env.SUBS.get(k);return new Response(t||'{}',{headers:{...c,'content-type':'application/json','cache-control':'no-store'}})}
    }
    const hm=path.match(/^\/hs\/([1-9]|1[0-2])$/);
    if(hm&&req.method==='GET'){
      const sg=hm[1],k='h:'+sg,jh={...c,'content-type':'application/json','cache-control':'no-store'};
      const hit=await env.SUBS.get(k);if(hit)return new Response(hit,{headers:jh});
      try{
        const r=await fetch('https://www.horoscope.com/us/horoscopes/general/horoscope-general-daily-today.aspx?sign='+sg,{headers:{'user-agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148','accept':'text/html','accept-language':'en-US,en;q=0.9'},cf:{cacheTtl:0}});
        if(!r.ok)throw new Error('http '+r.status);
        const h=await r.text(),b=h.match(/class="main-horoscope"[^>]*>([\s\S]*?)<\/div>/i),p=b&&b[1].match(/<p[^>]*>([\s\S]*?)<\/p>/i);
        if(!p)throw new Error('no text');
        const dec=t=>t.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#0?39;|&rsquo;|&lsquo;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/\s+/g,' ').trim();
        let t=dec(p[1]),d='';const dm=t.match(/^([A-Z][a-z]{2,8}\.? \d{1,2}, \d{4})\s*[-\u2013\u2014]\s*/);
        if(dm){d=dm[1];t=t.slice(dm[0].length)}
        if(t.length<40)throw new Error('short');
        const out=JSON.stringify({sign:+sg,date:d,text:t.slice(0,1200)});
        await env.SUBS.put(k,out,{expirationTtl:10800});
        return new Response(out,{headers:jh});
      }catch(e){return new Response(JSON.stringify({error:String(e.message||e)}),{status:502,headers:jh})}
    }
    const am=path.match(/^\/ai\/([A-Za-z0-9_-]{24,64})$/);
    if(am&&req.method==='GET')return new Response(JSON.stringify({v:AI_V,ready:aiReady(env)}),{headers:{...c,'content-type':'application/json','cache-control':'no-store'}});
    if(am&&req.method==='POST'){
      const jh={...c,'content-type':'application/json','cache-control':'no-store'};let b;
      try{b=JSON.parse((await req.text()).slice(0,40000))}catch(e){return new Response('{"error":"bad json"}',{status:400,headers:jh})}
      const system=String(b.system||'').slice(0,6000),max=Math.min(Math.max(+b.max||800,100),1500);
      const msgs=(Array.isArray(b.messages)?b.messages:[]).slice(-12).map(m=>({role:m&&m.role==='assistant'?'assistant':'user',content:String((m&&m.content)||'').slice(0,6000)})).filter(m=>m.content);
      if(!msgs.length)return new Response('{"error":"empty"}',{status:400,headers:jh});
      const day=new Date(Date.now()+3*36e5).toISOString().slice(0,10),qk='q:'+am[1]+':'+day,n=+(await env.SUBS.get(qk)||0);
      if(n>=(+env.AI_DAILY||80))return new Response('{"error":"daily limit"}',{status:429,headers:jh});
      await env.SUBS.put(qk,String(n+1),{expirationTtl:172800});
      const why=[],ready=aiReady(env),pref=AI_ORDER.includes(b.prefer)?b.prefer:'';
      const a=await aiAsk(env,{system,msgs,json:!!b.json,max},{prefer:pref,only:!!b.only,ms:26000},why);
      if(!a)return new Response(JSON.stringify({error:'no ai',v:AI_V,ready,why:why.length?why:['Add GEMINI_KEY, GROQ_KEY or OPENROUTER_KEY, or a Workers AI binding named AI']}),{status:503,headers:jh});
      const{text,src,model}=a;
      return new Response(JSON.stringify({v:AI_V,text,src,model,ready,picked:pref||'auto',left:(+env.AI_DAILY||80)-n-1}),{headers:jh});
    }
    const sm=path.match(/^\/sched\/([A-Za-z0-9_-]{24,64})$/);
    if(sm&&req.method==='PUT'){let a;try{a=JSON.parse((await req.text()).slice(0,20000))}catch(e){return new Response('bad json',{status:400,headers:c})}
      if(!Array.isArray(a))return new Response('bad',{status:400,headers:c});const L=a.slice(0,300).map(x=>+(x&&x.t)).filter(t=>t>Date.now()-36e5&&t<Date.now()+40*864e5).sort((x,y)=>x-y);
      await env.SUBS.put('r:'+sm[1],JSON.stringify(L),{expirationTtl:3456000});return new Response('ok',{headers:c})}
    const cm=path.match(/^\/content\/([A-Za-z0-9_-]{24,64})$/);
    if(cm){
      const k='c:'+cm[1];
      if(req.method==='PUT'){const t=await req.text();if(t.length>250000)return new Response('too big',{status:413,headers:c});try{JSON.parse(t)}catch(e){return new Response('bad json',{status:400,headers:c})}await env.SUBS.put(k,t);return new Response('ok',{headers:c})}
      if(req.method==='GET'){const t=await env.SUBS.get(k);return new Response(t||'',{headers:{...c,'content-type':'application/json','cache-control':'no-store'}})}
    }
    const im=path.match(/^\/(inbox|jinbox)\/([A-Za-z0-9_-]{24,64})(\/ack)?$/);
    if(im){
      const pre=(im[1]==='jinbox'?'j:':'i:')+im[2]+':',jh={...c,'content-type':'application/json','cache-control':'no-store'};
      if(req.method==='GET'){const l=await env.SUBS.list({prefix:pre,limit:50}),out=[];for(const k of l.keys)out.push({k:k.name,t:await env.SUBS.get(k.name)});return new Response(JSON.stringify(out),{headers:jh})}
      if(req.method==='POST'&&!im[3]){const t=(await req.text()).slice(0,2000);if(!t.trim())return new Response('empty',{status:400,headers:c});const l=await env.SUBS.list({prefix:pre,limit:100});if(l.keys.length>=100)return new Response('full',{status:429,headers:c});await env.SUBS.put(pre+Date.now().toString(36)+Math.random().toString(36).slice(2,6),t,{expirationTtl:1209600});return new Response('ok',{headers:c})}
      if(req.method==='POST'&&im[3]){let a;try{a=JSON.parse(await req.text())}catch(e){return new Response('bad json',{status:400,headers:c})}if(Array.isArray(a))for(const k of a.slice(0,50))if(typeof k==='string'&&k.startsWith(pre))await env.SUBS.delete(k);return new Response('ok',{headers:c})}
    }
    if(req.method!=='POST')return new Response('Big Plans push worker v3',{headers:c});let b;try{b=await req.json()}catch(e){return new Response('bad json',{status:400,headers:c})}
    if(!b||!b.endpoint||!/^https:\/\//.test(b.endpoint))return new Response('bad subscription',{status:400,headers:c});
    const id='s:'+await idOf(b.endpoint);
    if(path==='/unsubscribe'){await env.SUBS.delete(id);return new Response('ok',{headers:c})}
    await env.SUBS.put(id,JSON.stringify({endpoint:b.endpoint}));
    return new Response('ok',{headers:c});
  },
  // Runs on the cron trigger (best: every 5 minutes, "*/5 * * * *").
  // Sends an empty push at the fixed hours (Riyadh) and at the reminder times the planner saved.
  async scheduled(ev,env){
    const now=ev.scheduledTime||Date.now(),dt=new Date(now),hr=(dt.getUTCHours()+3)%24,hrs=(env.SEND_HOURS||'1,4,6,8,10,11,13,14,16,18,19,20,21,23').split(',').map(x=>+x.trim());
    let send=hrs.includes(hr)&&dt.getUTCMinutes()<5;
    const last=Math.max(+(await env.SUBS.get('r:last')||0),now-70*6e4);await env.SUBS.put('r:last',String(now));
    const rl=await env.SUBS.list({prefix:'r:'});
    for(const k of rl.keys){if(k.name==='r:last'||send)continue;const L=JSON.parse(await env.SUBS.get(k.name)||'[]');if(L.some(t=>t>last&&t<=now+30000))send=true}
    if(!send)return;
    const l=await env.SUBS.list({prefix:'s:'});
    for(const k of l.keys){
      const sub=JSON.parse(await env.SUBS.get(k.name)||'null');if(!sub)continue;
      try{const r=await sendOne(env,sub);if(r.status===404||r.status===410)await env.SUBS.delete(k.name)}catch(e){}
    }
  }
};
