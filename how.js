/* Nodal: what to do, step by step, for every piece of the plan, and the page viewer. */
"use strict";
const How={
  /* which kind of work a piece is, because each kind is studied differently */
  type(u){const p=u.P.id;if(p==="5"||p==="13")return "law";if(p==="7"||p==="15"||p==="19")return "tax";
    const f=u.t.some(t=>t.p.some(x=>x[0]==="f"||(x[0]==="t"&&x[2].some(i=>i[0]==="f"))));return u.S.th||!f?"theory":"num";},
  /* item k of n goes to the first piece whose share of the chapter reaches it, so nothing is left out or given twice */
  share(list,ws,i){const tot=ws.reduce((a,b)=>a+b,0),n=list.length;let lo=0;for(let k=0;k<i;k++)lo+=ws[k];const hi=lo+ws[i];
    return list.filter((_,k)=>{const at=(k+1)/n*tot;return at>lo+1e-6&&at<=hi+1e-6;});},
  memo:{},
  piece(u){let m=this.memo[u.id];if(m)return m;
    const c=STEPS.ch[u.C.id]||{},ws=u.C.u.map(x=>x.m),i=u.no-1,last=i===ws.length-1,W=ws.reduce((a,b)=>a+b,0),part=ws[i]/W;
    const pages=[];(c.read||[]).forEach(([b,a,z])=>{for(let p=a;p<=z;p++)pages.push([b,p]);});
    const read=[];this.share(pages,ws,i).forEach(([b,p])=>{const l=read[read.length-1];if(l&&l[0]===b&&l[2]===p-1)l[2]=p;else read.push([b,p,p]);});
    const qs=(c.q||[]).map((q,k)=>({n:q[0],t:q[1],page:q[2],min:q[3]||15,first:k===0}));
    const tp=new Set();(c.t||[]).forEach(([,a,z])=>{for(let p=a;p<=z;p++)tp.add(p);});
    return m=this.memo[u.id]={read,n:read.reduce((a,r)=>a+r[2]-r[1]+1,0),see:(c.read?null:c.see)||null,none:!c.read&&!c.see,t:c.t||[],tn:tp.size*part,
      q:this.share(qs,ws,i),ex:last?(c.ex||[]):[],obj:last?c.obj||null:null,back:last?(c.back||[]):[],first:qs[0]||null};},
  /* minutes: reading with illustrations, then the master template */
  learnMin(u){const p=this.piece(u),k=this.type(u),r=k==="num"||k==="tax"?2.8:2.2;return Math.max(10,Math.round(p.n*r+p.tn*6+p.back.length*5+(p.see||p.none?u.m*.5:0)));},
  setMin(q,all){return all||q.first?q.min:8;},
  pracMin(u,all){const p=this.piece(u);let m=p.q.reduce((a,q)=>a+this.setMin(q,all),0);p.ex.forEach(([,a,z])=>m+=(z-a+1)*3);if(p.obj)m+=(p.obj[1]-p.obj[0]+1)*10;return Math.max(10,Math.round(m/5)*5);},
  apply(){const all=!!cfg().allq;this.all=all;UL.forEach(u=>{u.lm=this.learnMin(u);u.pm=this.pracMin(u,all);});},

  extra(){return cached("extraq",()=>UL.reduce((a,u)=>a+(u.P.L==="I"?this.piece(u).q.reduce((b,q)=>b+(q.first?0:q.min-8),0):0),0));},

  /* ---------- the steps ---------- */
  off(b){return STEPS.books[b].off;},
  pr(b,a,z){const o=this.off(b),x=a-o,y=z-o;const name=b==="7W"?"GST workbook":(b==="7A"||b==="7B")?`Paper ${b} book`:"Book";
    return x>0?`${name} page${a===z?"":"s"} ${x}${a===z?"":`–${y}`}`:`${name} PDF page${a===z?"":"s"} ${a}${a===z?"":`–${z}`}`;},
  book(b,a,z){return {v:`book:${b}:${a}:${z}`,l:this.pr(b,a,z)};},
  doc(sec,kind,a,z,label){const d=STEPS.docs[sec]&&STEPS.docs[sec][kind];if(!d)return null;return {v:`doc:${sec}:${kind}:${a}:${z||a}`,l:`${label}, page${z&&z>a?"s":""} ${a}${z&&z>a?`–${z}`:""}`};},
  tmpl(u,p){const law=u.P.id==="5",nm=law?"Chart":"Template";return p.t.map(([n,a,z])=>this.doc(u.S.id,"t",a,z,`${nm} ${n}`)).filter(Boolean);},
  names(u,n){const l=u.t.filter(t=>!t.wn).map(t=>t.n);return l.slice(0,n||4).join("; ")+(l.length>(n||4)?` and ${l.length-(n||4)} more`:"");},
  steps(x){const [k,...r]=x.split(":"),id=r.join(":");
    if(k==="T"){if(r[0]!=="test")return [];const s=SEC[r[1]],d=STEPS.docs[s.id]||{};
      if(!d.p)return [{h:"Section test",d:"Answer the end-of-module questions of this section from the book again, closed book, against the clock."}];
      return [{h:"Sit the practice paper",d:"Closed book, on paper, one sitting. 50 minutes for Section A, then 25 minutes a question.",o:[this.doc(s.id,"p",1,d.p[1],"Practice paper")]},
        {h:"Mark it against the solutions",d:"Every lost mark goes into Mistakes. Then add your score.",o:[d.s&&this.doc(s.id,"s",1,d.s[1],"Solutions")]}];}
    const u=U[id],p=this.piece(u),kind=this.type(u),out=[],sec=u.S.id,fq=p.first,names=this.names(u),P=u.P.id;
    /* long readings are cut into blocks of about 12 pages, each ticked off on its own */
    const chunks=[];p.read.forEach(([b,a,z])=>{for(let x=a;x<=z;){let y=Math.min(z,x+11);if(z-y<4)y=z;chunks.push([b,x,y]);x=y+1;}});
    const books=chunks.map(([b,a,z])=>this.book(b,a,z)),tm=this.tmpl(u,p),num=p.t.map(t=>t[0]).join(", ");
    const reuse=p.see&&{v:`book:${p.see[1]}:${p.see[2]}:${p.see[3]}`,l:this.pr(p.see[1],p.see[2],p.see[3])};
    if(k==="L"){
      if(kind==="num"&&known(P)&&u.no===1&&fq)out.push({h:"Try before you read, 10 minutes",d:`You met this in your BBA. Attempt Question ${fq.n} cold and mark what you could not start. Read with those gaps in mind.`,o:[this.doc(sec,"q",fq.page,fq.page,`Question ${fq.n}`)]});
      if(kind==="law"&&tm.length)out.push({h:P==="5"?"See the chart first, 5 minutes":"See the template first, 5 minutes",d:"Get the shape of the law before the detail: who, what, limits, time limits.",o:tm});
      if((kind==="theory"||kind==="tax")&&tm.length)out.push({h:"Look at the headings first, 3 minutes",d:"Turn each heading in the template into a question. You will read the book to answer it.",o:tm});
      const how={num:"Read the theory once. For every illustration, cover the answer, solve it on paper, then compare. Do not skip one.",
        theory:"After each heading, shut the book and say the points aloud. Note any list with its number of items.",
        law:"Note section numbers, limits, days and penalties. Read every case and say what it decided.",
        tax:"Read the rule, then solve each illustration yourself. Note section numbers and limits."}[kind];
      const tail=p.back.map(([b,a,z])=>this.book(b,a,z));
      if(books.length)books.forEach((o,i)=>out.push({h:books.length>1?`Read the book, part ${i+1} of ${books.length}`:"Read the book, every page",d:i?"Same way: every page, every illustration.":how,o:[o]}));
      if(books.length&&tail.length)out.push({h:"Tables at the back of the book",d:"Look them over once, so you know what is given.",o:tail});
      if(books.length){}
      else if(reuse)out.push({h:"Go back to these book pages",d:`These topics share pages with “${CH[p.see[0]].n}”. Reread only the part on: ${names}.`,o:[reuse]});
      else if(p.none)out.push({h:"Not in your book",d:"These come from a law change after the book. Read them in the notes on the map and check the current text on the government website."});
      else out.push({h:"Reread",d:`Go over the pages from the part before, only for: ${names}.`});
      if(P==="7")out.push({h:"Check the Act before June",d:"ICMAI had not said (December 2026) whether June 2027 uses the Income-tax Act 2025 or 1961. Look for the circular around March."});
      if(tm.length&&kind!=="law")out.push({h:`Master template ${num}`,d:kind==="num"||kind==="tax"?"Check it against what you just solved. Shut it and write the blank format, with its working notes, from memory.":"Add anything the book had that you would not have recalled. Then shut it and rewrite the headings.",o:tm});
      out.push({h:"Shut everything and recall",d:kind==="num"?`Write every formula and format for: ${names}.`:kind==="law"?`Redraw the chart from memory, with sections and limits, for: ${names}.`:`Write the headings and points for: ${names}.`});
    }else if(k==="P"){
      p.ex.forEach(([b,a,z])=>out.push({h:"Book questions at the end of the module",d:"Multiple choice first (30 of the 100 marks are multiple choice), then the written ones.",o:[this.book(b,a,z)]}));
      const full=p.q.filter(q=>this.all||q.first),brief=p.q.filter(q=>!(this.all||q.first));
      full.forEach(q=>out.push({h:`Master question ${q.n}, ${q.min} min`,d:`${q.t?q.t[0].toUpperCase()+q.t.slice(1)+". ":""}On paper, against the clock. Stop scrolling at the “Answer” heading. Then mark yours line by line.`,o:[this.doc(sec,"q",q.page,q.page,`Question ${q.n}`)]}));
      if(brief.length)out.push({h:`Set up question${brief.length>1?"s":""} ${brief.map(q=>q.n).join(", ")}`,d:"About 8 minutes each: write the format and the first working, then read the answer. Solve in full any you could not start, and mark that chapter weak.",o:brief.map(q=>this.doc(sec,"q",q.page,q.page,`Question ${q.n}`)).filter(Boolean)});
      if(p.obj)out.push({h:"Objective questions for the whole section",d:"Answer all, then check. Note the wrong ones.",o:[this.doc(sec,"q",p.obj[0],p.obj[1],"Objective")]});
      if(!out.length&&(kind==="num"||kind==="tax"))out.push({h:"Redo two illustrations",d:`Take the two longest illustrations from these pages and solve them on a blank sheet, against the clock. ${fq?`Master Question ${fq.n} comes with the last part of this chapter.`:""}`,o:books});
      if(!out.length)out.push({h:"Write one answer",d:`Take one of these and write a 7-mark answer in 12 minutes, then check it against the ${P==="5"?"chart and book":"book"}: ${names}.`});
      out.push({h:"Keep what went wrong",d:"Add each mistake in Plan, Mistakes. It comes back after 3, 10 and 30 days."});
    }else if(k==="R"){
      out.push({h:"Say it before you look",d:kind==="num"?`Formulas and format for: ${names}.`:`Headings and points for: ${names}.`});
      if(tm.length)out.push({h:"Open only where you stuck",d:"Tick the review if you knew it. Choose Hard if you did not, and it comes back tomorrow.",o:tm});
      const q=p.q[0]||(u.no===1&&fq);if(q&&(kind==="num"||kind==="tax"))out.push({h:"One sum, to stay quick",d:`Redo one part of Question ${q.n} without looking.`,o:[this.doc(sec,"q",q.page,q.page,`Question ${q.n}`)]});
    }
    return out.map(s=>({...s,o:(s.o||[]).filter(Boolean)}));},

  stepDone(x,i){const [,...r]=x.split(":"),u=U[r.join(":")];return !!u&&!!((pd(u.P.id).w||{})[`${x}#${i}`]);},
  tick(x,i,on){const [k,...r]=x.split(":"),u=U[r.join(":")];if(!u)return;DB.patch("p-"+u.P.id,{w:{[`${x}#${i}`]:on?today():null}},true);
    const n=this.steps(x).length;if(on&&[...Array(n).keys()].every(j=>this.stepDone(x,j))&&!itemDone(x,today())){setItem(x,true,"ok");UI.toast("All steps done. Ticked off.");}},
  html(x){const tickable=x[0]==="L"||x[0]==="P",dn=itemDone(x,today());
    return `<ol class="how">${this.steps(x).map((s,i)=>{const on=tickable&&(dn||this.stepDone(x,i));return `<li class="${on?"dn":""}">${tickable?`<button type="button" class="ck" role="checkbox" aria-checked="${on}" data-step="${x}#${i}" aria-label="Step ${i+1}: ${esc(s.h)}">${CK}</button>`:`<span class="no num">${i+1}</span>`}<div><b>${esc(s.h)}</b><p>${esc(s.d)}</p>${s.o&&s.o.length?`<p class="op">${s.o.map(o=>window.claude?`<span class="pg-ref">${esc(o.l)}</span>`:`<button type="button" data-view="${o.v}">${esc(o.l)}</button>`).join("")}</p>`:""}</div></li>`;}).join("")}</ol>`;}
};

