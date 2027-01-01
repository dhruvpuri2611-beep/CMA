/* Nodal service worker: opens offline and shows reminders. Raise V when you upload a new version. */
const V="nodal-4";
const SHELL=["./","index.html","app.css","config.js","syllabus.js","match.js","pages.js","steps.js","core.js","canvas.js","nudges.js","study.js","how.js","links.js","table.js","arrange.js","ui.js","manifest.webmanifest","icon-192.png","badge.png"];
const NOTES=["5","6","7","8","9","10","11","12","13","14","15","16","17","18","19","20A","20B","20C"].map(p=>`notes/${p}.js`);
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()));});
/* only this app's old copies are removed: other apps on the same site keep theirs */
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("nodal-")&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()).then(()=>{caches.open(V).then(c=>NOTES.reduce((p,u)=>p.then(()=>c.match(u)).then(m=>m||c.add(u)).catch(()=>{}),Promise.resolve()));}));});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url),own=u.origin===location.origin&&u.href.startsWith(self.registration.scope),sdk=u.hostname==="www.gstatic.com"&&u.pathname.startsWith("/firebasejs/");if(!own&&!sdk)return;
  const keep=res=>{if(res&&(res.ok||res.type==="opaque")){const cp=res.clone();caches.open(V).then(c=>c.put(r.mode==="navigate"?"index.html":r,cp));}return res;};
  const big=/\/(notes|fonts|papers|vendor)\//.test(u.pathname)||sdk||/\.png$/.test(u.pathname);
  /* big files: the saved copy first. Everything else: the network first for four seconds, then the saved copy. */
  if(big){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(keep)));return;}
  e.respondWith(new Promise(done=>{let ok=false;const back=()=>caches.match(r.mode==="navigate"?"index.html":r,{ignoreSearch:true}).then(m=>{if(m&&!ok){ok=true;done(m);}return m;});const t=setTimeout(back,4000);fetch(r).then(keep).then(x=>{clearTimeout(t);if(!ok){ok=true;done(x);}}).catch(()=>{clearTimeout(t);back().then(m=>{if(!m&&!ok){ok=true;done(Response.error());}});});}));});
self.addEventListener("push",e=>{let d={};try{d=e.data.json();}catch(x){}const n={...(d.notification||{}),...(d.data||{})};e.waitUntil(self.registration.showNotification(n.title||"Nodal",{body:n.body||"",icon:"icon-192.png",badge:"badge.png",tag:n.tag||"nodal",renotify:true,data:{go:n.go||"plan"}}));});
self.addEventListener("notificationclick",e=>{e.notification.close();const go=(e.notification.data&&e.notification.data.go)||"plan",url=new URL("./#"+go,self.registration.scope).href;e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{const c=cs.find(c=>c.url.startsWith(self.registration.scope));if(c)return c.focus().then(()=>c.postMessage({go}));return self.clients.openWindow(url);}));});
