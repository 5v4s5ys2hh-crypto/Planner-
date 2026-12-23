/* Big Plans: money by hand.
   - Quick add: amount, spent or received, what for, category (or let the app guess), date, cash or card.
   - Tap any entry to edit it or delete it (deletions are remembered so a merge doesn't bring them back).
   - Daily allowance on the Money tab: monthly budget / days in month, minus what you spent today.
   - Category limits and repeating items (rent, subscriptions) added automatically each month. */
const MONEY={type:'out',edit:null,
 f:n=>(+n||0).toLocaleString('en-US',{maximumFractionDigits:2}),
 guess(t){t=String(t||'');for(const [c,re] of KW)if(re.test(t))return c;return'Other'},
 daily(){const now=new Date(),dim=new Date(now.getFullYear(),now.getMonth()+1,0).getDate(),m=TODAY.slice(0,7),tx=S.money.tx.filter(t=>t.type==='out'),b=S.money.budget||0;
  const daily=b?b/dim:0,today=tx.filter(t=>t.date===TODAY).reduce((a,t)=>a+t.amt,0),month=tx.filter(t=>t.date.startsWith(m)).reduce((a,t)=>a+t.amt,0),daysLeft=dim-now.getDate()+1;
  return{daily,today,left:daily-today,fair:b?(b-(month-today))/daysLeft:0}},
 /* spent per month: six months ending now (or at the month being viewed when it is older) */
 months(sel){const t=TODAY.slice(0,7),d=new Date(+t.slice(0,4),+t.slice(5)-1,1),s=new Date(+sel.slice(0,4),+sel.slice(5)-1,1),end=sel>t?s:(d-s)/864e5>160?s:d,L=[];
  for(let i=5;i>=0;i--){const x=new Date(end.getFullYear(),end.getMonth()-i,1),id=ds(x).slice(0,7),v=S.money.tx.reduce((a,q)=>a+(q.type==='out'&&q.date.startsWith(id)?q.amt:0),0);L.push({id,v,l:x.toLocaleDateString('en-GB',{month:'narrow'}),on:id===sel,t:x.toLocaleDateString('en-GB',{month:'long'})+': '+MONEY.f(Math.round(v))+' SAR spent'})}return L},
 hero(){const d=MONEY.daily();if(!S.money.budget||mon!==TODAY.slice(0,7))return'';
  return`<div class="mday">${MO.dial('mleft',d.daily?d.left/d.daily:0,`<b style="${d.left<0?'color:#c0392b':''}">${MO.num('mleftn',Math.round(d.left),'c')}</b><small>SAR left<br>today</small>`,{ticks:48,size:128,color:d.left<d.daily*.25?'#c0392b':''})}<div class="sp"><div class="help" style="margin:0 0 10px">${MONEY.f(Math.round(d.daily))} SAR a day keeps you inside your budget.</div><div class="lbl" style="margin:0">From here on</div><div style="font:600 24px 'Crimson Pro'">${MO.num('mfair',Math.max(0,Math.round(d.fair)),'c')} <small style="font-size:12px">SAR</small></div><div class="help" style="margin:0">a day for the rest of the month</div></div></div>`},
 quick(){const t=MONEY.type;return`<h3>Add money</h3><div class="card"><div class="seg"><button class="${t==='out'?'on':''}" data-act="qaType" data-v="out">Spent</button><button class="${t==='in'?'on':''}" data-act="qaType" data-v="in">Received</button></div>
 <div class="row" style="gap:8px;margin-top:10px"><input type="number" inputmode="decimal" id="qaAmt" placeholder="0.00" style="font:600 26px 'Crimson Pro';max-width:150px"><span class="help" style="margin:0">SAR</span></div>
 <input type="text" id="qaWhat" placeholder="${t==='out'?'What for? (e.g. Starbucks, taxi)':'From? (e.g. salary, refund)'}" style="margin-top:8px">
 <div class="grid2" style="margin-top:8px"><div><span class="lbl">category</span><select id="qaCat"><option value="">Guess for me</option>${CATS.map(c=>`<option>${c}</option>`).join('')}</select></div><div><span class="lbl">date</span><input type="date" id="qaDate" value="${TODAY}"></div></div>
 <div class="grid2" style="margin-top:8px"><div><span class="lbl">paid with</span><select id="qaPay"><option>Card</option><option>Cash</option><option>Transfer</option><option>Other</option></select></div><div><span class="lbl">note</span><input type="text" id="qaNote" placeholder="Optional"></div></div>
 <button class="btn" data-act="qaAdd" style="width:100%;margin-top:12px">Add</button></div>`},
 row(t){if(MONEY.edit===t.id)return MONEY.form(t);return`<div class="tx" data-act="txEdit" data-v="${t.id}" style="cursor:pointer"><div class="sp"><div>${esc(t.merchant||t.cat)}${t.rec?' <span class="help" style="margin:0">↻</span>':''}</div><div class="help">${fmt(parse(t.date))} · ${esc(t.cat)}${t.pay?' · '+esc(t.pay):''}${t.note?' · '+esc(t.note):''}</div></div><div class="a ${t.type==='in'?'pos':''}">${t.type==='in'?'+':'−'}${MONEY.f(t.amt)}</div></div>`},
 form(t){return`<div class="txe"><div class="grid2"><div><span class="lbl">amount</span><input type="number" inputmode="decimal" id="teAmt" value="${t.amt}"></div><div><span class="lbl">date</span><input type="date" id="teDate" value="${t.date}"></div></div>
 <span class="lbl">what for</span><input type="text" id="teWhat" value="${esc(t.merchant||'')}">
 <div class="grid2"><div><span class="lbl">type</span><select id="teType"><option value="out" ${t.type==='out'?'selected':''}>Spent</option><option value="in" ${t.type==='in'?'selected':''}>Received</option></select></div><div><span class="lbl">category</span><select id="teCat">${CATS.map(c=>`<option ${c===t.cat?'selected':''}>${c}</option>`).join('')}</select></div></div>
 <span class="lbl">note</span><input type="text" id="teNote" value="${esc(t.note||'')}">
 <div class="row" style="gap:6px;margin-top:10px"><button class="btn sm" data-act="txSave" data-v="${t.id}">Save</button><button class="btn alt sm" data-act="txEdit" data-v="">Cancel</button><span class="sp"></span><button class="btn alt sm" data-act="delTx" data-v="${t.id}" style="color:#c0392b">Delete</button></div></div>`},
 catLine(c,v,mx){const lim=(S.money.limits||{})[c],over=lim&&v>lim;return`<div style="margin:8px 0"><div class="row"><span class="sp">${c}</span><b ${over?'style="color:#c0392b"':''}>${MONEY.f(v)}${lim?` <small class="help" style="margin:0">/ ${MONEY.f(lim)}</small>`:''}</b></div><div class="bar"><i data-mo="w" data-mk="cat:${c}" style="width:${Math.min(100,lim?v/lim*100:v/mx*100).toFixed(1)}%;background:${over?'#c0392b':CATCOL[c]}"></i></div></div>`},
 extras(){const L=S.money.limits||{},R=S.money.rec||[];
  return`<details class="card"><summary style="font-weight:600;color:var(--accent)">Category limits</summary><div class="help">Set a monthly limit for any category. Its bar turns red when you go over.</div>${CATS.filter(c=>c!=='Income').map(c=>`<div class="row" style="gap:8px;margin-top:6px"><span class="sp">${c}</span><input type="number" inputmode="decimal" data-k="money.limits.${c}" data-num value="${L[c]||''}" placeholder="No limit" style="max-width:120px"></div>`).join('')}</details>
 <details class="card"><summary style="font-weight:600;color:var(--accent)">Repeating (rent, subscriptions, salary)</summary><div class="help">Added automatically on the same day each month.</div>
 ${R.map(r=>`<div class="tx"><div class="sp"><div>${esc(r.merchant)}</div><div class="help">Day ${r.day} each month · ${esc(r.cat)}</div></div><div class="a ${r.type==='in'?'pos':''}">${r.type==='in'?'+':'−'}${MONEY.f(r.amt)}</div><button class="x" data-act="recDel" data-v="${r.id}" aria-label="Remove">×</button></div>`).join('')}
 <div class="grid2" style="margin-top:8px"><div><span class="lbl">what</span><input type="text" id="rcWhat" placeholder="e.g. Rent"></div><div><span class="lbl">amount</span><input type="number" inputmode="decimal" id="rcAmt" placeholder="0"></div></div>
 <div class="grid2"><div><span class="lbl">day of month</span><input type="number" inputmode="numeric" id="rcDay" min="1" max="28" value="1"></div><div><span class="lbl">type</span><select id="rcType"><option value="out">Spent</option><option value="in">Received</option></select></div></div>
 <span class="lbl">category</span><select id="rcCat">${CATS.map(c=>`<option ${c==="Bills"?"selected":""}>${c}</option>`).join('')}</select><button class="btn sm" data-act="recAdd" style="margin-top:10px">Add repeating item</button></details>`},
 /* Add this month's repeating items once their day has come (never twice, even after a merge). */
 runRec(){const R=S.money.rec||[];if(!R.length)return;const m=TODAY.slice(0,7),dnow=+TODAY.slice(8);let add=0;
  R.forEach(r=>{const id='rc-'+r.id+'-'+m;if(dnow<r.day||S.money.tx.some(t=>t.id===id)||(S.cdel||{})[id])return;S.money.tx.push({id,date:m+'-'+String(r.day).padStart(2,'0'),amt:r.amt,type:r.type,merchant:r.merchant,cat:r.cat,note:'',rec:1,ts:Date.now()});add++});
  if(add)save()}
};
const _vMoney=vMoney;
vMoney=function(){MONEY.runRec();let h=_vMoney();
 h=h.replace('<h3>Add from a bank message</h3>',MONEY.quick()+'<h3>Add from a bank message</h3>').replace(/<button class="btn alt sm" data-act="manual">Add by hand<\/button>/,'');
 h=h.replace('<!--MHERO-->',MONEY.hero());return h};