/* ---------- your ICMAI books stay on this device; they are never uploaded ---------- */
const Books={db:null,have:new Set(),
  open(){return this.db||(this.db=new Promise((ok,no)=>{const r=indexedDB.open("nodal-books",1);r.onupgradeneeded=()=>r.result.createObjectStore("b");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);}));},
  async run(mode,fn){const db=await this.open();return new Promise((ok,no)=>{const t=db.transaction("b",mode),q=fn(t.objectStore("b"));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error);});},
  async list(){try{this.have=new Set(await this.run("readonly",s=>s.getAllKeys()));}catch(e){}return this.have;},
  get(k){return this.run("readonly",s=>s.get(k));},
  async put(k,file){await this.run("readwrite",s=>s.put(file,k));this.have.add(k);},
  label:k=>k==="7W"?"Paper 7 GST workbook":`Paper ${k}`,
  /* a book is known by its number of pages; the file name settles the two that tie */
  match(name,n){const all=Object.entries(STEPS.books).filter(([,b])=>b.n===n).map(([k])=>k);if(all.length<2)return all[0]||null;
    const s=name.toLowerCase().replace(/[^a-z0-9]+/g,"");return all.find(k=>s.includes(STEPS.books[k].f.toLowerCase().replace(/^[0-9a-f]{8}-/,"").replace(/\.pdf$/,"").replace(/[^a-z0-9]+/g,"")))||all.find(k=>new RegExp(`(paper|p)0*${k.toLowerCase()}(?![0-9])`).test(s))||null;},
  async add(files){const got=[],bad=[];let lib;try{lib=await Viewer.lib();}catch(e){return {got,bad:[...files].map(f=>f.name)};}
    for(const f of files){try{const task=lib.getDocument({data:new Uint8Array(await f.arrayBuffer())}),d=await task.promise,k=this.match(f.name,d.numPages);await task.destroy();if(k){await this.put(k,f);got.push(this.label(k));}else bad.push(f.name);}catch(e){bad.push(f.name);}}
    try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch(e){}return {got,bad};}
};

