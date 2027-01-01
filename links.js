/* Nodal: the World, one subject at a time, and what it is tied to. */
"use strict";
const SHORT={'5':'Law','6':'Fin Acc','7':'Tax','8':'Costing','9':'Ops & SM','10':'Corp Acc','11':'FM & DA','12':'Mgmt Acc','13':'Corp Law','14':'SFM','15':'Direct Tax','16':'SCM','17':'Audit','18':'CFR','19':'GST & Cus','20A':'PM & Val','20B':'Risk','20C':'Startup'};
const LV={1:["Same idea","Both books teach it"],2:["One step","One goes into the other"],3:["Two steps","Linked through something else"]};
/* every tie between one subject and the others. part = section or chapter id to narrow the subject to */
function ties(s,part){return cached("tie"+s+(part||""),()=>{const P=PX[s],mine=new Map();
  P.t.forEach(t=>{if(part&&t.S.id!==part&&t.C.id!==part)return;t.i.forEach(i=>{(mine.get(i)||mine.set(i,[]).get(i)).push(t);});});
  const out=[],seen=new Set(),inQ=new Map();const of=(i,q)=>{const k=i.x+"|"+q;let r=inQ.get(k);if(!r){r=i.t.map(x=>T[x]).filter(t=>t.P.id===q);inQ.set(k,r);}return r;};
  const push=(q,lv,i,j,how,via)=>{const k=q+"|"+j.x;if(seen.has(k))return;seen.add(k);out.push({q,lv,i,j,how,via,a:mine.get(i),b:of(j,q)});};
  mine.forEach((a,i)=>i.ps.forEach(q=>{if(q!==s)push(q,1,i,i,"same");}));
  const near=i=>[...i.to.map(j=>[j,"to"]),...i.from.map(j=>[j,"from"])];
  mine.forEach((a,i)=>near(i).forEach(([j,how])=>j.ps.forEach(q=>{if(q!==s)push(q,2,i,j,how);})));
  mine.forEach((a,i)=>near(i).forEach(([k])=>near(k).forEach(([j])=>{if(j!==i)j.ps.forEach(q=>{if(q!==s)push(q,3,i,j,"two",k);});})));
  return out;});}