Object.assign(A,{
 qaType(v){MONEY.type=v;render(1)},mgo(v){mon=v;MONEY.edit=null;render(1)},
 qaAdd(){const amt=parseFloat(($('qaAmt')||{}).value);if(!(amt>0)){$('qaAmt').focus();return}const what=TR.tidy(($('qaWhat')||{}).value,60),cat=($('qaCat')||{}).value||(MONEY.type==='in'?'Income':MONEY.guess(what)),date=($('qaDate')||{}).value||TODAY;
  S.money.tx.push({id:uid(),date,amt:Math.round(amt*100)/100,type:MONEY.type,merchant:what,cat,pay:($('qaPay')||{}).value||'',note:TR.tidy(($('qaNote')||{}).value,120),ts:Date.now()});save();mon=date.slice(0,7);render(1);
  try{if(window.PlannerGlass)PlannerGlass.toast((MONEY.type==='out'?'Spent ':'Received ')+MONEY.f(amt)+' SAR added','success')}catch(e){}},
 txEdit(v){MONEY.edit=v||null;render(1)},
 txSave(v){const t=S.money.tx.find(x=>x.id===v);if(!t)return;const a=parseFloat($('teAmt').value);if(a>0)t.amt=Math.round(a*100)/100;t.date=$('teDate').value||t.date;t.merchant=TR.tidy($('teWhat').value,60);t.type=$('teType').value;t.cat=$('teCat').value;t.note=TR.tidy($('teNote').value,120);t.mod=Date.now();MONEY.edit=null;save();render(1)},
 async delTx(v){const t=S.money.tx.find(x=>x.id===v);if(!t)return;if(!(await SAFE.ask('Delete this entry?',`${t.merchant||t.cat}: ${MONEY.f(t.amt)} SAR on ${t.date}`,'Delete')))return;S.money.tx=S.money.tx.filter(x=>x.id!==v);(S.cdel=S.cdel||{})[v]=Date.now();MONEY.edit=null;save();render(1)},
 recAdd(){const amt=parseFloat($('rcAmt').value),what=TR.tidy($('rcWhat').value,60),d=Math.min(28,Math.max(1,parseInt($('rcDay').value)||1));if(!(amt>0)||!what)return;(S.money.rec=S.money.rec||[]).push({id:uid(),merchant:what,amt,day:d,type:$('rcType').value,cat:$('rcCat').value});save();MONEY.runRec();render(1)},
 recDel(v){S.money.rec=(S.money.rec||[]).filter(r=>r.id!==v);save();render(1)}});
