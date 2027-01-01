/* Nodal: data index, saved state, sync and the plan. No drawing in this file. */
"use strict";
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* ---------- dates (always yyyy-mm-dd, local) ---------- */
const p2=n=>String(n).padStart(2,"0");
const iso=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const dt=s=>{const a=s.split("-").map(Number);return new Date(a[0],a[1]-1,a[2],12);};
let FAKE=null; /* tests set this */
const today=()=>FAKE||iso(new Date());
const add=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d);};
const diff=(a,b)=>Math.round((dt(b)-dt(a))/864e5);
const dow=s=>dt(s).getDay();
const WD=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],WDL=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],MO=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const nice=s=>{const d=dt(s);return `${d.getDate()} ${MO[d.getMonth()]}`;};
const niceY=s=>`${nice(s)} ${dt(s).getFullYear()}`;
const hm=m=>{m=Math.round(m);return m<60?`${m} min`:`${Math.floor(m/60)}h${m%60?` ${p2(m%60)}m`:""}`;};
const pl=(n,w)=>`${n} ${w}${n===1?"":"s"}`;

/* ---------- the syllabus, indexed ---------- */
const PAPERS=MAP.papers,PX={},T={},TL=[],CH={},CHL=[],U={},UL=[],SEC={},IDEAS=MAP.ideas,IDX={};
PAPERS.forEach(p=>{PX[p.id]=p;p.t=[];p.ch=[];
  p.s.forEach(s=>{s.id=p.id+s.s;s.P=p;s.t=[];SEC[s.id]=s;
    s.c.forEach((c,ci)=>{c.id=`${s.id}.${ci+1}`;c.P=p;c.S=s;CH[c.id]=c;CHL.push(c);p.ch.push(c);
      c.t=c.t.map((a,ti)=>{const t={id:`${c.id}.${ti+1}`,n:a[0],q:a[1],m:a[2],p:a[3],wn:a[4],C:c,S:s,P:p,i:[]};T[t.id]=t;TL.push(t);s.t.push(t);p.t.push(t);return t;});
      c.m=c.t.reduce((x,t)=>x+t.m,0);
      /* study pieces: neighbouring topics, about 45 minutes each, counting the book pages behind them */
      const pages=((window.STEPS&&STEPS.ch[c.id]||{}).read||[]).reduce((x,r)=>x+r[2]-r[1]+1,0);
      const want=Math.max(1,Math.min(c.t.length,Math.round(Math.max(c.m,pages*2.3)/45))),per=c.m/want;let cur=[],m=0,left=want;c.u=[];
      c.t.forEach((t,i)=>{cur.push(t);m+=t.m;if((m>=per*.88&&left>1)||i===c.t.length-1){const u={id:cur[0].id,t:cur,m:Math.round(m),C:c,S:s,P:p,no:c.u.length+1};u.pm=Math.max(10,Math.round(m*(s.th?.35:.6)/5)*5);c.u.push(u);U[u.id]=u;UL.push(u);cur.forEach(x=>x.u=u);cur=[];m=0;left--;}});
    });});});
IDEAS.forEach((i,k)=>{IDX[i.k]=i;i.x=k;i.from=[];i.to=[];i.ps=[...new Set(i.t.map(x=>T[x].P.id))];i.t.forEach(x=>T[x].i.push(i));});
MAP.flow.forEach(([a,b])=>{IDEAS[a].to.push(IDEAS[b]);IDEAS[b].from.push(IDEAS[a]);});
/* what the idea assumes shows up once in every book, on its first topic there */
IDEAS.forEach(i=>{if(!i.a.length)return;const seen=new Set();i.t.forEach(x=>{const t=T[x];if(seen.has(t.P.id))return;seen.add(t.P.id);t.as=[...(t.as||[]),...i.a.filter(a=>!(t.as||[]).includes(a))];});});
const INTER=PAPERS.filter(p=>p.L==="I").map(p=>p.id),FINAL_ALL=PAPERS.filter(p=>p.L==="F").map(p=>p.id);

