/* v34: choose which AI answers each part of Big Plans. "Auto" = Gemini first, then Groq.
   Keys live only in Cloudflare (Worker → Settings → Variables and Secrets): GEMINI_KEY, GROQ_KEY and OPENROUTER_KEY. */
if(!S.aiPick||typeof S.aiPick!=='object')S.aiPick={};
const AIP_TASKS=[['coach','Coach chat & weekly challenge'],['tarot','Tarot readings'],['welcome','Welcome line']];
const AIP_OPTS=[['','Auto'],['gemini','Gemini'],['groq','Groq'],['openrouter','OpenRouter']];
let aipReady=null,aipMsg='';
function aiPickBlock(){return `<span class="lbl">which AI answers</span><div class="help">Auto tries Gemini first, then Groq, then OpenRouter (free models only), then Cloudflare’s own AI. Pick one to try it first.</div>
 ${AIP_TASKS.map(([k,l])=>`<div class="help" style="margin:10px 0 4px;color:var(--ink)">${l}</div><div class="seg">${AIP_OPTS.map(([v,n])=>`<button class="${(S.aiPick[k]||'')===v?'on':''}" data-act="aiPick" data-v="${k}:${v}">${n}</button>`).join('')}</div>`).join('')}
 <button class="btn sm" data-act="aiCheck" style="margin-top:10px">Check which AI keys are ready</button>${aipMsg?`<div class="help">${esc(aipMsg)}</div>`:''}`}
const _settingsA=settings;
settings=function(){const h=_settingsA(),k='<span class="lbl">layout</span>',i=h.indexOf(k);return i<0?h:h.slice(0,i)+aiPickBlock()+h.slice(i)};
Object.assign(A,{
 aiPick(v){const[k,p]=String(v).split(':');S.aiPick[k]=p||'';skinRefresh()},
 async aiCheck(){const u=PN.url();if(!u){aipMsg='Set the Worker address under Notifications first.';skinRefresh();return}
  aipMsg='Checking…';skinRefresh();
  try{const r=await fetch(u+'/ai/'+PN.tok(),{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});let j={};try{j=JSON.parse(await r.text())}catch(e){}
   if(!Array.isArray(j.ready))aipMsg='Your Worker has the old code. Update it (steps in the chat), then check again.';
   else{const has=x=>j.ready.includes(x)?'ready ✓':'no key yet';aipMsg=`Gemini: ${has('gemini')} · Groq: ${has('groq')} · OpenRouter: ${has('openrouter')} · Cloudflare backup: ${j.ready.includes('cloudflare')?'ready ✓':'off'}`}}
  catch(e){aipMsg='Couldn’t reach your Worker. Check you’re online, then try again.'}skinRefresh()}
});
