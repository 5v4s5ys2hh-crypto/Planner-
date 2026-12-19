/* Big Plans: planet positions, calculated on the phone (no internet).
   Low-precision formulas (Paul Schlyter's method, with the main lunar terms):
   about a tenth of a degree for the Sun and the Moon, plenty to tell which sign something is in. */
const ASTRO={
 SIGNS:['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'],
 GLY:['♈︎','♉︎','♊︎','♋︎','♌︎','♍︎','♎︎','♏︎','♐︎','♑︎','♒︎','♓︎'],
 r:Math.PI/180,
 n(x){return((x%360)+360)%360},
 d(ms){return ms/864e5+2440587.5-2451543.5},
 el(b,d){const E={
  sun:[0,0,282.9404+4.70935e-5*d,1,0.016709-1.151e-9*d,356.0470+0.9856002585*d],
  moon:[125.1228-0.0529538083*d,5.1454,318.0634+0.1643573223*d,60.2666,0.0549,115.3654+13.0649929509*d],
  mercury:[48.3313+3.24587e-5*d,7.0047+5e-8*d,29.1241+1.01444e-5*d,0.387098,0.205635+5.59e-10*d,168.6562+4.0923344368*d],
  venus:[76.6799+2.4659e-5*d,3.3946+2.75e-8*d,54.891+1.38374e-5*d,0.72333,0.006773-1.302e-9*d,48.0052+1.6021302244*d],
  mars:[49.5574+2.11081e-5*d,1.8497-1.78e-8*d,286.5016+2.92961e-5*d,1.523688,0.093405+2.516e-9*d,18.6021+0.5240207766*d],
  jupiter:[100.4542+2.76854e-5*d,1.303-1.557e-7*d,273.8777+1.64505e-5*d,5.20256,0.048498+4.469e-9*d,19.895+0.0830853001*d],
  saturn:[113.6634+2.3898e-5*d,2.4886-1.081e-7*d,339.3939+2.97661e-5*d,9.55475,0.055546-9.499e-9*d,316.967+0.0334442282*d],
  uranus:[74.0005+1.3978e-5*d,0.7733+1.9e-8*d,96.6612+3.0565e-5*d,19.18171-1.55e-8*d,0.047318+7.45e-9*d,142.5905+0.011725806*d],
  neptune:[131.7806+3.0173e-5*d,1.77-2.55e-7*d,272.8461-6.027e-6*d,30.05826+3.313e-8*d,0.008606+2.15e-9*d,260.2471+0.005995147*d]}[b];return{N:E[0],i:E[1],w:E[2],a:E[3],e:E[4],M:ASTRO.n(E[5])}},
 helio(o){const r=ASTRO.r,M=o.M*r;let E=M+o.e*Math.sin(M)*(1+o.e*Math.cos(M));for(let k=0;k<6;k++)E=E-(E-o.e*Math.sin(E)-M)/(1-o.e*Math.cos(E));
  const xv=o.a*(Math.cos(E)-o.e),yv=o.a*Math.sqrt(1-o.e*o.e)*Math.sin(E),v=Math.atan2(yv,xv),R=Math.hypot(xv,yv),N=o.N*r,i=o.i*r,vw=v+o.w*r;
  return{x:R*(Math.cos(N)*Math.cos(vw)-Math.sin(N)*Math.sin(vw)*Math.cos(i)),y:R*(Math.sin(N)*Math.cos(vw)+Math.cos(N)*Math.sin(vw)*Math.cos(i)),v:v/r,R}},
 /* Geocentric ecliptic longitude in degrees for sun, moon, mercury ... neptune. */
 lon(b,ms){const d=ASTRO.d(ms),s=ASTRO.el('sun',d),sh=ASTRO.helio(s),ls=ASTRO.n(sh.v+s.w),r=ASTRO.r;
  if(b==='sun')return ls;
  if(b==='moon'){const m=ASTRO.el('moon',d),h=ASTRO.helio(m),Lm=ASTRO.n(m.M+m.w+m.N),D=(Lm-ls)*r,Mm=m.M*r,Ms=s.M*r,F=(Lm-m.N)*r;
   const p=-1.274*Math.sin(Mm-2*D)+0.658*Math.sin(2*D)-0.186*Math.sin(Ms)-0.059*Math.sin(2*Mm-2*D)-0.057*Math.sin(Mm-2*D+Ms)+0.053*Math.sin(Mm+2*D)+0.046*Math.sin(2*D-Ms)+0.041*Math.sin(Mm-Ms)-0.035*Math.sin(D)-0.031*Math.sin(Mm+Ms)-0.015*Math.sin(2*F-2*D)+0.011*Math.sin(Mm-4*D);
   return ASTRO.n(Math.atan2(h.y,h.x)/r+p)}
  const p=ASTRO.helio(ASTRO.el(b,d)),xs=sh.R*Math.cos(ls*r),ys=sh.R*Math.sin(ls*r);return ASTRO.n(Math.atan2(p.y+ys,p.x+xs)/r)},
 sign(b,ms){const L=ASTRO.lon(b,ms),i=Math.floor(L/30);return{i,name:ASTRO.SIGNS[i],gly:ASTRO.GLY[i],deg:Math.floor(L%30),lon:L}},
 /* When does the Moon change sign next (to within a few minutes)? */
 nextIngress(b,ms){const s0=ASTRO.sign(b,ms).i;let t=ms,step=b==='moon'?36e5:864e5;while(ASTRO.sign(b,t+step).i===s0)t+=step;let lo=t,hi=t+step;while(hi-lo>6e4){const m=(lo+hi)/2;ASTRO.sign(b,m).i===s0?lo=m:hi=m}return hi},
 /* Sign of a body across a whole local day: one sign, or the hour it changes. */
 dayRange(b,dateStr,tzHours){const start=Date.parse(dateStr+'T00:00:00Z')-tzHours*36e5,end=start+864e5,a=ASTRO.sign(b,start),z=ASTRO.sign(b,end-1);
  return a.i===z.i?{sure:true,a}:{sure:false,a,z,change:ASTRO.nextIngress(b,start)}}
};