/* ---------- saved state: small documents, merged field by field ---------- */
const KEY="nodal-v1";
const DEF={theme:"black",am:"06:30",pm:"21:00",wd:210,sat:480,sun:480,fwd:120,fsat:300,fsun:240,start:"",inter:"2027-06-10",final:"2028-06-10",mode:"book",elective:"20A",order:["11","9","6","12","8","10","5","7"],bba:["11","9","6","12"],forder:["16","14","20A","18","15","19","17","13"],motion:true,name:""};
const DB={docs:{},subs:[],
  load(){try{this.docs=JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(e){this.docs={};}},
  saveT:0,save(){clearTimeout(this.saveT);this.saveT=setTimeout(()=>this.flush(),120);},
  flush(){try{localStorage.setItem(KEY,JSON.stringify(this.docs));}catch(e){}},
  get(id){return this.docs[id]||(this.docs[id]={});},
  /* null means "removed", so a removal on one phone also reaches the other */
  patch(id,obj,quiet){merge(this.get(id),obj);this.save();Sync.push(id,obj);if(id!=="layout")bump();if(!quiet)this.emit();},
  emit(){this.subs.forEach(f=>f());}};
function merge(a,b){for(const k in b){const v=b[k];if(v&&typeof v==="object"&&!Array.isArray(v)){if(!a[k]||typeof a[k]!=="object"||Array.isArray(a[k]))a[k]={};merge(a[k],v);}else a[k]=v;}return a;}
DB.load();
let REV=0;const bump=()=>{REV++;};
const cfg=()=>({...DEF,...(DB.docs.cfg||{})});
const setCfg=o=>DB.patch("cfg",o);
const pd=p=>DB.get("p-"+p);                         /* one document for each paper */
const doneOn=t=>((pd(t.P.id).t||{})[t.id])||null;
const isDone=t=>!!doneOn(t);
const isHard=t=>!!((pd(t.P.id).h||{})[t.id]);
const noteOf=t=>((pd(t.P.id).n||{})[t.id])||"";
const pracOn=u=>((pd(u.P.id).q||{})[u.id])||null;
const revOf=u=>((pd(u.P.id).r||{})[u.id])||null;
const uDone=u=>u.t.every(isDone);
/* subjects already met in the BBA are a refresher, so they need less first-reading time */
const known=p=>cfg().bba.includes(p),ease=u=>known(u.P.id)?.7:1;
/* u.m is the size of the topics (used for reviews); u.lm is the reading and template time, worked out from the real pages */
const lm=u=>u.lm||u.m;
const uMin=u=>Math.round(lm(u)*ease(u));
const uLeft=u=>{const all=u.t.reduce((a,t)=>a+t.m,0);return all?lm(u)*ease(u)*u.t.reduce((a,t)=>a+(isDone(t)?0:t.m),0)/all:0;};
const FINAL=()=>[...FINAL_ALL.filter(p=>!p.startsWith("20")),cfg().elective];
const inScope=p=>PX[p].L==="I"||!p.startsWith("20")||p===cfg().elective;

/* ---------- spaced repetition ---------- */
const GAP=[1,3,7,16,35,75,150];
/* finishing a piece starts its reviews; ticking a topic back stops them */
function setTopics(list,on,opt){opt=opt||{};const d=opt.date||today(),by={},units=new Set();
  list.forEach(t=>{if(isDone(t)===on)return;(by[t.P.id]=by[t.P.id]||{t:{},r:{},q:{}}).t[t.id]=on?d:null;units.add(t.u);});
  const will=t=>{const b=by[t.P.id];return b&&t.id in b.t?!!b.t[t.id]:isDone(t);};let k=0;
  units.forEach(u=>{const b=by[u.P.id],full=u.t.every(will),r=revOf(u);
    if(full&&!r){b.r[u.id]=opt.old?{n:2,d,due:add(d,2+(k++%12))}:{n:0,d,due:add(d,1)};if(opt.old&&!pracOn(u))b.q[u.id]=d;}
    if(!full&&r)b.r[u.id]=null;});
  Object.keys(by).forEach(p=>DB.patch("p-"+p,by[p],true));if(Object.keys(by).length)DB.emit();}
function nextRev(r,g,d){const n=g==="hard"?0:Math.min(GAP.length-1,(r?r.n:0)+(g==="easy"?2:1));return {n,d,due:add(d,GAP[n]),pn:r?r.n:0,pd:r?r.due:null};}
function review(u,g){DB.patch("p-"+u.P.id,{r:{[u.id]:nextRev(revOf(u),g,today())}});}
function unreview(u){const r=revOf(u);if(!r||r.d!==today())return;DB.patch("p-"+u.P.id,{r:{[u.id]:{n:r.pn||0,d:add(today(),-1),due:r.pd||today()}}});}
const setHard=(t,on)=>DB.patch("p-"+t.P.id,{h:{[t.id]:on?today():null}});
const setNote=(t,s)=>DB.patch("p-"+t.P.id,{n:{[t.id]:s||null}},true);
const setPrac=(u,on)=>DB.patch("p-"+u.P.id,{q:{[u.id]:on?today():null}});

/* ---------- the path: which chapter comes next ---------- */
/* how much of a chapter rests on, or repeats, ideas already met */
function ideaState(done){const met=new Set();IDEAS.forEach(i=>{if(i.t.some(x=>done(T[x])))met.add(i.x);});return met;}
function chapterFit(c,met){let known=0,feed=0,n=0;const by=[],seen=new Set();
  c.t.forEach(t=>t.i.forEach(i=>{if(seen.has(i.x))return;seen.add(i.x);n++;if(met.has(i.x)){known++;by.push(i);}else if(i.from.some(f=>met.has(f.x))){feed++;by.push(i.from.find(f=>met.has(f.x)));}}));
  return {n,known,feed,by:[...new Set(by)],pct:n?Math.round(100*(known+feed*.5)/n):0};}
const memo={};
const cached=(k,f)=>{const m=memo[k];if(m&&m.v===REV&&m.d===today())return m.r;const r=f();memo[k]={v:REV,d:today(),r};return r;};
function bookOrder(L){const c=cfg(),base=L==="I"?c.order:c.forder,ok=L==="I"?INTER:FINAL();const o=base.map(p=>p.startsWith("20")?c.elective:p).filter((p,i,a)=>ok.includes(p)&&a.indexOf(p)===i);ok.forEach(p=>{if(!o.includes(p))o.push(p);});return o;}
function chapterOrder(L){return cached("ord"+L,()=>{const c=cfg(),books=bookOrder(L);
  if(c.mode==="book")return books.flatMap(p=>PX[p].ch);
  /* follow the dots: always take the chapter whose ideas are most ready, staying near the book in hand */
  const left=new Set(books.flatMap(p=>PX[p].ch)),out=[],met=ideaState(isDone);let last=null;
  const take=x=>{left.delete(x);out.push(x);x.t.forEach(t=>t.i.forEach(i=>met.add(i.x)));last=x;};
  /* what is already finished or half done goes first, so the rest builds on it */
  [...left].filter(x=>x.t.every(isDone)).forEach(take);[...left].filter(x=>x.t.some(isDone)).forEach(take);
  if(!met.size)take(PX[books[0]].ch[0]);
  const heads=()=>{const h=[];books.forEach(p=>PX[p].s.forEach(s=>{const f=s.c.find(x=>left.has(x));if(f)h.push(f);}));return h;};
  while(left.size){let best=null,bs=-1e9;heads().forEach(x=>{const f=chapterFit(x,met),unmet=x.t.reduce((a,t)=>a+t.i.filter(i=>!met.has(i.x)&&i.from.length&&!i.from.some(q=>met.has(q.x))).length,0);
      const s=(f.n?0:-1.5)+f.known*3+f.feed*1.6-unmet*1.1+(last&&last.P===x.P?1.4:0)+(last&&last.S===x.S?1.2:0)-books.indexOf(x.P.id)*.35;if(s>bs){bs=s;best=x;}});take(best);}
  return out;});}

/* ---------- the plan ---------- */
const startDate=()=>cfg().start||(DB.docs.meta&&DB.docs.meta.first)||"2027-01-01";
function campaigns(){const c=cfg(),f=(id,L,s,e)=>({id,L,name:L==="I"?"Inter":"Final",s,learn:add(e,-41),r1:add(e,-40),r2:add(e,-16),e,end:add(e,7)});
  return [f("i","I",startDate(),c.inter),f("f","F",add(c.inter,21),c.final)];}
const campOf=d=>{const [a,b]=campaigns();return d<=a.end?a:d>=b.s?b:null;};
const capOf=(cp,d)=>{const c=cfg(),w=dow(d),F=cp.L==="F";return w===0?(F?c.fsun:c.sun):w===6?(F?c.fsat:c.sat):(F?c.fwd:c.wd);};
/* how a day is split: new topics, questions, reviews */
const split=(cap,type)=>type==="off"?{l:0,p:0,r:0}:type==="busy"?{l:0,p:0,r:Math.min(45,cap*.25)}:type==="travel"?{l:cap*.25,p:0,r:Math.min(60,cap*.3)}:{l:cap*.41,p:cap*.44,r:cap*.15};
const dayDoc=d=>(DB.docs["days-"+d.slice(0,7)]||{})[d]||null;
const setDay=(d,o,q)=>DB.patch("days-"+d.slice(0,7),{[d]:o},q);
const typeOf=d=>(dayDoc(d)||{}).type||"full";
const revMin=(u,n)=>Math.max(3,Math.round(u.m*[.2,.14,.1,.08,.07,.06,.06][Math.min(6,n)]));
const ADMIN=[
  {id:"reg-i",from:"2027-01-02",by:"2027-01-31",t:"Register for CMA Inter, June 2027",s:"Last date 31 January 2027. Do it on eicmai.in this week, not on the last day.",m:40},
  {id:"skill-i",from:"2027-02-06",by:"2027-03-31",t:"Start the 120-hour Skills Training for Inter",s:"ICMAI lists it as a condition for the Inter exam. Ask your chapter for batches you can attend on weekends.",m:20},
  {id:"form-i",from:"2027-03-13",by:"2027-04-10",t:"Fill the Inter exam form, both groups",s:"The prospectus gives 10 April as the last date for the June term. Check icmai.in for this year’s notice.",m:40},
  {id:"t3",from:"2027-01-09",by:"2027-05-31",t:"Ask ICMAI if your job covers practical training (Form T-3)",s:"People working in a recognised organisation can apply for exemption. For the June 2028 Final, it must be cleared in good time.",m:30},
  {id:"admit-i",from:"2027-05-24",by:"2027-06-08",t:"Download the Inter admit card",s:"Check the centre, the dates and your photo.",m:10},
  {id:"reg-f",from:"2027-08-14",by:"2028-01-31",t:"Enrol for CMA Final, June 2028",s:"After the Inter result. Last date for the June term is 31 January 2028.",m:40},
  {id:"train-f",from:"2028-01-08",by:"2028-02-29",t:"Training papers for Final (Form T-5A or your exemption)",s:"At least 10 months of training certified by 29 February 2028, or an approved exemption.",m:30},
  {id:"form-f",from:"2028-03-11",by:"2028-04-10",t:"Fill the Final exam form, both groups",s:"Check icmai.in for the exact last date.",m:40}];
const adminDone=id=>!!((DB.docs.misc||{}).a||{})[id];
const tasksOwn=()=>Object.entries((DB.docs.misc||{}).x||{}).filter(([,v])=>v).map(([id,v])=>({id,...v}));
const mistakes=()=>Object.entries((DB.docs.misc||{}).e||{}).filter(([,v])=>v).map(([id,v])=>({id,...v}));
const scores=()=>Object.entries((DB.docs.misc||{}).s||{}).filter(([,v])=>v).map(([id,v])=>({id,...v}));
const roundDone=k=>((DB.docs.misc||{}).k||{})[k]||null;

/* a "world" is the state a day is planned from: the real one, or a copy that is played forward */
function realWorld(){const w={left:new Map(),prac:new Set(),rev:new Map(),tests:new Set(),real:true};
  UL.forEach(u=>{if(!inScope(u.P.id))return;const l=uLeft(u);if(l>0)w.left.set(u,l);else if(!pracOn(u))w.prac.add(u);const r=revOf(u);if(r)w.rev.set(u,r);});
  Object.values(SEC).forEach(s=>{if(roundDone("test:"+s.id))w.tests.add(s.id);});return w;}
const units=L=>cached("units"+L,()=>chapterOrder(L).flatMap(c=>c.u));
/* minutes of new topics a day must hold so that the last one is done on time */
function pace(cp,d,w){let need=0;units(cp.L).forEach(u=>{need+=w.left.get(u)||0;});let cap=0;
  /* aim to finish four days early, so one bad day near the end does no harm */
  const last=diff(d,cp.learn)>4?add(cp.learn,-4):cp.learn;for(let x=d<cp.s?cp.s:d;x<=last;x=add(x,1))cap+=split(capOf(cp,x),x>=today()?typeOf(x):"full").l;
  return {need,cap,f:cap?need/cap:need?9:0};}
function roundItems(cp,d){const o=bookOrder(cp.L),out=[];
  if(d>=cp.r1&&d<cp.r2){const n=diff(cp.r1,d),p=o[Math.floor(n/3)],k=n%3;if(p)out.push(k===0?`T:r1a:${p}`:k===1?`T:r1b:${p}`:`T:r1c:${p}`);}
  else if(d>=cp.r2&&d<cp.e){const n=diff(cp.r2,d),p=o[Math.floor(n/2)];if(p)out.push(n%2?`T:r2b:${p}`:`T:r2a:${p}`);}
  else if(d>=cp.e&&d<=cp.end)out.push(`T:ex${cp.id}:${diff(cp.e,d)+1}`);return out;}
function buildDay(d,w,f){const cp=campOf(d),items=[];if(!cp)return {items,cp:null,m:{l:0,p:0,r:0}};
  const type=w.real||d>=today()?typeOf(d):"full",cap=capOf(cp,d),sp=split(cap,type),ul=units(cp.L);let l=0,p=0,r=0;
  /* 1. reviews that are due, oldest first */
  const inExam=d>=cp.r2;
  if(!inExam){const due=[...w.rev].filter(([u,x])=>x.due<=d&&u.P.L===cp.L).sort((a,b)=>a[1].due<b[1].due?-1:a[1].due>b[1].due?1:a[1].n-b[1].n);const lim=(d>=cp.r1?.12:1)*sp.r*1.25;
    for(const [u,x] of due){const m=revMin(u,x.n);if(r+m>lim&&r>0)break;items.push("R:"+u.id);r+=m;}}
  /* 2. new topics, in path order */
  const learning=d>=cp.s&&d<=cp.learn,late=d>cp.learn&&d<cp.r2&&ul.some(u=>w.left.has(u));
  let budget=learning?sp.l*Math.min(1.35,Math.max(cp.L==="F"?.55:.85,f)):late?sp.l*.6:0;const newU=[];
  if(budget>0)for(const u of ul){const m=w.left.get(u);if(!m)continue;if(l>0&&l+m*.5>budget)break;items.push("L:"+u.id);newU.push(u);l+=m;if(l>=budget-8)break;}
  /* 3. questions: a section test at the weekend, else what was learnt */
  if(learning||late){const wk=dow(d)===6||dow(d)===0;let pb=sp.p;
    if(wk&&type==="full"){const s=[...new Set(ul.map(u=>u.S))].find(s=>!w.tests.has(s.id)&&s.c.every(c=>c.u.every(u=>!w.left.has(u))));if(s){items.push("T:test:"+s.id);p+=s.w>=30?120:75;pb-=p;}}
    for(const u of [...[...w.prac].filter(u=>u.P.L===cp.L).sort((a,b)=>ul.indexOf(a)-ul.indexOf(b)),...newU]){if(pb<=5)break;if(p>0&&u.pm>pb*1.6)break;items.push("P:"+u.id);p+=u.pm;pb-=u.pm;}}
  if(type!=="off")roundItems(cp,d).forEach(x=>items.push(x));
  /* master questions still waiting fill what the first revision leaves free, so none is dropped */
  if(type==="full"&&d>=cp.r1&&d<cp.r2){let spare=cap-r-items.reduce((a,x)=>a+(x[0]==="T"?itemMin(x,d):0),0);
    for(const u of [...w.prac].filter(u=>u.P.L===cp.L)){if(spare<20)break;if(u.pm>spare*1.3)continue;items.push("P:"+u.id);spare-=u.pm;p+=u.pm;}}
  return {items,cp,m:{l,p,r}};}
/* today's list is fixed when the day opens, so ticking does not pull in more work */
function openDay(force){const d=today(),doc=dayDoc(d);if(doc&&doc.items&&!force)return doc.items;
  const cp=campOf(d);if(!cp)return [];const w=realWorld(),pc=pace(cp,d,w),b=buildDay(d,w,pc.f);
  let items=b.items;if(force&&doc&&doc.items){const kept=doc.items.filter(x=>itemDone(x,d));items=[...kept,...items.filter(x=>!kept.includes(x))];}
  setDay(d,{items,f:+pc.f.toFixed(3),type:typeOf(d)},true);return items;}
/* play the plan forward, day by day */
function forecast(){return cached("fc",()=>{const t0=today(),w=realWorld(),out={};w.real=false;const [I,F]=campaigns();
  const play=(items,d)=>{items.forEach(x=>{const [k,...rest]=x.split(":"),u=U[rest.join(":")];
      if(k==="L"){w.left.delete(u);w.prac.add(u);w.rev.set(u,{n:0,due:add(d,1)});}
      if(k==="P")w.prac.delete(u);if(k==="R"){const r=w.rev.get(u);if(r)w.rev.set(u,nextRev(r,"ok",d));}
      if(k==="T"&&rest[0]==="test")w.tests.add(rest[1]);});};
  const now=(dayDoc(t0)||{}).items;if(now){out[t0]={items:now};play(now.filter(x=>!itemDone(x,t0)),t0);}
  const end=F.end;let fin={};
  for(let d=now?add(t0,1):t0;d<=end;d=add(d,1)){const cp=campOf(d);if(!cp){out[d]={items:[]};continue;}
    const b=buildDay(d,w,pace(cp,d,w).f);out[d]=b;play(b.items,d);if(b.items.some(x=>x[0]==="L"))fin[cp.id]=d;}
  const over=cp=>{let m=0;units(cp.L).forEach(u=>{m+=w.left.get(u)||0;});return m;};
  return {days:out,fin,over:{i:over(I),f:over(F)}};});}
function itemMin(x,d){const [k,...r]=x.split(":"),id=r.join(":");
  if(k==="L")return uMin(U[id]);if(k==="P")return U[id].pm;if(k==="R"){const v=revOf(U[id]);return revMin(U[id],v?(v.d===d?(v.pn||0):v.n):0);}
  if(k==="T"){if(r[0]==="test")return SEC[r[1]].w>=30?120:75;if(r[0]==="r1c"||r[0]==="r2b")return 180;if(r[0].startsWith("ex"))return 180;return 150;}return 20;}
function itemDone(x,d){const [k,...r]=x.split(":"),id=r.join(":");
  if(k==="L")return uDone(U[id]);if(k==="P")return !!pracOn(U[id]);if(k==="R"){const v=revOf(U[id]);return !!v&&v.d>=d&&v.n!==undefined&&!(v.n===0&&v.pn===undefined);}
  if(k==="T")return !!roundDone(id);return false;}
function setItem(x,on,g){const [k,...r]=x.split(":"),id=r.join(":");
  if(k==="L")setTopics(U[id].t,on);else if(k==="P")setPrac(U[id],on);else if(k==="R"){if(on)review(U[id],g||"ok");else unreview(U[id]);}
  else if(k==="T")DB.patch("misc",{k:{[id]:on?today():null}});}
/* things with a date that are not study pieces */
function sideItems(d){const o=[];ADMIN.forEach(a=>{const done=((DB.docs.misc||{}).a||{})[a.id];if((!done&&a.from<=d)||done===d)o.push({kind:"A",...a,done:!!done});});
  tasksOwn().forEach(x=>{if((!x.done&&x.d<=d)||x.done===d)o.push({kind:"X",id:x.id,t:x.t,s:x.d<d&&!x.done?`From ${nice(x.d)}`:"",m:x.m||15,done:!!x.done});});
  mistakes().forEach(e=>{const due=(e.due&&e.due<=d&&e.n<3);if(due||e.last===d)o.push({kind:"E",id:e.id,t:`Redo: ${e.q}`,s:e.why||"",m:8,done:e.last===d});});return o;}
function setSide(o,on){const d=today();if(o.kind==="A")DB.patch("misc",{a:{[o.id]:on?d:null}});
  if(o.kind==="X")DB.patch("misc",{x:{[o.id]:{done:on?d:null}}});
  if(o.kind==="E"){const e=mistakes().find(z=>z.id===o.id);if(on)DB.patch("misc",{e:{[o.id]:{last:d,n:(e.n||0)+1,due:add(d,[3,10,30][e.n||0]||30),pdue:e.due}}});else DB.patch("misc",{e:{[o.id]:{last:null,n:Math.max(0,(e.n||1)-1),due:e.pdue||d}}});}}
/* how far ahead or behind an even pace */
function standing(){return cached("st",()=>{const d=today(),cp=campOf(d);if(!cp)return null;const w=realWorld(),pc=pace(cp,d,w);let all=0,done=0;units(cp.L).forEach(u=>{all+=lm(u)*ease(u);done+=lm(u)*ease(u)-(w.left.get(u)||0);});
  let c0=0,c1=0;for(let x=cp.s;x<=cp.learn;x=add(x,1)){const s=capOf(cp,x)*.41;c0+=s;if(x<d)c1+=s;}
  const should=all*(c0?c1/c0:1);return {cp,all,done,should,gap:done-should,f:pc.f,left:pc.need,topics:units(cp.L).reduce((a,u)=>a+u.t.length,0),tdone:units(cp.L).reduce((a,u)=>a+u.t.filter(isDone).length,0)};});}
/* what was done on each day, for the streak and the year view */
function dayLog(){return cached("log",()=>{const o={},a=(d,m,k)=>{if(!d)return;const x=o[d]=o[d]||{m:0,t:0,r:0,q:0};x.m+=m;x[k]++;};
  PAPERS.forEach(p=>{const x=DB.docs["p-"+p.id];if(!x)return;Object.entries(x.t||{}).forEach(([k,d])=>T[k]&&a(d,T[k].m,"t"));Object.entries(x.q||{}).forEach(([k,d])=>U[k]&&a(d,U[k].pm,"q"));Object.entries(x.r||{}).forEach(([k,v])=>v&&v.pn!==undefined&&U[k]&&a(v.d,revMin(U[k],v.pn),"r"));});
  Object.entries((DB.docs.misc||{}).k||{}).forEach(([,d])=>a(d,120,"q"));
  Object.entries((DB.docs.meta||{}).log||{}).forEach(([d,m])=>{const x=o[d]=o[d]||{m:0,t:0,r:0,q:0};x.m=Math.max(x.m,m);});return o;});}
function streak(){const o=dayLog();let d=today(),n=0;if(!o[d])d=add(d,-1);while(o[d]||typeOf(d)==="off"){if(o[d])n++;d=add(d,-1);if(n>900)break;}return n;}

/* ---------- sync (Firebase) ---------- */
const Sync={ref:null,user:null,state:"local",first:{},onState:()=>{},
  set(s){this.state=s;this.onState();},
  /* changes made before the account is reached wait here, so none is lost */
  hold(id,obj){try{const q=JSON.parse(localStorage.getItem("nodal-q")||"[]");q.push([id,obj]);localStorage.setItem("nodal-q",JSON.stringify(q.slice(-400)));}catch(e){}},
  push(id,obj){if(!this.ref){if(DB.docs.meta&&DB.docs.meta.uid)this.hold(id,obj);return;}this.ref.doc(id).set(JSON.parse(JSON.stringify(obj)),{merge:true}).then(()=>this.set("saved")).catch(e=>{this.set(e&&e.code==="permission-denied"?"denied":"error");});},
  start(){const c=window.FIREBASE_CONFIG;if(!c||!c.apiKey||!window.firebase){this.set("local");return;}
    try{firebase.initializeApp(c);}catch(e){}
    const auth=firebase.auth();auth.getRedirectResult&&auth.getRedirectResult().catch(()=>{});
    auth.onAuthStateChanged(u=>{this.user=u;if(!u){this.ref=null;this.set("out");return;}
      this.set("wait");const db=firebase.firestore();try{db.enablePersistence({synchronizeTabs:true}).catch(()=>{});}catch(e){}
      const ref=db.doc(`data/users/${u.uid}/nodal`).collection("items"),joined=DB.docs.meta&&DB.docs.meta.uid===u.uid;let first=!joined;this.ref=ref;if(joined)try{const q=JSON.parse(localStorage.getItem("nodal-q")||"[]");localStorage.removeItem("nodal-q");q.forEach(([id,o])=>this.push(id,o));}catch(e){}
      ref.onSnapshot({includeMetadataChanges:true},s=>{if(first&&s.metadata.fromCache)return;
        if(first){first=false;const have={};s.docs.forEach(x=>{have[x.id]=x.data()||{};});
          /* first time on this device: keep what is here, let the account win where both have a value */
          const all=new Set([...Object.keys(DB.docs),...Object.keys(have)]);all.forEach(id=>{if(id==="meta"&&!DB.docs.meta)DB.docs.meta={};const here=JSON.parse(JSON.stringify(DB.docs[id]||{})),m=merge(JSON.parse(JSON.stringify(here)),have[id]||{});DB.docs[id]=m;if(id!=="notify"||!have[id])if(JSON.stringify(m)!==JSON.stringify(have[id]||{}))this.push(id,m);});
          DB.patch("meta",{uid:u.uid},true);}
        else s.docChanges().forEach(c=>{if(c.type!=="removed")DB.docs[c.doc.id]=c.doc.data()||{};});
        if(!s.metadata.hasPendingWrites)this.set(s.metadata.fromCache?"offline":"saved");DB.save();bump();DB.emit();},
      e=>{this.set(e&&e.code==="permission-denied"?"denied":"error");});});},
  signIn(){const a=firebase.auth(),p=new firebase.auth.GoogleAuthProvider();return a.signInWithPopup(p).catch(e=>{if(e&&/popup-blocked|operation-not-supported/.test(e.code))return a.signInWithRedirect(p);if(e&&/popup-closed|cancelled/.test(e.code))return;throw e;});},
  /* the account you add by hand in the Firebase console, or the same one you use with Google */
  email(e,p){return firebase.auth().signInWithEmailAndPassword(e,p);},
  reset(e){return firebase.auth().sendPasswordResetEmail(e);},
  why(x){const c=(x&&x.code)||"";return /invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)?"That email and password do not match. Use “Set or reset password” if unsure."
    :/invalid-email/.test(c)?"That email address is not complete.":/too-many/.test(c)?"Too many tries. Wait a few minutes.":/operation-not-allowed/.test(c)?"Turn on Email/Password in Firebase, Authentication, Sign-in method."
    :/network/.test(c)?"No internet connection.":/unauthorized-domain/.test(c)?"Add this site under Authorized domains in Firebase.":"Sign-in did not work. Try again.";},
  signOut(){return firebase.auth().signOut();}};
