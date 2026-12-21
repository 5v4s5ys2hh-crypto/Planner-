// Big Plans push worker (Cloudflare). Stores push subscriptions in KV and sends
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
const GEM_MODELS=env=>[env.GEMINI_MODEL,'gemini-flash-latest','gemini-2.5-flash','gemini-flash-lite-latest','gemini-2.5-flash-lite'].filter((x,i,a)=>x&&a.indexOf(x)===i);
async function gemini(env,model,system,msgs,json,max){
  const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':env.GEMINI_KEY},
    body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:msgs.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]})),generationConfig:Object.assign({temperature:.8,maxOutputTokens:Math.max(max,1024)*2},json?{responseMimeType:'application/json'}:{})})});
  if(!r.ok)throw new Error('gemini '+r.status);const j=await r.json(),p=(((j.candidates||[])[0]||{}).content||{}).parts||[];
  const t=p.filter(x=>!x.thought).map(x=>x.text||'').join('').trim();if(!t)throw new Error('gemini empty');return t}
// Groq (secret GROQ_KEY, free tier). OpenAI-style chat API.
const GROQ_MODELS=env=>[env.GROQ_MODEL,'llama-3.3-70b-versatile','llama-3.1-8b-instant'].filter((x,i,a)=>x&&a.indexOf(x)===i);
async function groq(env,model,system,msgs,json,max){
  const body={model,messages:[{role:'system',content:system},...msgs],temperature:.8,max_tokens:Math.min(max*2,2048)};if(json)body.response_format={type:'json_object'};
  let r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+env.GROQ_KEY},body:JSON.stringify(body)});
  if(r.status===400&&json){delete body.response_format;r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+env.GROQ_KEY},body:JSON.stringify(body)})}
  if(!r.ok)throw new Error('groq '+r.status);const j=await r.json();const t=String((((j.choices||[])[0]||{}).message||{}).content||'').replace(/<think>[\s\S]*?<\/think>/g,'').trim();if(!t)throw new Error('groq empty');return t}
// OpenRouter (secret OPENROUTER_KEY). Free models only (ids ending in :free, or the openrouter/free router), so it never costs money.
// OR_MODELS (comma list) can override the models without touching this code.
const OR_MODELS=env=>String(env.OR_MODELS||'openrouter/free,meta-llama/llama-3.3-70b-instruct:free,deepseek/deepseek-chat-v3-0324:free,google/gemma-3-27b-it:free').split(',').map(x=>x.trim()).filter(x=>x==='openrouter/free'||x.endsWith(':free'));
async function openrouter(env,model,system,msgs,json,max){
  const body={model,messages:[{role:'system',content:system},...msgs.map(m=>({role:m.role==='assistant'?'assistant':'user',content:m.content}))],max_tokens:Math.max(max,512)};
  const r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+env.OPENROUTER_KEY,'X-Title':'Big Plans'},body:JSON.stringify(body)});
  if(!r.ok)throw new Error('openrouter '+r.status);const j=await r.json();const t=String((((j.choices||[])[0]||{}).message||{}).content||'').replace(/<think>[\s\S]*?<\/think>/g,'').trim();if(!t)throw new Error('openrouter empty');return t}
const READY=env=>[env.GEMINI_KEY&&'gemini',env.GROQ_KEY&&'groq',env.OPENROUTER_KEY&&'openrouter',env.AI&&'cloudflare'].filter(Boolean);
async function cfai(env,system,msgs,max){const r=await env.AI.run(env.CF_MODEL||'@cf/meta/llama-3.1-8b-instruct',{messages:[{role:'system',content:system},...msgs],max_tokens:Math.min(max,1200)});
  const t=(r&&(r.response||r.result&&r.result.response))||'';if(!String(t).trim())throw new Error('cf empty');return String(t).trim()}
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
    if(am&&req.method==='GET')return new Response(JSON.stringify({ready:READY(env)}),{headers:{...c,'content-type':'application/json','cache-control':'no-store'}});
    if(am&&req.method==='POST'){
      const jh={...c,'content-type':'application/json','cache-control':'no-store'};let b;
      try{b=JSON.parse((await req.text()).slice(0,40000))}catch(e){return new Response('{"error":"bad json"}',{status:400,headers:jh})}
      const system=String(b.system||'').slice(0,6000),max=Math.min(Math.max(+b.max||800,100),1500);
      const msgs=(Array.isArray(b.messages)?b.messages:[]).slice(-12).map(m=>({role:m&&m.role==='assistant'?'assistant':'user',content:String((m&&m.content)||'').slice(0,6000)})).filter(m=>m.content);
      if(!msgs.length)return new Response('{"error":"empty"}',{status:400,headers:jh});
      const day=new Date(Date.now()+3*36e5).toISOString().slice(0,10),qk='q:'+am[1]+':'+day,n=+(await env.SUBS.get(qk)||0);
      if(n>=(+env.AI_DAILY||80))return new Response('{"error":"daily limit"}',{status:429,headers:jh});
      await env.SUBS.put(qk,String(n+1),{expirationTtl:172800});
      let text='',src='',why=[];const ready=READY(env),pref=['gemini','groq','openrouter','cloudflare'].includes(b.prefer)?b.prefer:'';
      const order=[pref,'gemini','groq','openrouter','cloudflare'].filter((x,i,a)=>x&&a.indexOf(x)===i&&ready.includes(x));
      for(const p of order){if(text)break;
        if(p==='gemini')for(const m of GEM_MODELS(env)){try{text=await gemini(env,m,system,msgs,!!b.json,max);src='gemini';break}catch(e){why.push(m+': '+e.message)}}
        if(p==='groq')for(const m of GROQ_MODELS(env)){try{text=await groq(env,m,system,msgs,!!b.json,max);src='groq';break}catch(e){why.push(m+': '+e.message)}}
        if(p==='openrouter')for(const m of OR_MODELS(env)){try{text=await openrouter(env,m,system,msgs,!!b.json,max);src='openrouter';break}catch(e){why.push(m+': '+e.message)}}
        if(p==='cloudflare'){try{text=await cfai(env,system,msgs,max);src='cloudflare'}catch(e){why.push('cloudflare: '+e.message)}}}
      if(!text)return new Response(JSON.stringify({error:'no ai',ready,why:ready.length?why:['Add GEMINI_KEY, GROQ_KEY or OPENROUTER_KEY, or a Workers AI binding named AI']}),{status:503,headers:jh});
      return new Response(JSON.stringify({text,src,ready,picked:pref||'auto',left:(+env.AI_DAILY||80)-n-1}),{headers:jh});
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
    if(req.method!=='POST')return new Response('Big Plans push worker v2',{headers:c});let b;try{b=await req.json()}catch(e){return new Response('bad json',{status:400,headers:c})}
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