/* ---------- the page viewer: opens exactly the pages a step names ---------- */
const Viewer={mod:null,task:null,doc:null,key:"",zoom:1,io:null,cur:null,
  async lib(){if(!this.mod){this.mod=await import("./vendor/pdf.min.mjs");this.mod.GlobalWorkerOptions.workerSrc="vendor/pdf.worker.min.mjs";}return this.mod;},
  el(){let v=$("viewer");if(v)return v;v=document.createElement("div");v.id="viewer";v.hidden=true;v.setAttribute("role","dialog");v.setAttribute("aria-label","Pages");
    v.innerHTML=`<div class="vh"><div><b id="vT"></b><span id="vS"></span></div><button type="button" data-vw="zoom" aria-pressed="false">Bigger</button><button type="button" data-vw="shut">Close</button></div><div class="vb" id="vB"></div>`;
    document.body.appendChild(v);
    v.addEventListener("click",e=>{const b=e.target.closest("[data-vw]");if(!b)return;const a=b.dataset.vw;
      if(a==="shut")this.shut();if(a==="zoom"){this.zoom=this.zoom>1?1:1.8;b.setAttribute("aria-pressed",this.zoom>1);b.textContent=this.zoom>1?"Fit":"Bigger";this.draw();}
      if(a==="before"){this.cur.from=Math.max(this.cur.min,this.cur.from-3);this.draw();}if(a==="after"){this.cur.to=Math.min(this.cur.max,this.cur.to+3);this.draw();}});
    v.addEventListener("change",async e=>{if(e.target.id!=="vF")return;const r=await Books.add(e.target.files);if(Books.have.has(this.cur.book))this.show(this.cur.spec);else UI.toast(r.got.length?`Added ${r.got.join(", ")}. This step needs ${Books.label(this.cur.book)}.`:"That file is not the book this step needs.");});
    return v;},
  async show(spec){const [t,a,b,c,d]=spec.split(":"),v=this.el();v.hidden=false;document.body.classList.add("viewing");this.ret=document.activeElement;
    const box=$("vB");box.innerHTML=`<p class="mu vm">Opening…</p>`;
    let cur;if(t==="doc"){const [at,n]=STEPS.docs[a][b],name={t:a.startsWith("5")?"Chart":"Master templates",q:"Master questions",p:"Practice paper",s:"Solutions"}[b];
      cur={spec,key:"d"+a,title:`${name}, Paper ${a}`,from:at+Number(c),to:at+Number(d),min:at+1,max:at+n,base:at,url:`papers/${a}.pdf`};}
    else{const bk=a,m=STEPS.books[bk];cur={spec,key:"b"+bk,book:bk,title:Books.label(bk),from:Number(b),to:Number(c),min:1,max:m.n,base:m.off,url:null};}
    this.cur=cur;$("vT").textContent=cur.title;$("vS").textContent="";v.querySelector("[data-vw=shut]").focus({preventScroll:true});
    try{const lib=await this.lib();
      if(this.key!==cur.key||!this.doc){if(this.task){await this.task.destroy();this.task=this.doc=null;}this.key="";
        let src;if(cur.book){const f=await Books.get(cur.book);if(!f){box.innerHTML=`<div class="vm"><p><b>${esc(Books.label(cur.book))} is not on this device yet.</b></p><p class="mu">Choose the ICMAI PDF you downloaded. It stays on this device and is not uploaded. You do this once for each book.</p><p class="mu">This step needs ${esc(How.pr(cur.book,cur.from,cur.to))} (PDF pages ${cur.from} to ${cur.to}).</p><p><label class="btn">Choose the PDF<input type="file" id="vF" accept="application/pdf" hidden></label></p></div>`;return;}src={data:new Uint8Array(await f.arrayBuffer())};}else src={url:cur.url};
        this.task=lib.getDocument(src);this.doc=await this.task.promise;this.key=cur.key;}
      if(this.cur===cur)this.draw();
    }catch(e){if(this.cur===cur)box.innerHTML=`<div class="vm"><p><b>Could not open the file.</b></p><p class="mu">${cur.book?"Add the book again from Settings.":"Check that the papers folder is in your repository, or connect to the internet once so it can be saved."}</p></div>`;}},
  draw(){const cur=this.cur,box=$("vB");if(!this.doc||!cur)return;if(this.io)this.io.disconnect();
    $("vS").textContent=`pages ${cur.from-cur.base} to ${cur.to-cur.base}`;
    const w=Math.min(box.clientWidth-16,900)*this.zoom;box.innerHTML=(cur.from>cur.min?`<button type="button" class="vx" data-vw="before">Show earlier pages</button>`:"")+
      Array.from({length:cur.to-cur.from+1},(_,i)=>`<div class="vp" data-p="${cur.from+i}" style="width:${w}px;height:${Math.round(w*1.41)}px"><span>${cur.from+i-cur.base}</span></div>`).join("")+(cur.to<cur.max?`<button type="button" class="vx" data-vw="after">Show later pages</button>`:"");
    const doc=this.doc;const paint=async el=>{try{const page=await doc.getPage(Number(el.dataset.p)),one=page.getViewport({scale:1}),dpr=Math.min(2.5,window.devicePixelRatio||1),vp=page.getViewport({scale:w/one.width*dpr});
        const cv=document.createElement("canvas");cv.width=vp.width;cv.height=vp.height;cv.style.width="100%";cv.style.height="100%";el.style.height=Math.round(w*one.height/one.width)+"px";el.textContent="";el.appendChild(cv);await page.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;}catch(e){}};
    /* draw only what is near the screen, and free what has scrolled far away */
    this.io=new IntersectionObserver(es=>es.forEach(e=>{const el=e.target;if(e.isIntersecting){if(!el.dataset.on){el.dataset.on="1";paint(el);}}else if(el.dataset.on){delete el.dataset.on;el.textContent="";}}),{root:box,rootMargin:"900px 0px"});
    box.querySelectorAll(".vp").forEach(el=>this.io.observe(el));box.scrollTop=0;},
  shut(){const v=$("viewer");if(!v||v.hidden)return;v.hidden=true;document.body.classList.remove("viewing");if(this.io)this.io.disconnect();$("vB").innerHTML="";if(this.ret&&document.contains(this.ret))this.ret.focus({preventScroll:true});}
};
Books.list();How.apply();