/* a short summary the reminder job reads, so it can write a useful message while the app is closed */
let stT=0;function writeStatus(){clearTimeout(stT);stT=setTimeout(()=>{if(!Sync.ref)return;const d=today(),fc=forecast(),days={};for(let i=0;i<10;i++){const x=add(d,i),b=fc.days[x];if(!b)continue;const all=b.items,open=all.filter(y=>i||!itemDone(y,x)),L=open.find(y=>y[0]==="L"),t=open.find(y=>y[0]==="T"),u=L&&U[L.slice(2)];
      days[x]={n:all.length,o:open.length,m:Math.round(open.reduce((a,y)=>a+itemMin(y,x),0)),r:open.filter(y=>y[0]==="R").length,q:open.filter(y=>y[0]==="P").length,f:u?u.C.n:t?itemTitle(t):"",p:u?u.P.n:"",type:typeOf(x)};}
    const ad=ADMIN.filter(a=>!adminDone(a.id)).map(a=>({t:a.t,from:a.from,by:a.by}));const s=standing();
    DB.patch("status",{v:null},true);const o={days,admin:ad,streak:streak(),open:d,exam:campOf(d)?campOf(d).e:null,left:s?s.topics-s.tdone:0,at:Date.now()};DB.docs.status=o;Sync.ref.doc("status").set(JSON.parse(JSON.stringify(o))).catch(()=>{});},2500);}
