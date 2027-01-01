/* Nodal: the World as a table. Pick what you are studying; every related topic is listed with how close it is. */
"use strict";
const LVN={I:"Inter",F:"Final",A:"Both"};
const ALIAS={tvm:"time value of money",wacc:"weighted average cost of capital",capm:"capital asset pricing",cvp:"cost volume profit",abc:"activity based",eoq:"order quantity",ebq:"batch quantity",itc:"input tax credit",npv:"net present value",irr:"internal rate of return",eva:"economic value added",fema:"foreign exchange management",csr:"corporate social responsibility",bep:"break even",pert:"pert",lpp:"linear programming",tds:"tax deducted at source",gst:"gst",ind:"ind"};
const GENERIC=new Set(["management","accounting","and","of","the","in","a","an","for","to","analysis"]);
let MIX=null;
function matchIndex(){if(!MIX){MIX={};MATCH.ids.forEach((id,k)=>MIX[id]=k);}return MIX;}
/* every topic whose name, chapter or concept matches the words typed */
function searchTopics(q){
  let s=" "+q.toLowerCase().replace(/[^a-z0-9& ]+/g," ").replace(/\s+/g," ").trim()+" ";
  Object.entries(ALIAS).forEach(([k,v])=>{if(k!==v)s=s.replace(" "+k+" "," "+v+" ");});
  let w=s.trim().split(" ").filter(Boolean);if(!w.length)return [];
  const main=w.filter(x=>!GENERIC.has(x));if(main.length)w=main;
  w=w.map(x=>x.length>4?x.replace(/(ies)$/,"y").replace(/s$/,""):x);
  const hay=cached("hay",()=>{const h={};TL.forEach(t=>h[t.id]=(" "+t.n+" "+t.C.n+" "+t.i.map(i=>i.n).join(" ")).toLowerCase().replace(/[^a-z0-9& ]+/g," "));return h;});
  const hits=TL.map(t=>[t,w.filter(x=>hay[t.id].includes(" "+x)).length]);
  const best=Math.max(0,...hits.map(x=>x[1]));if(!best||best<Math.ceil(w.length/2))return [];
  return hits.filter(x=>x[1]===best).map(x=>x[0]);
}
const Tbl={
  src:{type:"paper",id:"11"},lvl:"I",min:20,kind:"",state:"",sort:["m",-1],f:{sub:null,ch:null,rel:null},text:"",shown:150,pop:null,
  load(){try{const o=JSON.parse(localStorage.getItem("nodal-table")||"{}");
    if(o.src&&((o.src.type==="paper"&&PX[o.src.id])||(o.src.type==="chapter"&&CH[o.src.id])||(o.src.type==="topic"&&T[o.src.id])||o.src.type==="search"))this.src=o.src;
    if(LVN[o.lvl])this.lvl=o.lvl;if([20,40,60,80].includes(o.min))this.min=o.min;}catch(e){}
    if(this.src.type==="search")this.text=this.src.id;},
  keep(){const o={src:this.src,lvl:this.lvl,min:this.min};try{localStorage.setItem("nodal-table",JSON.stringify(o));}catch(e){}Arrange.keepView({table:o});},
  paper(){const s=this.src;return s.type==="paper"?s.id:s.type==="chapter"?CH[s.id].P.id:s.type==="topic"?T[s.id].P.id:null;},
  sources(){const s=this.src;return s.type==="paper"?PX[s.id].t:s.type==="chapter"?CH[s.id].t:s.type==="topic"?[T[s.id]]:searchTopics(s.id);},
  label(){const s=this.src;return s.type==="paper"?PX[s.id].n:s.type==="chapter"?CH[s.id].n:s.type==="topic"?T[s.id].n:"“"+s.id+"”";},
  set(src,lvl){const before=this.paper();this.src=src;this.f={sub:null,ch:null,rel:null};this.shown=150;this.pop=null;
    if(lvl)this.lvl=lvl;else if(src.type==="search")this.lvl="A";else{const p=this.paper();if(p!==before)this.lvl=PX[p].L;}
    this.keep();},
  from(v){if(!v)return;if(v.type==="topic"&&T[v.id])this.set({type:"topic",id:v.id});else if(v.type==="book"&&PX[v.id])this.set({type:"paper",id:v.id});this.text="";this.paint();},
  /* one row for every related topic, keeping its strongest link to what you chose */
  all(){const src=this.sources(),ix=matchIndex(),mine=new Set(src.map(t=>t.id)),own=this.src.type==="paper"?this.src.id:null,best=new Map();
    src.forEach(s=>(MATCH.r[ix[s.id]]||[]).forEach(r=>{const id=MATCH.ids[r[0]],t=T[id];if(!t||mine.has(id)||t.P.id===own)return;
      const o=best.get(id);if(!o)best.set(id,{t,m:r[1],s,r,more:0});else{o.more++;if(r[1]>o.m){o.m=r[1];o.s=s;o.r=r;}}}));
    const rows=[...best.values()];
    if(this.src.type==="search")src.forEach(t=>rows.push({t,m:100,s:t,r:null,more:0}));
    return rows;},
  how(x){if(!x.r)return "This is what you searched for";const [,,k,a,b]=x.r,A=a>=0?IDEAS[a].n:"",B=b>=0?IDEAS[b].n:"";
    return k===0?"Same idea: "+A:k===1?"Uses what you learn: "+A+" → "+B:k===2?"Comes before it: "+B+" → "+A:k===3?"Two steps apart: "+A+" … "+B:"Similar wording and formulas";},
  terms(x){return x.r?x.r.slice(5).map(i=>MATCH.w[i]).filter(Boolean).join(", "):"";},
  base(){return this.all().filter(x=>this.lvl==="A"||x.t.P.L===this.lvl);},
  val(k,x){return k==="sub"?x.t.P.id:k==="ch"?x.t.C.id:x.s.id;},
  pass(x,skip){const f=this.f;
    if(x.m<this.min)return false;
    if(this.kind!==""&&!(x.r&&(this.kind==="same"?x.r[2]===0:this.kind==="step"?x.r[2]>0&&x.r[2]<4:x.r[2]===4)))return false;
    if(this.state==="todo"&&isDone(x.t))return false;if(this.state==="done"&&!isDone(x.t))return false;
    return ["sub","ch","rel"].every(k=>k===skip||!f[k]||f[k].has(this.val(k,x)));},
  rows(){const [k,d]=this.sort,ord=bookOrder("I").concat(FINAL_ALL),key=k==="m"?x=>x.m:k==="sub"?x=>ord.indexOf(x.t.P.id):k==="t"?x=>x.t.n.toLowerCase():x=>x.s.n.toLowerCase();
    return this.base().filter(x=>this.pass(x)).sort((a,b)=>{const p=key(a),q=key(b);return p<q?-d:p>q?d:b.m-a.m||ord.indexOf(a.t.P.id)-ord.indexOf(b.t.P.id);});},
  /* ---------- drawing ---------- */
  paint(){const el=$("wTab");if(!el||el.hidden)return;const top=el.scrollTop,p=this.paper(),s=this.src;
    const ord=bookOrder("I").concat(FINAL_ALL),cid=s.type==="chapter"?s.id:s.type==="topic"?T[s.id].C.id:"";
    const opt=(v,t,on)=>`<option value="${v}"${on?" selected":""}>${esc(t)}</option>`;
    el.innerHTML=`<div class="col wide" data-board="tab">
      <div data-b="filters" data-n="Filters"><div class="tq"><label class="fld">Show related topics from<div class="seg" role="group">${Object.entries(LVN).map(([k,v])=>`<button type="button" data-lvl="${k}" aria-pressed="${this.lvl===k}">${v}</button>`).join("")}</div></label>
        <label class="fld">Subject<select id="tSub">${s.type==="search"?opt("","Choose a subject",true):""}${["I","F"].map(L=>`<optgroup label="${LVN[L]}">${ord.filter(i=>PX[i].L===L).map(i=>opt(i,"Paper "+i+". "+PX[i].n,i===p)).join("")}</optgroup>`).join("")}</select></label>
        <label class="fld">Chapter<select id="tCh"${p?"":" disabled"}>${opt("","All chapters",!cid)}${p?PX[p].ch.map(c=>opt(c.id,c.n,c.id===cid)).join(""):""}</select></label>
        <label class="fld">Topic<select id="tTop"${cid?"":" disabled"}>${opt("","All topics",s.type!=="topic")}${cid?CH[cid].t.map(t=>opt(t.id,t.n,t.id===s.id)).join(""):""}</select></label></div>
      <input type="search" id="tFind" placeholder="${innerWidth<900?"Or search any topic":"Or type any topic: portfolio management, time value of money, ITC…"}" aria-label="Search for any topic" value="${esc(this.text)}">
      <div class="tq2"><select id="tMin" aria-label="Smallest match to show">${[20,40,60,80].map(v=>opt(v,"Match "+v+"% or more",v===this.min)).join("")}</select>
        <select id="tKind" aria-label="Kind of link">${opt("","Every kind of link",!this.kind)}${opt("same","Same idea only",this.kind==="same")}${opt("step","One builds on the other",this.kind==="step")}${opt("words","Similar wording only",this.kind==="words")}</select>
        <select id="tState" aria-label="Done or not">${opt("","Done and not done",!this.state)}${opt("todo","Not done yet",this.state==="todo")}${opt("done","Done",this.state==="done")}</select>
        <button type="button" class="btn q" data-x="csv">Download for Excel</button><button type="button" class="btn q" data-x="reset">Clear filters</button></div></div>
      <div id="tSum" data-b="summary" data-n="Summary"></div><div id="tBody" data-b="table" data-n="Table"></div></div>`;
    this.draw();el.scrollTop=top;},
  draw(){if(!$("tBody"))return;const base=this.base(),rows=this.rows(),src=this.sources();
    const per={};base.filter(x=>this.pass(x,"sub")).forEach(x=>per[x.t.P.id]=(per[x.t.P.id]||0)+1);
    const chips=Object.entries(per).sort((a,b)=>b[1]/PX[b[0]].t.length-a[1]/PX[a[0]].t.length);
    $("tSum").innerHTML=`<p class="lead">${!src.length?"No topic matches those words. Try fewer words.":`<b>${pl(rows.length,"topic")}</b> in ${pl(new Set(rows.map(x=>x.t.P.id)).size,"subject")} relate to <b>${esc(this.label())}</b>${this.src.type==="search"?` (${pl(src.length,"topic")} matched your words)`:""}. Match % is Nodal’s estimate of closeness, not an ICMAI figure.`}</p>
      <div class="subs" role="group" aria-label="Share of each subject that relates">${chips.map(([q,n])=>`<button type="button" data-sq="${q}" aria-pressed="${!!(this.f.sub&&this.f.sub.has(q))}" style="--h:${PX[q].h}">${SHORT[q]} <small>${Math.round(100*n/PX[q].t.length)}% of it</small></button>`).join("")}</div>`;
    const th=(k,name,filter)=>`<th scope="col" aria-sort="${this.sort[0]===k?(this.sort[1]>0?"ascending":"descending"):"none"}"><button type="button" class="so" data-so="${k}">${name}${this.sort[0]===k?(this.sort[1]>0?" ↑":" ↓"):""}</button>${filter?`<button type="button" class="fb${this.f[filter]?" on":""}" data-pop="${filter}" aria-label="Filter ${name}" aria-expanded="${this.pop===filter}">▾</button>`:""}</th>`;
    const list=rows.slice(0,this.shown);
    $("tBody").innerHTML=`<table class="xt"><thead><tr>${th("sub","Subject","sub")}${th("t","Topic","ch")}${th("m","Match")}${th("r","Relates to","rel")}</tr></thead><tbody>${list.map(x=>`<tr style="--h:${x.t.P.h}">
        <td class="c1"><span class="pc">${esc(SHORT[x.t.P.id])}</span><small>Paper ${x.t.P.id}, ${x.t.P.L==="I"?"Inter":"Final"}</small></td>
        <td class="c2"><button type="button" class="lk${isDone(x.t)?" known":""}" data-t="${x.t.id}">${esc(x.t.n)}${isDone(x.t)?" ✓":""}</button><small>${esc(x.t.C.n)}</small></td>
        <td class="c3"><b class="num">${x.m}%</b><i style="width:${x.m}%"></i></td>
        <td class="c4"><button type="button" class="lk" data-t="${x.s.id}">${esc(x.s.n)}</button>${x.more?` <small class="nw">and ${x.more} more</small>`:""}<small>${esc(this.how(x))}${this.terms(x)?". Both use: "+esc(this.terms(x)):""}</small></td></tr>`).join("")}</tbody></table>
      ${rows.length>list.length?`<button type="button" class="btn q" data-x="more">Show more (${rows.length-list.length} left)</button>`:""}${!rows.length&&src.length?`<p class="mu" style="margin-top:18px">Nothing passes these filters. ${this.lvl!=="A"?`Try “Both” levels, or clear the filters.`:`Clear the filters.`}</p>`:""}
      <div class="flt" id="tPop" hidden></div>`;
    if(this.pop)this.popup();},
  popup(){const k=this.pop,box=$("tPop"),btn=$("tBody").querySelector(`[data-pop="${k}"]`);if(!box||!btn)return;
    const n={};this.base().filter(x=>this.pass(x,k)).forEach(x=>{const v=this.val(k,x);n[v]=(n[v]||0)+1;});
    const name=v=>k==="sub"?"Paper "+v+". "+PX[v].n:k==="ch"?CH[v].n+" · "+SHORT[CH[v].P.id]:T[v].n;
    const vals=Object.keys(n).sort((a,b)=>n[b]-n[a]),on=this.f[k];
    box.innerHTML=`<input type="search" id="pFind" placeholder="Search this list" aria-label="Search this list"><div class="pa"><button type="button" class="lk" data-pa="all">Select all</button><button type="button" class="lk" data-pa="none">Clear all</button><button type="button" class="lk" data-pa="close">Done</button></div>
      <div class="pv">${vals.map(v=>`<label data-n="${esc(name(v).toLowerCase())}"><input type="checkbox" value="${v}"${!on||on.has(v)?" checked":""}><span>${esc(name(v))}</span><small>${n[v]}</small></label>`).join("")}</div>`;
    box.hidden=false;const r=btn.getBoundingClientRect(),w=$("tBody").getBoundingClientRect(),wide=Math.min(340,w.width);
    box.style.width=wide+"px";box.style.left=Math.max(0,Math.min(r.left-w.left-20,w.width-wide))+"px";box.style.top=(r.bottom-w.top+6+$("tBody").scrollTop)+"px";
    this.vals=vals;},
  csv(){const q=v=>'"'+String(v).replace(/"/g,'""')+'"';
    const out=[["Paper","Subject","Level","Chapter","Topic","Match %","Relates to","Its subject","How","Done"].map(q).join(",")].concat(this.rows().map(x=>[x.t.P.id,x.t.P.n,x.t.P.L==="I"?"Inter":"Final",x.t.C.n,x.t.n,x.m,x.s.n,x.s.P.n,this.how(x),isDone(x.t)?"Yes":""].map(q).join(",")));
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+out.join("\r\n")],{type:"text/csv"}));a.download="Nodal related topics.csv";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);},
  bind(){this.load();const el=$("wTab");let wait=null;
    el.addEventListener("click",e=>{const q=s=>e.target.closest(s);let b;
      if(b=q("[data-pa]")){const a=b.dataset.pa;if(a==="close")this.pop=null;else this.f[this.pop]=a==="all"?null:new Set();this.draw();return;}
      if(q("#tPop"))return;
      if(b=q("[data-pop]")){this.pop=this.pop===b.dataset.pop?null:b.dataset.pop;this.draw();return;}
      if(this.pop){this.pop=null;$("tPop").hidden=true;}
      if(b=q("[data-lvl]")){this.lvl=b.dataset.lvl;this.f={sub:null,ch:null,rel:null};this.shown=150;this.keep();this.paint();return;}
      if(b=q("[data-so]")){const k=b.dataset.so;this.sort=[k,this.sort[0]===k?-this.sort[1]:k==="m"?-1:1];this.draw();return;}
      if(b=q("[data-sq]")){const id=b.dataset.sq,f=this.f.sub;this.f.sub=f&&f.size===1&&f.has(id)?null:new Set([id]);this.draw();return;}
      if(b=q("[data-t]")){UI.panel({type:"topic",id:b.dataset.t});return;}
      if(b=q("[data-x]")){const a=b.dataset.x;if(a==="more"){this.shown+=300;this.draw();}
        if(a==="csv"){if(window.claude){UI.toast("The download works in the installed app.");return;}this.csv();}
        if(a==="reset"){this.f={sub:null,ch:null,rel:null};this.min=20;this.kind="";this.state="";this.sort=["m",-1];this.keep();this.paint();}}});
    el.addEventListener("change",e=>{const t=e.target;
      if(t.closest("#tPop")){if(t.type!=="checkbox")return;const k=this.pop,set=this.f[k]||new Set(this.vals);t.checked?set.add(t.value):set.delete(t.value);this.f[k]=this.vals.every(v=>set.has(v))?null:set;
        const keep=$("pFind").value,y=$("tPop").querySelector(".pv").scrollTop;this.draw();$("pFind").value=keep;this.narrow(keep);$("tPop").querySelector(".pv").scrollTop=y;return;}
      if(t.id==="tSub"&&t.value){this.set({type:"paper",id:t.value});this.text="";this.paint();}
      if(t.id==="tCh"){const p=this.paper();this.set(t.value?{type:"chapter",id:t.value}:{type:"paper",id:p},this.lvl);this.text="";this.paint();}
      if(t.id==="tTop"){const c=this.src.type==="topic"?T[this.src.id].C.id:this.src.id;this.set(t.value?{type:"topic",id:t.value}:{type:"chapter",id:c},this.lvl);this.paint();}
      if(t.id==="tMin"){this.min=+t.value;this.keep();this.draw();}
      if(t.id==="tKind"){this.kind=t.value;this.draw();}
      if(t.id==="tState"){this.state=t.value;this.draw();}});
    el.addEventListener("input",e=>{const t=e.target;if(t.id==="pFind"){this.narrow(t.value);return;}
      if(t.id!=="tFind")return;clearTimeout(wait);wait=setTimeout(()=>{this.text=t.value;const v=t.value.trim();
        if(v.length>=2){if(this.src.type!=="search")this.back=this.src;this.set({type:"search",id:v});}
        else if(!v&&this.src.type==="search")this.set(this.back||{type:"paper",id:"11"},this.back?PX[this.back.type==="paper"?this.back.id:(this.back.type==="chapter"?CH[this.back.id]:T[this.back.id]).P.id].L:"I");
        else return;
        const at=t.selectionStart;this.paint();const n=$("tFind");n.focus();try{n.setSelectionRange(at,at);}catch(x){}},320);});},
  narrow(v){const s=v.toLowerCase().trim();$("tPop").querySelectorAll(".pv label").forEach(l=>l.hidden=!!s&&!l.dataset.n.includes(s));}
};
