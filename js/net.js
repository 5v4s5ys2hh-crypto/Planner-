/* No internet call may hang. A phone often shows signal while nothing gets through, so every call gives up after
   20 seconds (50 for an AI answer) with a plain message, and the app carries on with what is on the phone. */
(()=>{const F=window.fetch.bind(window),
 say=()=>{throw Object.assign(new Error(document.documentElement.lang==='ar'?'ما فيه نت الحين':'no internet right now'),{name:'NetError'})};
 window.fetch=(u,o)=>{o=o||{};if(o.signal)return F(u,o);
  const c=new AbortController();setTimeout(()=>c.abort(),/\/ai\//.test(String(u&&u.url||u))&&o.method==='POST'?50000:20000);
  return F(u,Object.assign({},o,{signal:c.signal})).then(r=>{for(const k of['json','text','blob']){const f=r[k].bind(r);r[k]=()=>f().catch(e=>{if(c.signal.aborted)say();throw e})}return r},say)}})();
