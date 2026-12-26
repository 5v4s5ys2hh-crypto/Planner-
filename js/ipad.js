/* v32: iPad layout (side menu and two columns on wide screens) and the Year in moods grid. */

/* ---------- side menu on wide screens (iPad Pro, landscape iPad) ---------- */
function sideHTML(){return `<div class="sbrand"><img src="icons/icon-180.png" alt=""><div><b>${S.rtl?'خطط كبيرة':'Big Plans'}</b><small>2027 planner &amp; journal</small></div></div>
 ${TABS.map(t=>`<button class="${tab===t[0]?'on':''}" data-act="tab" data-v="${t[0]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${t[2]}</svg><span>${esc(S.rtl&&typeof AR!=='undefined'&&AR[t[1]]?AR[t[1]]:t[1])}</span></button>`).join('')}
 <button class="sset" data-act="settings"><span>⚙</span><span>Settings</span></button>`}
const _renderNavI=renderNav;
renderNav=function(){_renderNavI();let s=$('side');if(!s){s=document.createElement('aside');s.id='side';document.body.appendChild(s)}s.innerHTML=sideHTML()};
const _renderI=render;
render=function(keep){_renderI(keep);app.dataset.tab=tab;const y=scrollY;padGo(keep);if(keep)scrollTo(0,y)};
/* iPad: a side menu and two real columns. CSS columns are not used on purpose: Safari cuts or hides glass cards inside
   them. Each block keeps its place while you tap, so nothing jumps. On a phone nothing here changes the page. */
const PAD={min:760,mem:{},
 lay(root,key,keep,c){if(!root||innerWidth<PAD.min||root.querySelector(':scope>.pad2'))return;
  const is=(e,s)=>e&&s&&e.matches(s),K=[...root.children],runs=[];let run=null;
  const next=i=>{for(let j=i;j<K.length;j++)if(K[j].offsetHeight||is(K[j],c.head))return j;return -1};
  for(let i=0;i<K.length;i++){const e=K[i];
   if(run&&run.length&&(!e.offsetHeight||is(e,c.glue)||(is(run[run.length-1][0],c.fold)&&is(e,c.block)&&!is(e,c.fold)))){run[run.length-1].push(e);continue}
   if(is(e,c.head)){ // a heading with one card under it moves as one piece; a heading with several stays above them
    let j=next(i+1);const g=[e];while(j>0&&is(K[j],c.sub)){g.push(K[j]);j=next(j+1)}
    const one=q=>q>0&&is(K[q],c.block)&&!is(K[q],c.fold);let k=-1,z=j,t=0;if(one(j)){t=1;k=next(j+1);while(t<(c.sec||1)&&one(k)){z=k;t++;k=next(k+1)}}if(t&&!one(k)&&!(k>0&&is(K[k],c.block))){j=z;for(let m=i+1;m<=j;m++)if(!g.includes(K[m]))g.push(K[m]);if(!run)runs.push(run=[]);run.push(g);i=j;continue}
    run=null;continue}
   if(!is(e,c.block)){run=null;continue}
   if(!run)runs.push(run=[]);run.push([e])}
  runs.forEach((B,n)=>{if(B.length<2)return;const w=document.createElement('div'),C=[0,1].map(()=>{const d=document.createElement('div');d.className='padc';return d});w.className='pad2';w.append(...C);root.insertBefore(w,B[0][0]);
   const id=key+'/'+n,old=PAD.mem[id];let S;
   if(keep&&old&&old.length===B.length)S=old;
   else if(keep&&old===null)S=null;
   else{B.forEach(b=>C[0].append(...b));const H=B.map(b=>b.reduce((a,e)=>a+e.offsetHeight+14,0)),h=[0,0];let p=1;
    if(H.length===2&&H[0]>H[1]*4)S=null; // one long card and one small line: better under each other, over the full width
    // left, right, left, right, unless one side is clearly longer. The last one always goes to the shorter side.
    else S=H.map((x,i)=>{const d=h[0]-h[1],k=i&&(Math.abs(d)>40||i===H.length-1)?(d<=0?0:1):1-p;p=k;h[k]+=x;return k});
    PAD.mem[id]=S}
   if(!S){w.replaceWith(...B.flat());return}
   B.forEach((b,i)=>C[S[i]].append(...b))})}};
addEventListener('scroll',()=>document.documentElement.classList.toggle('scr',scrollY>8),{passive:true});
const PADC={block:'.card,textarea',head:'h3',sub:'p.help,div.help',glue:'.btn,textarea+.row',fold:'.xfold',sec:3};
function padGo(keep){PAD.lay(app,tab,keep,PADC);[...app.querySelectorAll(':scope>div:not([class])')].forEach((e,i)=>PAD.lay(e,tab+'d'+i,keep,PADC))}
{let w0=innerWidth>=PAD.min;addEventListener('resize',()=>{const w=innerWidth>=PAD.min;if(w!==w0){w0=w;const e=document.activeElement;if(!(e&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)))render(1)}})}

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
