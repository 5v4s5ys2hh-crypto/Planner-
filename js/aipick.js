/* v34: choose which AI answers each part of Big Plans. "Auto" = Gemini first, then Groq.
   Keys live only in Cloudflare (Worker → Settings → Variables and Secrets): GEMINI_KEY, GROQ_KEY and OPENROUTER_KEY. */
if(!S.aiPick||typeof S.aiPick!=='object')S.aiPick={};
const AIP_TASKS=[['coach','Coach chat & weekly challenge'],['tarot','Tarot readings'],['welcome','Welcome line']];
const AIP_OPTS=[['','Auto'],['gemini','Gemini'],['groq','Groq'],['openrouter','OpenRouter']];
let aipReady=null,aipMsg='';
function aiPickBlock(){return `<span class="lbl">which AI answers</span><div class="help">Auto tries Gemini first, then Groq, then OpenRouter (free models only), then Cloudflare’s own AI. Pick one to try it first.</div>
 ${AIP_TASKS.map(([k,l])=>`<div class="help" style="margin:10px 0 4px;color:var(--ink)">${l}</div><div class="seg">${AIP_OPTS.map(([v,n])=>`<button class="${(S.aiPick[k]||'')===v?'on':''}" data-act="aiPick" data-v="${k}:${v}">${n}</button>`).join('')}</div>`).join('')}
 <button class="btn sm" data-act="aiCheck" style="margin-top:10px">Check my AIs</button>${aipMsg?`<div class="help">${esc(aipMsg)}</div>`:''}`}
const _settingsA=settings;
settings=function(){const h=_settingsA(),k='<span class="lbl">layout</span>',i=h.indexOf(k);return i<0?h:h.slice(0,i)+aiPickBlock()+h.slice(i)};
Object.assign(A,{
 aiPick(v){const[k,p]=String(v).split(':');S.aiPick[k]=p||'';skinRefresh()},
 // Really asks each AI one tiny question, so "ready" means it answered just now.
 async aiCheck(){const u=PN.url();if(!u){aipMsg='Set the Worker address under Notifications first.';skinRefresh();return}
  const say=t=>{aipMsg=t;skinRefresh()};say('Checking…');const N={gemini:'Gemini',groq:'Groq',openrouter:'OpenRouter',cloudflare:'Cloudflare'};
  try{const at=u+'/ai/'+PN.tok(),o={credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'};let j={};try{j=JSON.parse(await(await fetch(at,o)).text())}catch(e){if(e&&e.name==='NetError')throw e}
   if(!Array.isArray(j.ready)){say('Your Worker has the old code. Settings, Help and repair shows how to update it.');return}
   if(!j.ready.length){say('No AI key in your Worker yet. Settings, Help and repair shows how to add one.');return}
   const R=[];for(const p of j.ready){say(R.concat('Asking '+N[p]+'…').join(' · '));let a={},st=0;try{const r=await fetch(at,Object.assign({method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify({system:'Reply with one word.',messages:[{role:'user',content:'Say OK'}],max:100,prefer:p,only:true})},o));st=r.status;a=await r.json()}catch(e){}
    const w=String((a.why||[]).join(' '));R.push(N[p]+(a.src===p?' works ✓':st===429?': today’s limit is used up':/\b429\b/.test(w)?': free limit used up for now, it comes back by itself':/\b40[13]\b|api key/i.test(w)?': key refused, make a new one':': not answering'))}
   say(R.join(' · ')+(j.v>=3?'':'. Your Worker has older code that asks for retired AI models. Settings, Help and repair shows how to update it.'))}
  catch(e){say('Couldn’t reach your Worker. Check you’re online, then try again.')}}
});