function itemTitle(x){const [k,...r]=x.split(":"),id=r.join(":");
  if(k==="T"){const [a,b]=r;const P=PX[b];if(a==="test")return `Section test: ${SEC[b].n}`;if(a==="r1a")return `Revise ${P.n}, first half`;if(a==="r1b")return `Revise ${P.n}, second half`;if(a==="r1c")return `Full paper: ${P.n}`;if(a==="r2a")return `Last look: ${P.n}`;if(a==="r2b")return `Second full paper: ${P.n}`;if(a.startsWith("ex"))return `Exam day ${b}`;}
  const u=U[id];return u.C.n;}
/* backup */
const backup=()=>JSON.stringify({app:"nodal",at:new Date().toISOString(),docs:Object.fromEntries(Object.entries(DB.docs).filter(([k])=>!["status","sent"].includes(k)))});
function restore(s){let o;try{o=JSON.parse(s);}catch(e){return false;}if(!o||o.app!=="nodal"||!o.docs)return false;Object.entries(o.docs).forEach(([id,v])=>{if(id!=="meta"&&id!=="notify"&&v&&typeof v==="object")DB.patch(id,v,true);});DB.emit();return true;}
if(!DB.docs.meta||!DB.docs.meta.first){DB.docs.meta=merge(DB.docs.meta||{},{first:"2027-01-01"<today()?today():"2027-01-01"});DB.save();}
