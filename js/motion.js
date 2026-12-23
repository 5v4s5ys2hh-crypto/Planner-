/* Motion kit: small movements that show what changed.
   Rolling numbers, tick dial, segmented bars, bar chart, stars, card flip, button that turns into a tick, colour wash.
   How it works: screens are redrawn as plain HTML that is always correct on its own. After each redraw MO.scan() compares
   every marked piece with the value it had before and moves it from old to new. If motion is off (Reduce Motion, the app's own
   switch, or anything goes wrong) you simply see the right values straight away.
   Kept light: nothing loops, only pieces on screen move, everything ends within about a second. */
const MO=(()=>{
 const last=new Map(),reduce=matchMedia('(prefers-reduced-motion: reduce)'),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 let offFn=()=>false,click=null,io=null;
 const off=()=>{try{return reduce.matches||!!offFn()||!Element.prototype.animate}catch(e){return true}};
 const OUT='cubic-bezier(.2,.8,.2,1)',SPRING='cubic-bezier(.3,1.5,.5,1)',clamp=x=>Math.max(0,Math.min(1,+x||0));
 const fmt={i:v=>String(Math.round(v)),c:v=>Math.round(v).toLocaleString('en-US'),d:v=>v.toLocaleString('en-US',{maximumFractionDigits:2}),p:v=>Math.round(v)+'%'};

 /* ---- pieces (each returns HTML) ---- */
 /* number: f = i (1234), c (1,234), d (1,234.5), p (12%) ; big changes count through, small ones roll digit by digit */
 const num=(k,v,f='c')=>`<span class="mo-n" data-mo="n" data-mk="${esc(k)}" data-v="${+v||0}" data-f="${f}">${fmt[f](+v||0)}</span>`;
 /* any short text that should slide when it changes */
 const text=(k,s,cls)=>`<span class="mo-t ${cls||''}" data-mo="t" data-mk="${esc(k)}" data-v="${esc(s)}">${esc(s)}</span>`;
 /* segmented bar: one piece per thing to do (or 10 pieces when there are many) */
 const seg=(k,done,total,o={})=>{const n=o.n||(total>0&&total<=20?total:10),x=total>0?done/total*n:0;let h='';for(let i=0;i<n;i++)h+=`<i style="--p:${clamp(x-i).toFixed(3)}"></i>`;
  return`<span class="mo-seg${total>0&&done>=total?' full':''} ${o.cls||''}" data-mo="s" data-mk="${esc(k)}" data-v="${x.toFixed(3)}" role="img" aria-label="${esc(o.label||done+' of '+total)}"${o.color?` style="--mo:${o.color}"`:''}>${h}</span>`};
 /* dial made of ticks; inner HTML sits in the middle */
 const dial=(k,p,inner,o={})=>{const n=o.ticks||44,arc=o.arc||270,a0=-arc/2,on=Math.round(clamp(p)*n);let h='';
  for(let i=0;i<n;i++){const a=(a0+(arc===360?i*360/n:i*arc/(n-1)))*Math.PI/180,s=Math.sin(a),c=-Math.cos(a),r1=o.r1||39;h+=`<line x1="${(50+s*r1).toFixed(2)}" y1="${(50+c*r1).toFixed(2)}" x2="${(50+s*48).toFixed(2)}" y2="${(50+c*48).toFixed(2)}"${i<on?' class="on"':''}/>`}
  return`<span class="mo-dial ${o.cls||''}" data-mo="d" data-mk="${esc(k)}" data-v="${on}" style="${o.size?`width:${o.size}px;height:${o.size}px;`:''}${o.color?`--mo:${o.color}`:''}"><svg viewBox="0 0 100 100" aria-hidden="true">${h}</svg><span class="mo-mid">${inner||''}</span></span>`};
 /* bar chart: [{l:label, v:value, id, on, t:title}] ; act = [attribute, name] makes each bar tappable */
 const bars=(k,L,act)=>{const mx=Math.max(1,...L.map(x=>x.v)),tag=act?'button':'span';
  return`<span class="mo-bars" data-mo="b" data-mk="${esc(k)}">${L.map(x=>`<${tag} class="mo-bar${x.on?' on':''}"${act?` ${act[0]}="${act[1]}" data-v="${esc(x.id)}" aria-pressed="${!!x.on}"`:''} aria-label="${esc(x.t||x.l+': '+x.v)}"><span class="mo-col"><i style="--p:${x.v>0?Math.max(.06,x.v/mx).toFixed(3):'.03'}"></i></span><small>${esc(x.l)}</small></${tag}>`).join('')}</span>`};
 const STAR='M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4L2.8 9.300l6.400-.8z';
 const stars=(k,n,of=5)=>`<span class="mo-stars" data-mo="r" data-mk="${esc(k)}" data-v="${n}" role="img" aria-label="${n} of ${of} stars">${Array.from({length:of},(_,i)=>`<svg viewBox="0 0 24 24" class="${i<n?'on':''}"><path d="${STAR}"/></svg>`).join('')}</span>`;

 /* ---- movement ---- */
 const an=(el,kf,o)=>{try{return el.animate(kf,Object.assign({duration:380,easing:OUT,fill:'backwards'},o))}catch(e){return null}};
 /* roll only the characters that differ, right-aligned, old one up and out, new one up and in */
 function roll(el,a,b,up=true){a=String(a);b=String(b);if(a===b){el.textContent=b;return}
  el._mo=(el._mo||0)+1;const my=el._mo,s=up?1:-1,n=b.length;el.textContent='';el.setAttribute('aria-label',b);let i=0;
  for(;i<n;i++){const nw=b[i],od=a[a.length-n+i]||'',c=document.createElement('span');c.setAttribute('aria-hidden','true');
   if(nw===od){c.textContent=nw;el.appendChild(c);continue}
   c.className='mo-d';const w=document.createElement('mo-w');w.textContent=nw;c.appendChild(w);const dl=(n-1-i)*35;
   if(od){const o=document.createElement('mo-o');o.textContent=od;c.appendChild(o);an(o,[{transform:'none',opacity:1,filter:'blur(0)'},{transform:`translateY(${-60*s}%)`,opacity:0,filter:'blur(3px)'}],{duration:300,delay:dl,fill:'both'})}
   an(w,[{transform:`translateY(${60*s}%)`,opacity:0,filter:'blur(3px)'},{transform:'none',opacity:1,filter:'blur(0)'}],{duration:420,delay:dl+40});
   el.appendChild(c)}
  setTimeout(()=>{if(el._mo===my){el.textContent=b;el.removeAttribute('aria-label')}},460+n*35)}
 function count(el,from,to,f){el._mo=(el._mo||0)+1;const my=el._mo,t0=performance.now(),D=Math.min(900,420+Math.abs(Math.log10(Math.abs(to-from)+1))*150),F=fmt[f];el.setAttribute('aria-label',F(to));
  const step=t=>{if(el._mo!==my||!el.isConnected)return;const p=clamp((t-t0)/D),e=1-Math.pow(1-p,4);el.textContent=p<1?F(f==='d'?Math.round(from+(to-from)*e):from+(to-from)*e):F(to);if(p<1)requestAnimationFrame(step);else el.removeAttribute('aria-label')};
  el.textContent=F(from);requestAnimationFrame(step);setTimeout(()=>{if(el._mo===my)el.textContent=F(to)},D+250)}
 const RUN={
  n(el,prev){const v=+el.dataset.v,f=el.dataset.f,first=prev===undefined,p=first?0:prev;if(first&&v===0)return v;
   if(Math.abs(v-p)>20)count(el,p,v,f);else roll(el,first?'':fmt[f](p),fmt[f](v),v>=p);return v},
  t(el,prev){const v=el.dataset.v;if(prev===undefined)return v;const o=document.createElement('span');o.className='mo-old';o.textContent=prev;o.setAttribute('aria-hidden','true');const w=document.createElement('span');w.className='mo-new';w.textContent=v;el.textContent='';el.append(w,o);
   an(o,[{transform:'none',opacity:1,filter:'blur(0)'},{transform:'translateY(-14px)',opacity:0,filter:'blur(4px)'}],{duration:260,fill:'both'});an(w,[{transform:'translateY(16px)',opacity:0,filter:'blur(4px)'},{transform:'none',opacity:1,filter:'blur(0)'}],{duration:420,delay:90});
   setTimeout(()=>{if(el.contains(o))el.textContent=v},620);return v},
  s(el,prev){const v=+el.dataset.v,p=prev===undefined?0:prev,I=[...el.children],lo=Math.floor(Math.min(v,p));
   el.classList.add('mo-q');I.forEach((x,i)=>x.style.setProperty('--p',clamp(p-i)));void el.offsetWidth;el.classList.remove('mo-q');
   I.forEach((x,i)=>{const k=v>p?i-lo:Math.ceil(p)-1-i;x.style.setProperty('--d',Math.max(0,k)*Math.min(70,420/I.length)+'ms');x.style.setProperty('--p',clamp(v-i))});
   if(el.classList.contains('full')&&p<v){I.forEach((x,i)=>an(x,[{transform:'none'},{transform:'scaleY(2)'},{transform:'none'}],{duration:360,delay:260+i*45}))}return v},
  d(el,prev){const v=+el.dataset.v,p=prev===undefined?0:prev,L=[...el.querySelectorAll('line')],gap=Math.min(16,620/Math.max(1,Math.abs(v-p)));
   L.forEach((x,i)=>{x.style.transitionDuration='0s';x.classList.toggle('on',i<p)});void el.offsetWidth;L.forEach((x,i)=>{const k=v>p?i-p:p-1-i;x.style.transitionDuration='';x.style.transitionDelay=(k>0?k*gap:0)+'ms';x.classList.toggle('on',i<v)});return v},
  b(el,prev){const B=[...el.children],now=B.map(x=>[+getComputedStyle(x.querySelector('i')).getPropertyValue('--p'),x.classList.contains('on')]),same=prev&&prev.length===B.length;
   B.forEach((x,i)=>{const c=x.querySelector('i');c.style.transition='none';c.style.setProperty('--p',same?prev[i][0]:.03);x.classList.toggle('on',same?prev[i][1]:false)});void el.offsetWidth;
   B.forEach((x,i)=>{const c=x.querySelector('i');c.style.transition='';c.style.transitionDelay=(same?0:i*45)+'ms';c.style.setProperty('--p',now[i][0]);x.classList.toggle('on',now[i][1])});return now},
  r(el,prev){const v=+el.dataset.v;[...el.children].forEach((x,i)=>{if(i<v&&i>=(prev||0))an(x,[{transform:'none',fill:'rgba(128,128,128,.3)'},{transform:'scale(.7) rotate(-20deg)',fill:'#f2c230',offset:.25},{transform:'scale(1.28) rotate(5deg)',fill:'#f2c230',offset:.62},{transform:'none',fill:'#f2c230'}],{duration:460,delay:200+i*120,easing:'ease-out'})});return v},
  w(el,prev){const v=el.style.width||'0%';if(prev!==v){el.style.transition='none';el.style.width=prev===undefined?'0%':prev;void el.offsetWidth;el.style.transition='';el.style.width=v}return v}};
 const val=el=>{const t=el.dataset.mo;return t==='w'?el.style.width||'0%':t==='t'?el.dataset.v:t==='b'?null:+el.dataset.v};
 function run(el){const k=el.dataset.mk;try{last.set(k,RUN[el.dataset.mo](el,last.get(k)))}catch(e){last.delete(k)}}
 function scan(root){const L=(root||document).querySelectorAll('[data-mo]:not([data-md])');if(L.length){
   const quiet=off()||document.hidden,H=innerHeight,go=[],wait=[];
   const A=[...L].filter(el=>{const k=el.dataset.mk;if(quiet){last.set(k,el.dataset.mo==='b'?undefined:val(el));return false}
    return el.dataset.mo==='b'||!last.has(k)||last.get(k)!==val(el)}),R=A.map(el=>el.getBoundingClientRect());L.forEach(el=>{el.dataset.md='1'});
   A.forEach((el,i)=>{const r=R[i];(r.top<H&&r.bottom>0&&r.width?go:wait).push(el)});
   go.forEach(run);if(wait.length){if(!io&&'IntersectionObserver'in window)io=new IntersectionObserver(E=>E.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);if(e.target.isConnected&&!off())run(e.target)}}));if(io)wait.forEach(el=>io.observe(el))}}
  popped()}
 /* a little pop on the thing you just switched on */
 const ID=el=>['data-act','data-a','data-k'].map(a=>el.getAttribute(a)?`[${a}="${CSS.escape(el.getAttribute(a))}"]`:'').join('')+(el.getAttribute('data-v')!=null?`[data-v="${CSS.escape(el.getAttribute('data-v'))}"]`:'');
 const isOn=el=>el.checked===true||/(^|\s)(on|okb)(\s|$)/.test(el.className)||el.getAttribute('aria-checked')==='true'||/[✓★]/.test(el.textContent);
 addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act],[data-a],input[type=checkbox]');if(!el)return;click={el,sel:ID(el),t:performance.now(),on:el.type==='checkbox'?!el.checked:isOn(el),txt:el.textContent,x:e.clientX,y:e.clientY}},true);
 function popped(){const c=click;if(!c||performance.now()-c.t>700||off()||!c.sel)return;const el=document.querySelector(c.sel);if(!el||el===c.el)return;click=Object.assign({},c,{t:0});
  if(isOn(el)&&(!c.on||el.textContent!==c.txt)&&!el.closest('.seg,nav,.chips:not([style])'))an(el,[{transform:'scale(.82)'},{transform:'scale(1.1)',offset:.55},{transform:'none'}],{duration:380,easing:'ease-out'})}
 /* turn a card over: edge-on, swap what is on it, and round to the other side */
 let turning=false;
 function flip(sel,draw,back){const a=document.querySelector(sel);if(off()||!a){draw();return}if(turning)return;turning=true;const s=back?-1:1,P='perspective(1100px) ';
  const o=an(a,[{transform:P+'rotateY(0) scale(1)'},{transform:P+`rotateY(${90*s}deg) scale(.95)`}],{duration:170,easing:'cubic-bezier(.5,0,.9,.5)',fill:'forwards'});
  let done=false;const next=()=>{if(done)return;done=true;turning=false;draw();const b=document.querySelector(sel);if(b)an(b,[{transform:P+`rotateY(${-84*s}deg) scale(.95)`},{transform:P+`rotateY(${10*s}deg) scale(1)`,offset:.65},{transform:P+'rotateY(0) scale(1)'}],{duration:430,easing:'cubic-bezier(.15,.7,.3,1)'})};
  if(o)o.onfinish=next;setTimeout(next,260)}
 /* a button that says it worked, then goes back */
 function swap(btn,label,ms=1500){if(!btn||!btn.isConnected||btn.dataset.sw)return false;const old=btn.innerHTML,w=btn.offsetWidth;btn.dataset.sw='1';btn.style.minWidth=w+'px';
  const put=(h,plain)=>{btn.innerHTML='<span class="mo-sw"></span>';const s=btn.firstChild;if(plain)s.textContent=h;else s.innerHTML=h;if(!off())an(s,[{transform:'translateY(70%)',opacity:0,filter:'blur(3px)'},{transform:'none',opacity:1,filter:'blur(0)'}],{duration:320})};
  put(label,true);setTimeout(()=>{if(!btn.isConnected)return;put(old,false);setTimeout(()=>{if(btn.isConnected){btn.innerHTML=old;btn.style.minWidth='';delete btn.dataset.sw}},340)},ms);return true}
 /* redraw an open panel in place: no second slide-up, and it stays where you had scrolled to */
 const still=fn=>{const q='#sheet .sheet>div',a=document.querySelector(q),y=a?a.scrollTop:0;const r=fn();const b=a&&document.querySelector(q);if(b&&b!==a){b.style.animation='none';b.parentNode.style.animation='none';b.scrollTop=y}return r};
 /* change of colours that washes over the screen from where you tapped */
 function wash(fn0){const fn=()=>still(fn0);if(off()||!document.startViewTransition||document.hidden){fn();return}const h=document.documentElement,x=click?click.x:innerWidth/2,y=click?click.y:innerHeight/2,r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  h.style.setProperty('--wx',x+'px');h.style.setProperty('--wy',y+'px');h.style.setProperty('--wr',r+'px');h.classList.add('mo-wash');
  try{const t=document.startViewTransition(()=>{fn()});t.ready.catch(()=>{});t.updateCallbackDone.catch(()=>{});t.finished.catch(()=>{}).then(()=>h.classList.remove('mo-wash'))}catch(e){h.classList.remove('mo-wash');fn()}}
 /* direct updates between redraws (the focus clock) */
 function set(el,s){if(!el||el.dataset.now===s)return;const o=el.dataset.now||el.textContent;el.dataset.now=s;if(off()||document.hidden){el.textContent=s;return}roll(el,o,s,false)}
 function setDial(k,p){const el=document.querySelector(`[data-mo=d][data-mk="${CSS.escape(k)}"]`);if(!el)return;const L=el.querySelectorAll('line'),on=Math.round(clamp(p)*L.length);if(last.get(k)===on)return;last.set(k,on);el.dataset.v=on;L.forEach((x,i)=>{x.style.transitionDelay='0ms';x.classList.toggle('on',i<on)})}
 const forget=(...p)=>{for(const k of [...last.keys()])if(p.some(x=>k.startsWith(x)))last.delete(k)};
 const pop=el=>{if(el&&!off())an(el,[{transform:'scale(.9)'},{transform:'scale(1.05)',offset:.55},{transform:'none'}],{duration:380,easing:'ease-out'})};

 /* ---- bottom bar ----
    The glass bar is drawn by the graphics chip and is by far the heaviest thing on screen. This watches real frames on this
    phone: in Low Power Mode, or when changing tabs drops frames twice, the light bar takes over (a plain bar whose
    marker slides). Your choice in Settings always wins. */
 let barMode=()=>'auto',barKey='mo.bar',barDraw=()=>{},strikes=0,base=0,seeing=false;
 const until=v=>{try{if(v!==undefined)localStorage.setItem(barKey,String(v));return+(localStorage.getItem(barKey)||0)}catch(e){return 0}};
 const light=()=>{const m=barMode();return m==='light'||off()||(m!=='glass'&&until()>Date.now())};
 const frames=(ms,cb)=>{let t0=0,l=0;const d=[];const f=t=>{if(document.hidden){cb([]);return}if(!t0)t0=t;else d.push(t-l);l=t;if(t-t0<ms)requestAnimationFrame(f);else cb(d)};requestAnimationFrame(f)};
 const lighten=h=>{until(Date.now()+h*36e5);strikes=0;barDraw()};
 const watch=()=>{if(!window.requestAnimationFrame)return;
  setTimeout(()=>{if(!light()&&barMode()==='auto')frames(700,d=>{if(d.length<8)return;d.sort((a,b)=>a-b);base=d[d.length>>1];if(base>26)lighten(12)})},3000);
  addEventListener('click',e=>{if(seeing||!base||barMode()!=='auto'||light()||!e.target.closest||!e.target.closest('nav.glass'))return;seeing=true;
   setTimeout(()=>frames(750,d=>{seeing=false;if(d.length<4)return;const all=d.reduce((a,b)=>a+b,0),late=d.filter(x=>x>base*1.9).reduce((a,b)=>a+b,0);if(late/all>.3){if(++strikes>1)lighten(24*14)}else strikes=0}),120)},true)};
 function nav(el,tabs,cur,attr){const i=Math.max(0,tabs.findIndex(t=>t.v===cur)),sig=tabs.map(t=>t.v+t.label).join('|');
  if(el.dataset.sig!==sig){el.dataset.sig=sig;el.classList.add('mo-nav');el.style.setProperty('--n',tabs.length);
   el.innerHTML='<i aria-hidden="true"></i>'+tabs.map(t=>`<button ${attr}="tab" data-v="${esc(t.v)}" aria-label="${esc(t.label)}"><svg viewBox="0 0 24 24" aria-hidden="true">${t.icon}</svg><span>${esc(t.label)}</span></button>`).join('')}
  el.style.setProperty('--i',i);el.querySelectorAll('button').forEach((b,k)=>{b.classList.toggle('on',k===i);if(k===i)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})}

 const css=document.createElement('style');css.textContent=`
.mo-nav{position:fixed;isolation:isolate}.mo-nav>i{position:absolute;z-index:-1;top:6px;height:52px;left:6px;width:calc((100% - 12px)/var(--n));border-radius:var(--mo-br,22px);background:var(--mo-pill);transform:translateX(calc(var(--i)*100%));transition:transform .38s cubic-bezier(.3,1.25,.5,1)}
[dir=rtl] .mo-nav>i{left:auto;right:6px;transform:translateX(calc(var(--i)*-100%))}
.mo-nav>button,.mo-nav>button.on{background:none!important;box-shadow:none!important}.mo-nav>button::after{display:none!important}
.mo-n{font-variant-numeric:tabular-nums;display:inline-block;direction:ltr;unicode-bidi:isolate;white-space:nowrap}
.mo-n>span{display:inline-block;white-space:pre}.mo-d{position:relative}mo-w,mo-o{display:inline-block}mo-o{position:absolute;left:0;top:0}
.mo-t{position:relative;display:block}.mo-t .mo-new,.mo-t .mo-old{display:block}.mo-t .mo-old{position:absolute;inset:0;pointer-events:none}
.mo-seg{display:flex;gap:4px;width:100%;height:6px}.mo-seg i{flex:1;min-width:2px;border-radius:6px;background:var(--mo-track,color-mix(in srgb,currentColor 14%,transparent));position:relative;overflow:hidden;display:block}
.mo-seg i::after{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--mo,var(--hint,var(--accent)));transform:scaleX(var(--p,0));transform-origin:left;transition:transform .42s ${OUT} var(--d,0ms),background-color .3s var(--d,0ms)}[dir=rtl] .mo-seg i::after{transform-origin:right}
.mo-q i::after{transition:none!important}.mo-seg.full:not(.nofull){--mo:var(--ok,#3f9a5f)}
.mo-dial{position:relative;display:inline-grid;place-items:center;width:112px;height:112px;flex:none}.mo-dial svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.mo-dial line{stroke:var(--mo-track,color-mix(in srgb,currentColor 18%,transparent));stroke-width:1.7;stroke-linecap:round;transition:stroke .28s ease}.mo-dial line.on{stroke:var(--mo,var(--hint,var(--accent)))}
.mo-mid{position:relative;display:grid;place-items:center;text-align:center;line-height:1.1}
.mo-bars{display:flex;align-items:flex-end;gap:7px;width:100%;height:92px}.mo-bar{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:stretch;gap:6px;border:0;background:none;padding:0;margin:0;color:var(--muted);font-family:inherit;font-weight:600;line-height:1;box-shadow:none;border-radius:0;-webkit-backdrop-filter:none;backdrop-filter:none}
.mo-bar .mo-col{flex:1;display:flex;align-items:flex-end;min-height:0}.mo-bar i{display:block;width:100%;height:100%;border-radius:7px;background:var(--mo-track,color-mix(in srgb,currentColor 22%,transparent));transform:none;clip-path:inset(calc((1 - var(--p))*100%) 0 0 0 round 7px);transition:clip-path .5s ${OUT},background-color .35s ease}
.mo-bar small{font-size:11px;text-align:center;color:inherit;transition:color .3s}.mo-bar.on{color:var(--ink)}.mo-bar.on i{background:var(--mo,var(--hint,var(--accent)))}.mo-bar.on small{font-weight:700}
.mo-stars{display:inline-flex;gap:6px}.mo-stars svg{width:30px;height:30px;fill:color-mix(in srgb,currentColor 18%,transparent)}.mo-stars svg.on{fill:#f2c230}
.mo-sw{display:inline-block}
html.mo-wash::view-transition-old(root){animation:none;z-index:0}html.mo-wash::view-transition-new(root){animation:mowash .62s cubic-bezier(.4,0,.2,1) both;z-index:1;mix-blend-mode:normal}
@keyframes mowash{from{clip-path:circle(0 at var(--wx) var(--wy))}to{clip-path:circle(var(--wr) at var(--wx) var(--wy))}}
@media (prefers-reduced-motion:reduce){.mo-seg i::after,.mo-dial line,.mo-bar i,.mo-nav>i{transition:none!important}}`;
 document.head.appendChild(css);
 return{nav,light,num,text,seg,dial,bars,stars,scan,flip,swap,still,wash,set,setDial,pop,forget,off,get btn(){return click&&performance.now()-click.t<3000?click.el:null},setup(o){offFn=o.off||offFn;barMode=o.bar||barMode;barKey=o.key||barKey;barDraw=o.redraw||barDraw;watch();
  /* redraws of any part of the page are picked up here, before they are shown */
  new MutationObserver(()=>scan()).observe(document.body,{childList:true,subtree:true});scan()}};
})();
