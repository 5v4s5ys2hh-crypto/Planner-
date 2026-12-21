/* v32: iPad layout (side menu and two columns on wide screens) and the Year in moods grid. */

/* ---------- side menu on wide screens (iPad Pro, landscape iPad) ---------- */
function sideHTML(){return `<div class="sbrand"><img src="icons/icon-180.png" alt=""><div><b>${S.rtl?'خطط كبيرة':'Big Plans'}</b><small>2027 planner &amp; journal</small></div></div>
 ${TABS.map(t=>`<button class="${tab===t[0]?'on':''}" data-act="tab" data-v="${t[0]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${t[2]}</svg><span>${esc(S.rtl&&typeof AR!=='undefined'&&AR[t[1]]?AR[t[1]]:t[1])}</span></button>`).join('')}
 <button class="sset" data-act="settings"><span>⚙</span><span>Settings</span></button>`}
const _renderNavI=renderNav;
renderNav=function(){_renderNavI();let s=$('side');if(!s){s=document.createElement('aside');s.id='side';document.body.appendChild(s)}s.innerHTML=sideHTML()};
const _renderI=render;
render=function(keep){_renderI(keep);app.dataset.tab=tab};

/* ---------- Year in moods ---------- */
let yYear=null;
function yearGrid(){const y=yYear||+String(cur).slice(0,4),pal=typeof moodPal==='function'?moodPal():['#f7ecea','#e7b9bd','#c98591','#9a4a5c','#4e1626'];
 const M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];let rows='',n=0,sum=0;const per=[];
 for(let m=0;m<12;m++){const dim=new Date(y,m+1,0).getDate();let cells='',ms=0,mn=0;
  for(let d=1;d<=31;d++){if(d>dim){cells+='<i class="yx"></i>';continue}const k=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,mo=S.days[k]&&+S.days[k].mood||0;
   if(mo){n++;sum+=mo;ms+=mo;mn++}cells+=`<i data-act="openDay" data-v="${k}" style="${mo?'background:'+pal[mo-1]:''}" title="${k}"></i>`}
  per.push(mn?ms/mn:0);rows+=`<span class="ym">${M[m]}</span><div class="yr">${cells}</div>`}
 const best=per.indexOf(Math.max(...per)),avg=n?(sum/n):0;
 return `<div class="card ygrid"><div class="row"><button class="iconbtn" data-act="yShift" data-v="-1" aria-label="Previous year">‹</button><div class="sp" style="text-align:center"><div class="lbl" style="margin:0">year in moods</div><b class="yy">${y}</b></div><button class="iconbtn" data-act="yShift" data-v="1" aria-label="Next year">›</button></div>
 <div class="help" style="text-align:center;margin:2px 0 10px">Every square is a day. It takes the colour of your mood.</div>
 <div class="ywrap">${rows}</div>
 <div class="yleg">${['Low','Meh','Okay','Good','Great'].map((l,i)=>`<span><i style="background:${pal[i]}"></i>${l}</span>`).join('')}</div>
 <div class="ystats"><div><b>${n}</b><small>days logged</small></div><div><b>${avg?avg.toFixed(1):'–'}</b><small>average mood</small></div><div><b>${per[best]?M[best]:'–'}</b><small>best month</small></div></div></div>`}
const _vMoodT=vMoodT;
vMoodT=function(back){return _vMoodT(back)+yearGrid()};
A.yShift=function(v){yYear=(yYear||+String(cur).slice(0,4))+(+v);render(1)};
