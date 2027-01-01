/* Nodal reminders: what is sent, when, and in which words.
   The app and the GitHub job (scripts/send.js) both use this file, so they always agree. */
(function(root,make){const x=make();if(typeof module!=="undefined"&&module.exports)module.exports=x;else root.NUDGES=x;})(typeof self!=="undefined"?self:this,function(){
"use strict";
const TONES={k:"Kind",s:"Straight",r:"Roast",d:"Desi family"};
const REMS={
  morning:{time:"06:15",on:true,label:"Morning list",sub:"What is planned and where to start"},
  revise:{time:"13:15",on:true,label:"Lunch review",sub:"Only when pieces are due for review"},
  evening:{time:"20:45",on:true,label:"Evening session",sub:"Only if something is still open"},
  streak:{time:"22:15",on:true,label:"Last call",sub:"Only if nothing is ticked today"},
  tomorrow:{time:"22:40",on:false,label:"Tomorrow in one line",sub:"To pack your bag and sleep"},
  deadline:{time:"10:30",on:true,label:"ICMAI dates",sub:"Registration, forms and admit card, as the last date gets near"},
  weekly:{time:"19:30",on:true,label:"Sunday summary",sub:"What the week looked like"},
  comeback:{time:"11:45",on:true,label:"Come back",sub:"If the app was not opened for two days"}};
/* each line: title | body. {f} first chapter, {p} its book, {n} items, {m} time, {r} reviews, {d} days to the exam, {s} streak */
const L={
morning:{k:["Good morning. {f} first.|{n} things today, about {m}. One at a time.","A calm start|Open with {f}. The rest of the day can wait.","Today is planned for you|{f}, then {r} short reviews. {m} in all."],
  s:["{f}|{n} items, {m}. {d} days to the exam.","Start: {f}|{m} today. First piece before office.","{n} items today|{p} first. Reviews after."],
  r:["Up. {f} won’t read itself.|{m} today. You have scrolled longer than that before breakfast.","{d} days left|The examiner is already awake. {f}, please.","Your alarm did its job|Your turn. {n} items, starting with {f}."],
  d:["Beta, uth ja|Pehle {f}, phir chai. Chalo, chai saath mein.","Sharma ji’s son is on chapter 9|You start with {f}. {m} only.","Nashta ready, book ready|{f} se shuru. {n} cheezein hain aaj."]},
revise:{k:["{r} quick reviews|Ten minutes now saves an hour in May.","Before you forget|{r} pieces are due. The easy kind of work."],
  s:["{r} reviews due|Do them at lunch.","Review window|{r} pieces. A few minutes each."],
  r:["Remember {f}?|Neither does your brain. {r} reviews are due.","Your memory called|It is dropping {r} chapters unless you look at them."],
  d:["Khana ho gaya?|Ab {r} chhote revisions. Phone toh haath mein hai hi.","Bas {r} cheezein dohrao|Kal bhool jaoge, aaj dekh lo."]},
evening:{k:["{n} left, about {m}|Do the first one. If you are tired after that, stop.","Evening session|{f} is waiting. Even half of it counts."],
  s:["{n} open, {m}|Sit down at nine. Phone away.","Still open: {f}|{m} finishes the day."],
  r:["{n} items are staring at you|{m}. One episode less.","The list did not shrink on its own|Strange. {n} left, {m}."],
  d:["Ghar aa gaye? Padh lo|{n} baaki hai. {m} mein ho jayega.","TV baad mein|Pehle {f}. Bas {m}."]},
streak:{k:["One tick is enough today|A five-minute review keeps your {s}-day run going.","Small day? That is fine|Tick one review and sleep."],
  s:["Nothing ticked today|One review, five minutes.","{s} days in a row|One review keeps it."],
  r:["{s} days, gone at midnight|For want of one five-minute review. Really?","Zero today|Even the interval in a movie is longer than one review."],
  d:["Beta, aaj kuch nahi kiya?|Ek chhota revision, phir so jao.","{s} din ki mehnat|Ek revision se bach jayegi."]},
tomorrow:{k:["Tomorrow: {f}|{m} planned. Sleep well."],s:["Tomorrow: {f}|{n} items, {m}."],r:["Tomorrow: {f}|Your excuses have the night off."],d:["Kal: {f}|Ab so jao, {m} ka kaam hai kal."]},
deadline:{k:["{t}|{left}. Better done today than on the last day."],s:["{t}|{left}."],r:["{t}|{left}. All this study needs a form behind it."],d:["{t}|{left}. Form bhar do, warna padhai ka kya fayda."]},
weekly:{k:["A week done|{s} days in a row. {d} days to the exam. See what moved."],s:["Week closed|Check the pace. {d} days left."],r:["Sunday audit|Material misstatement in your study hours? Go and look."],d:["Hafte ka hisaab|Dekho kitna hua. {d} din bache hain."]},
comeback:{k:["No guilt, just a restart|The plan has spread the missed work. Today starts with {f}.","It is all still here|Open it. The list is already lighter than you think."],
  s:["Two days missed|The plan has adjusted. Start with {f}."],r:["We thought you had passed already|No? Then {f}.","Abnormal idle time|Not chargeable to production. {f} is waiting."],d:["Kahan ho beta?|Book yaad kar rahi hai. {f} se shuru karo."]},
rest:{k:["Day off|Nothing planned. Rest properly."],s:["Day off|Back tomorrow."],r:["Day off|Enjoy it like you earned it. Did you?"],d:["Aaj chhutti|Kal se phir."]},
test:{k:["Reminders work|This is how they will look."],s:["Reminders work|Test message."],r:["Reminders work|No more “I forgot”."],d:["Haan, aa gaya|Ab roz yaad dilaungi."]}};
const LINK={revise:"plan",morning:"plan",evening:"plan",streak:"plan",tomorrow:"plan",deadline:"plan",weekly:"plan/progress",comeback:"plan"};
const pad=n=>String(n).padStart(2,"0"),hm=s=>{const a=String(s||"0:0").split(":").map(Number);return a[0]*60+(a[1]||0);};
const utc=s=>{const a=s.split("-").map(Number);return Date.UTC(a[0],a[1]-1,a[2]);},add=(s,n)=>new Date(utc(s)+n*864e5).toISOString().slice(0,10),diff=(a,b)=>Math.round((utc(b)-utc(a))/864e5);
const mins=m=>m<60?`${m} min`:`${Math.floor(m/60)}h${m%60?` ${pad(m%60)}m`:""}`;
function now(tz,date){const f=z=>new Intl.DateTimeFormat("en-CA",{timeZone:z,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});let F;try{F=f(tz||"Asia/Kolkata");}catch(e){F=f("Asia/Kolkata");}const P={};F.formatToParts(date||new Date()).forEach(x=>P[x.type]=x.value);const d=`${P.year}-${P.month}-${P.day}`;return {d,min:(+P.hour%24)*60+ +P.minute,dow:new Date(utc(d)).getUTCDay()};}
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h;};
/* which reminders should go out at this moment */
function due(n,st,at,sent){const out=[];n=n||{};st=st||{};sent=sent||{};const q=n.quiet||{from:"23:00",to:"06:00"},a=hm(q.from),b=hm(q.to),quiet=a===b?false:a<b?at.min>=a&&at.min<b:at.min>=a||at.min<b;if(quiet)return out;
  const D=(st.days||{})[at.d],T=(st.days||{})[add(at.d,1)],dd=st.exam?Math.max(0,diff(at.d,st.exam)):"",base={d:dd,s:st.streak||0};
  Object.keys(REMS).forEach(id=>{const def=REMS[id],r=(n.rems||{})[id]||{};if(!(r.on==null?def.on:r.on)||sent[id])return;const t=hm(r.time||def.time);if(at.min<t||at.min>t+150)return;
    const c=x=>({...base,f:x.f||"your list",p:x.p||"",n:x.o==null?x.n:x.o,m:mins(x.m||0),r:x.r||0});const same=st.open===at.d;/* the app was opened today, so its counts are fresh */
    if(id==="morning"){if(D&&D.type==="off")out.push({id,cat:"rest",x:base});else if(D&&(D.o||D.n))out.push({id,cat:"morning",x:c(D)});}
    if(id==="revise"&&D&&D.r)out.push({id,cat:"revise",x:c(D)});
    if(id==="evening"&&D&&D.type!=="off"&&D.o)out.push({id,cat:"evening",x:c(D)});
    if(id==="streak"&&D&&D.type!=="off"&&D.o&&D.o>=D.n)out.push({id,cat:"streak",x:c(D)});
    if(id==="tomorrow"&&T&&T.n)out.push({id,cat:"tomorrow",x:c({...T,o:T.n})});
    if(id==="weekly"&&at.dow===0)out.push({id,cat:"weekly",x:base});
    if(id==="comeback"&&st.open&&diff(st.open,at.d)>=2&&D)out.push({id,cat:"comeback",x:c(D)});
    if(id==="deadline"){const z=(st.admin||[]).map(x=>({...x,l:diff(at.d,x.by)})).filter(x=>x.from<=at.d&&x.l>=0&&([30,21,14,10,7,5].includes(x.l)||x.l<=3)).sort((x,y)=>x.l-y.l)[0];if(z)out.push({id,cat:"deadline",x:{...base,t:z.t,left:z.l===0?"Last date is today":z.l===1?"Last date is tomorrow":`${z.l} days to the last date`}});}});
  return out.slice(0,2);}
function write(cat,x,tones,salt){const all=Object.keys(TONES).filter(t=>!tones||!tones.length||tones.includes(t)),h=hash(cat+(salt||"")),t=all[h%all.length],list=(L[cat]||L.test)[t]||L[cat].k,s=list[(h>>>5)%list.length].replace(/\{(\w+)\}/g,(m,k)=>x&&x[k]!=null?x[k]:"");const [a,b]=s.split("|");return {title:a,body:b,tone:t,link:LINK[cat]||"plan"};}
return {TONES,REMS,due,write,now};
});