const Links={s:"11",part:"",q:null,lv:new Set([1,2]),more:new Set(),text:"",mode:"tab",lvl:"I",
  load(){try{const o=JSON.parse(localStorage.getItem("nodal-links")||"{}");if(PX[o.s])this.s=o.s;if(Array.isArray(o.lv)&&o.lv.length)this.lv=new Set(o.lv);if(o.mode==="sky"||o.mode==="sub")this.mode=o.mode;if(LVN[o.lvl])this.lvl=o.lvl;}catch(e){}},
  keep(){const o={s:this.s,lv:[...this.lv],mode:this.mode,lvl:this.lvl};try{localStorage.setItem("nodal-links",JSON.stringify(o));}catch(e){}Arrange.keepView({world:o});},
  choose(s){if(s!==this.s){this.s=s;this.lvl=PX[s].L;this.part="";this.q=null;this.more.clear();this.text="";}this.keep();this.paint();},
  in(q){return this.lvl==="A"||PX[q].L===this.lvl;},
  score(){const o={};ties(this.s,this.part).forEach(x=>{if(this.lv.has(x.lv)&&this.in(x.q)){const r=o[x.q]||(o[x.q]={n:0,w:0,l:[0,0,0,0]});r.n++;r.l[x.lv]++;r.w+=[0,3,1.5,.4][x.lv];}});return o;},
  band(w,max){return w>=max*.55?0:w>=max*.22?1:2;},
  wheel(sc){const W=innerWidth<900?420:600,H=innerWidth<900?430:520,cx=W/2,cy=H/2,max=Math.max(1,...Object.values(sc).map(r=>r.w));
    const ids=PAPERS.map(p=>p.id).filter(id=>id!==this.s&&this.in(id)),step=2*Math.PI/ids.length,P=PX[this.s];let lines="",nodes="";
    ids.forEach((id,k)=>{const r=sc[id],p=PX[id],an=-Math.PI/2+k*step,b=r?this.band(r.w,max):3,f=[.46,.68,.88,1][b];
      const x=cx+Math.cos(an)*(cx-38)*f,y=cy+Math.sin(an)*(cy-30)*f,on=this.q===id,dim=this.q&&!on,rad=r?11+Math.min(9,Math.sqrt(r.n)*1.6):7;
      if(r)lines+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" style="stroke:oklch(var(--L) var(--C) ${p.h});stroke-width:${(1+Math.min(9,r.w/max*9)).toFixed(1)};opacity:${dim?.08:on?.9:.34}"/>`;
      nodes+=`<g class="nd" tabindex="0" role="button" aria-pressed="${on}" aria-label="${esc(p.n)}, ${r?pl(r.n,"tie"):"no ties"}" data-q="${id}" style="--h:${p.h};opacity:${dim?.35:r?1:.4}"><circle class="hit" cx="${x}" cy="${y+6}" r="28"/><circle cx="${x}" cy="${y}" r="${rad}" class="${r?"f":"o"}"/>${r?`<text class="c" x="${x}" y="${y+4}">${r.n}</text>`:""}<text x="${x}" y="${y+rad+13}">${SHORT[id]}</text></g>`;});
    return `<svg class="wheel" viewBox="0 0 ${W} ${H}" role="group" aria-label="Subjects tied to ${esc(P.n)}. Nearer and thicker means more closely tied.">${lines}${nodes}<g style="--h:${P.h}" class="mid"><circle cx="${cx}" cy="${cy}" r="44"/><text x="${cx}" y="${cy+5}">${SHORT[this.s]}</text></g></svg>`;},
  chips(l){return l.map(t=>`<button type="button" class="lk${isDone(t)?" known":""}" data-t="${t.id}">${esc(t.n)}${isDone(t)?" ✓":""}</button>`).join("");},
  list(){const all=ties(this.s,this.part).filter(x=>this.lv.has(x.lv)&&this.in(x.q)),find=this.text.toLowerCase().trim(),by={};
    all.forEach(x=>{if(this.q&&x.q!==this.q)return;if(find&&!(x.j.n+" "+x.i.n+" "+x.a.concat(x.b).map(t=>t.n).join(" ")).toLowerCase().includes(find))return;(by[x.q]=by[x.q]||[]).push(x);});
    const sc=this.score(),max=Math.max(1,...Object.values(sc).map(r=>r.w)),order=Object.keys(by).sort((a,b)=>sc[b].w-sc[a].w);
    if(!order.length)return `<p class="mu">Nothing matches. Turn on another kind of closeness, or clear the filters.</p>`;
    return order.map(q=>{const p=PX[q],l=by[q].sort((a,b)=>a.lv-b.lv||b.a.length+b.b.length-a.a.length-a.b.length),open=this.q===q||this.more.has(q)||!!find,show=l.slice(0,open?(this.more.has(q)||find?999:25):3);
      return `<section class="grp" style="--h:${p.h}"><div class="gh"><button type="button" data-q="${q}"><span class="pc">${esc(p.n)}</span><small>Paper ${q}. ${["Very close","Close","Looser"][this.band(sc[q].w,max)]}, ${pl(l.length,"tie")}</small></button></div>
      ${show.map(x=>`<div class="tie"><p class="ti"><button type="button" data-idea="${x.j.k}">${esc(x.j.n)}</button><span class="tag l${x.lv}">${x.how==="same"?"Same idea":x.how==="to"?"Comes next":x.how==="from"?"Comes before":"Two steps"}</span></p>
        ${x.how==="same"?"":`<p class="why">${x.how==="to"?`${esc(x.i.n)} goes on to create ${esc(x.j.n)}`:x.how==="from"?`${esc(x.j.n)} goes into ${esc(x.i.n)}`:`${esc(x.i.n)}, then ${esc(x.via.n)}, then ${esc(x.j.n)}`}</p>`}
        <div class="side2"><span>${SHORT[this.s]}</span><div>${this.chips(x.a.slice(0,3))}</div><span class="pc">${SHORT[q]}</span><div>${this.chips(x.b.slice(0,3))}</div></div></div>`).join("")}
      ${l.length>show.length?`<button type="button" class="btn q" data-more="${q}">Show all ${l.length}</button>`:""}</section>`;}).join("");},
  paint(){const el=$("wHub");if(!el||el.hidden||UI.tab!=="world")return;const top=el.scrollTop,P=PX[this.s],sc=this.score(),all=ties(this.s,this.part),n=k=>all.filter(x=>x.lv===k&&this.in(x.q)&&(!this.q||x.q===this.q)).length;
    const parts=(P.s.length>1?P.s.map(S=>`<option value="${S.id}"${this.part===S.id?" selected":""}>Section ${S.s}: ${esc(S.n)}</option>`).join(""):"")+P.ch.map(c=>`<option value="${c.id}"${this.part===c.id?" selected":""}>${esc(c.n)}</option>`).join("");
    const shown=all.filter(x=>this.lv.has(x.lv)&&this.in(x.q)&&(!this.q||x.q===this.q));
    el.innerHTML=`<div class="col wide" data-board="wheel"><div class="subs" data-b="subjects" data-n="Subjects" role="group" aria-label="Choose a subject">${bookOrder("I").concat(FINAL_ALL).map(id=>`<button type="button" data-s="${id}" aria-pressed="${id===this.s}" style="--h:${PX[id].h}">${SHORT[id]}</button>`).join("")}</div>
      <div class="hub" data-wrap><div class="hl" data-b="wheel" data-n="Wheel"><h1 class="pc" style="--h:${P.h}">${esc(P.n)}</h1><p class="lead">${pl(new Set(shown.map(x=>x.q)).size,"subject")} tied to it, through ${pl(shown.length,"link")}. Nearer and thicker means closer.</p>
        <select id="wPart" aria-label="Narrow to a chapter" style="margin-top:14px"><option value="">All of ${SHORT[this.s]}</option>${parts}</select>
        <div class="seg lvs" role="group" aria-label="Which level">${Object.entries(LVN).map(([k,v])=>`<button type="button" data-lvl="${k}" aria-pressed="${this.lvl===k}">${v}</button>`).join("")}</div>
        <div class="seg lvs" role="group" aria-label="How closely related">${[1,2,3].map(k=>`<button type="button" data-lv="${k}" aria-pressed="${this.lv.has(k)}" title="${LV[k][1]}">${LV[k][0]} <small>${n(k)}</small></button>`).join("")}</div>
        ${this.wheel(sc)}<p class="sm mu">${this.q?`Showing only ${esc(PX[this.q].n)}. <button type="button" class="lk" data-q="${this.q}">Show all subjects</button>`:"Tap a subject in the picture to see only that one."}</p></div>
      <div class="hr" data-b="list" data-n="Links" data-col="side"><input type="search" id="wFind" placeholder="Find in these links, such as WACC" aria-label="Find in these links" value="${esc(this.text)}"><div id="wList">${this.list()}</div></div></div></div>`;el.scrollTop=top;},
  view(){const m=this.mode,sky=m==="sky";$("wTab").hidden=m!=="tab";$("wHub").hidden=m!=="sub";$("wSky").hidden=!sky;$("wMode").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.m===m));
    World.stage.on=UI.tab==="world"&&sky;if(UI.tab!=="world")return;if(sky){World.stage.size();if(!UI.worlded){UI.worlded=1;if(!Arrange.camLoad("sky",World.stage,World.box()))World.home(0);}UI.panel(World.sel||{type:"books"});}else{UI.closePanel();if(m==="tab")Tbl.paint();else this.paint();}},
  bind(){this.load();const h=$("wHub");
    $("wMode").onclick=e=>{const b=e.target.closest("[data-m]");if(b){this.mode=b.dataset.m;this.keep();this.view();}};
    const act=e=>{const q=s=>e.target.closest(s);let b;
      if(b=q("[data-s]")){this.choose(b.dataset.s);return;}
      if(b=q("[data-lvl]")){this.lvl=b.dataset.lvl;this.q=null;this.keep();this.paint();return;}
      if(b=q("[data-lv]")){const k=+b.dataset.lv;this.lv.has(k)?this.lv.size>1&&this.lv.delete(k):this.lv.add(k);this.keep();this.paint();return;}
      if(b=q("[data-more]")){this.more.add(b.dataset.more);this.paint();return;}
      if(b=q("[data-q]")){const id=b.dataset.q;this.q=this.q===id?null:id;this.paint();if(this.q&&innerWidth<900&&b.closest(".wheel"))h.querySelector(".hr").scrollIntoView({behavior:calm()?"auto":"smooth"});return;}
      if(b=q("[data-t]")){UI.panel({type:"topic",id:b.dataset.t});return;}
      if(b=q("[data-idea]")){UI.panel({type:"idea",id:b.dataset.idea});}};
    h.addEventListener("click",act);h.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.closest("g.nd")){e.preventDefault();act(e);}});
    h.addEventListener("change",e=>{if(e.target.id==="wPart"){this.part=e.target.value;this.more.clear();this.paint();}});
    h.addEventListener("input",e=>{if(e.target.id==="wFind"){this.text=e.target.value;$("wList").innerHTML=this.list();}});}
};
