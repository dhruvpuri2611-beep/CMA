/* Nodal: your own layout. Anything can be dragged, pinned to an edge, stretched, and it stays that way. */
"use strict";
const Arrange={
  mode:false,drag:null,live:{},quiet:false,touched:false,sc:{},G:18,
  cls(){return narrow()?"n":"w";},
  /* ---------- what is saved: one small document, synced like the ticks ---------- */
  doc(){return DB.docs.layout||{};},
  get(k){return (this.doc()[this.cls()]||{})[k]||null;},
  set(obj){DB.patch("layout",{[this.cls()]:obj},true);},
  view(){return this.doc().view||{};},
  keepView(o){if(!this.touched)return;const v=this.view();if(Object.keys(o).every(k=>JSON.stringify(v[k])===JSON.stringify(o[k])))return;DB.patch("layout",{view:o},true);},
  /* ---------- which screen is showing ---------- */
  screen(){if(UI.tab==="map")return "map";if(UI.tab==="path")return "path";if(UI.tab==="plan")return UI.planTab;return Links.mode==="tab"?"tab":Links.mode==="sub"?"wheel":"sky";},
  page(){return UI.tab==="path"?$("v-path"):UI.tab==="plan"?$("v-plan"):UI.tab==="world"?(Links.mode==="tab"?$("wTab"):Links.mode==="sub"?$("wHub"):null):null;},
  board(){const p=this.page();return p&&p.querySelector("[data-board]");},
  blocks(){const b=this.board();return b?[...b.querySelectorAll("[data-b]")]:[];},
  key(el){return `b:${el.closest("[data-board]").dataset.board}:${el.dataset.b}`;},
  vw(){return innerWidth;},top(){return $("top").offsetHeight;},bot(){return narrow()?($("tabs").offsetHeight||58):0;},
  wh(){return innerHeight-this.top()-this.bot();},

  /* ---------- pinned pieces take room from the screen ---------- */
  panelState(){return this.get("panel")||(narrow()?{m:"b",s:.56}:{m:"r",s:400/innerWidth});},
  docks(){const area={x:0,y:this.top(),w:innerWidth,h:this.wh()},W=innerWidth,H=this.wh(),out=[];
    const take=(m,s,el,low)=>{let r;if(m==="r"||m==="l"){const min=Math.min(240,W),max=Math.max(min,area.w-(narrow()?0:220)),w=Math.round(Math.max(min,Math.min(max,s*W)));r={x:m==="r"?area.x+area.w-w:area.x,y:area.y,w,h:area.h};area.w-=w;if(m==="l")area.x+=w;}
      else{const h=low?52:Math.round(Math.max(Math.min(140,area.h),Math.min(area.h,s*H)));r={x:area.x,y:m==="b"?area.y+area.h-h:area.y,w:area.w,h};area.h-=h;if(m==="t")area.y+=h;}out.push({el,r,m});};
    const now=(k,s)=>this.live[k]==null?s:{...s,s:this.live[k]};
    this.blocks().map(el=>{const k=this.key(el),s=this.get(k);return [el,s&&now(k,s)];}).filter(([,s])=>s&&s.m&&"lrtb".includes(s.m)).sort((a,b)=>"lrtb".indexOf(a[1].m)-"lrtb".indexOf(b[1].m)).forEach(([el,s])=>take(s.m,s.s,el));
    const p=$("panel");if(!p.hidden){const s=now("panel",this.panelState());if(s.m!=="f")take(s.m,p.classList.contains("full")?1:s.s,p,p.classList.contains("low"));else out.push({el:p,r:this.floatRect(s),m:"f"});}
    return {list:out,ins:{l:area.x,r:Math.max(0,W-area.x-area.w),t:Math.max(0,area.y-this.top()),b:Math.max(0,this.top()+H-area.y-area.h)}};},
  insets(){return this.docks().ins;},
  floatRect(s){const W=innerWidth,H=this.wh(),w=Math.max(Math.min(260,W),Math.min(W,(s.w||.3)*W)),h=Math.max(160,Math.min(H,(s.h||.6)*H));return {x:Math.max(0,Math.min(W-w,(s.x||0)*W)),y:this.top()+Math.max(0,Math.min(H-h,(s.y||0)*H)),w:Math.round(w),h:Math.round(h)};},
  put(el,r){Object.assign(el.style,{position:"fixed",left:r.x+"px",top:r.y+"px",width:r.w+"px",height:r.h+"px",right:"auto",bottom:"auto"});},
  clear(el){["position","left","top","width","height","right","bottom","transform","maxWidth"].forEach(k=>el.style[k]="");},

  /* ---------- floating bars ---------- */
  bars(){const o=[],m=$("mapbar");if(UI.tab==="map"){const d=[...m.children].filter(x=>!x.classList.contains("gap"));[["go",d[0]],["show",d[1]],["acts",d[2]]].forEach(([k,el])=>el&&o.push([k,el]));o.push(["zoom",$("zoom")]);if(!$("pick").hidden)o.push(["pick",$("pick")]);}
    if(UI.tab==="world")o.push(["wmode",$("wMode")]);if(!$("timer").hidden)o.push(["timer",$("timer")]);return o;},
  placeBar(k,el){const s=this.get("t:"+k);el.dataset.bar=k;el.classList.toggle("vert",!!(s&&s.v));el.classList.toggle("moved",!!s);if(!s){this.clear(el);return;}
    Object.assign(el.style,{position:"fixed",right:"auto",bottom:"auto",transform:"none",width:"max-content",height:"auto",maxWidth:"calc(100vw - 8px)"});const w=el.offsetWidth,h=el.offsetHeight,fx=Math.max(0,innerWidth-w),fy=Math.max(0,this.wh()-h);
    el.style.left=Math.round(Math.max(0,Math.min(1,s.x))*fx)+"px";el.style.top=Math.round(this.top()+Math.max(0,Math.min(1,s.y))*fy)+"px";},

  /* ---------- the board: blocks you can place anywhere without them ever covering each other ---------- */
  custom(){return this.blocks().some(el=>this.get(this.key(el)));},
  /* state for every block, filling in ones that were not on screen when the layout was saved */
  states(){const all=this.blocks(),out=[],last={};all.forEach((el,i)=>{let s=this.get(this.key(el));const col=el.dataset.col||"main";
      if(!s){const p=last[col],full=narrow()||["tab","mistakes"].includes(el.closest("[data-board]").dataset.board)&&col==="main";s=p?{m:"board",x:p.x,w:p.w,h:null,r:p.r+.5,g:0}:{m:"board",x:col==="side"&&!narrow()?.68:0,w:narrow()||full?1:col==="side"?.32:.66,h:null,r:col==="side"?0:-1+i*.01,g:0};}
      if(narrow()&&s.m==="board")s={...s,x:0,w:1};if(s.m==="board")last[col]=s;out.push({el,...s});});return out;},
  /* top of each block: below whatever it shares columns with, plus the space you left */
  flow(items){const G=this.G,done=[];items.slice().sort((a,b)=>a.r-b.r||a.x-b.x).forEach(it=>{let top=0,moved=true;const hit=p=>p.x<it.x+it.w-.001&&it.x<p.x+p.w-.001;
      done.forEach(p=>{if(hit(p))top=Math.max(top,p.top+p.H+G);});it.top=top+(it.g||0);done.push(it);});return Math.max(0,...done.map(p=>p.top+p.H));},
  size(items,W){items.forEach(it=>{const el=it.el;Object.assign(el.style,{position:"absolute",right:"auto",bottom:"auto",left:Math.round(it.x*W)+"px",width:Math.round(it.w*W-(it.x+it.w<.999?this.G:0))+"px",height:it.h?it.h+"px":"auto"});});items.forEach(it=>it.H=it.el.offsetHeight);},
  layBoard(){const b=this.board();if(!b)return;const custom=this.custom();b.classList.toggle("free",custom);this.page().classList.toggle("wideok",custom);
    if(!custom){this.blocks().forEach(el=>{this.clear(el);el.classList.remove("pin","own-h");});b.style.height="";return;}
    const st=this.states(),dk=st.filter(s=>s.m!=="board");const items=st.filter(s=>s.m==="board"&&s.el.offsetParent!==undefined);
    dk.forEach(s=>s.el.classList.add("pin"));items.forEach(s=>{s.el.classList.remove("pin");s.el.classList.toggle("own-h",!!s.h);});
    const W=b.clientWidth;if(!W)return;this.size(items,W);const H=this.flow(items);items.forEach(it=>it.el.style.top=it.top+"px");b.style.height=H+40+"px";},
  /* turn the normal page into a board, keeping every block exactly where it is now */
  free(){const b=this.board();if(!b||this.custom())return;const was=this.blocks().map(el=>[el,el.getBoundingClientRect()]).filter(([,r])=>r.width);b.classList.add("free");this.page().classList.add("wideok");
    const br=b.getBoundingClientRect(),W=b.clientWidth,snap=v=>Math.round(v*48)/48;
    const items=was.map(([el,r])=>{let x=narrow()?0:Math.max(0,snap((r.left-br.left)/W)),w=narrow()?1:Math.max(.25,snap((r.width+(r.right<br.right-30?this.G:0))/W));if(x+w>1)w=1-x;return {el,m:"board",x,w,h:null,r:r.top-br.top+x*.01,g:0,y:r.top-br.top,H:r.height};});
    this.save(items,true);},
  /* remember each block as: which columns, what order, and the space above it */
  save(items,gaps){const G=this.G,o={},done=[];items.slice().sort((a,b)=>(gaps?a.y-b.y:a.top-b.top)||a.x-b.x).forEach(it=>{const top=gaps?it.y:it.top;let below=0;done.forEach(p=>{if(p.x<it.x+it.w-.001&&it.x<p.x+p.w-.001)below=Math.max(below,p.t+p.H+G);});
      const g=Math.max(0,Math.round(top-below));done.push({x:it.x,w:it.w,H:it.H,t:below+g});o[this.key(it.el)]={m:"board",x:+it.x.toFixed(4),w:+it.w.toFixed(4),h:it.h||null,r:Math.round((below+g)*100)/100,g:g<12?0:g};});this.set(o);},
  items(){const b=this.board(),W=b.clientWidth,st=this.states().filter(s=>s.m==="board");this.size(st,W);this.flow(st);return st;},
  /* the block you moved gets its place; neighbours on the same row narrow to make room, the rest move down */
  insert(items,me,T,resize){const mid=p=>p.top+Math.min(p.H,240)/2,hit=p=>p.x<me.x+me.w-.001&&me.x<p.x+p.w-.001;
    /* dropped onto something: line up with it, and let it narrow or change sides to make room */
    const near=resize?160:320,row=items.filter(p=>p!==me&&hit(p)&&Math.abs(p.top-T)<Math.min(p.H,near)/2);
    if(!resize){const to=row.length?row:items.filter(p=>p!==me&&Math.abs(p.top-T)<40);if(to.length)T=to.reduce((a,p)=>Math.abs(p.top-T)<Math.abs(a.top-T)?p:a).top;}
    row.forEach(p=>{const left=me.x,right=1-me.x-me.w;if(me.x>=p.x+.24)p.w=me.x-p.x;else if(p.x+p.w-(me.x+me.w)>=.24){p.w=p.x+p.w-(me.x+me.w);p.x=me.x+me.w;}
      else if(Math.max(left,right)>=.24){p.w=Math.min(p.w,Math.max(left,right));p.x=right>=left?me.x+me.w:me.x-p.w;}});
    const above=items.filter(p=>p!==me&&!row.includes(p)&&mid(p)<T),rank=above.length?Math.max(...above.map(p=>p.top)):-1;me.r=rank+.5;
    items.forEach(p=>{if(p===me)return;p.r=above.includes(p)?p.top:Math.max(p.top,rank+1);if(!above.includes(p)&&hit(p))p.g=0;});
    let below=0;above.forEach(p=>{if(hit(p))below=Math.max(below,p.top+p.H+this.G);});me.g=Math.max(0,T-below);
    this.size(items,this.board().clientWidth);this.flow(items);this.save(items);},

  /* ---------- apply everything, after any redraw ---------- */
  apply(){if(!UI.tab||this.drag)return;this.quiet=true;
    const d=this.docks(),ins=d.ins,root=document.documentElement;["l","r","t","b"].forEach(k=>root.style.setProperty("--p"+k,ins[k]+"px"));
    const pinned=new Set(d.list.map(x=>x.el));document.querySelectorAll("[data-b].pin").forEach(el=>{if(!pinned.has(el)){el.classList.remove("pin");this.clear(el);}});
    d.list.forEach(({el,r,m})=>{this.put(el,r);el.dataset.dock=m;if(el.dataset.b)el.classList.add("pin");});
    root.style.setProperty("--pbb",(ins.b?ins.b+this.bot():0)+"px");document.body.classList.toggle("pinb",!!ins.b);
    const pg=this.page();if(pg)pg.classList.toggle("tight",pg.clientWidth<760);
    this.layBoard();
    this.blocks().forEach(el=>{el.classList.toggle("tight",el.clientWidth<600&&el.clientWidth>0);this.grips(el,el.classList.contains("pin")?el.dataset.dock:"board");const k=this.key(el);if(this.sc[k]&&(el.classList.contains("pin")||el.classList.contains("own-h")))el.scrollTop=this.sc[k];this.stick(el);});
    this.panelGrips();this.bars().forEach(([k,el])=>{this.placeBar(k,el);if(!el.querySelector(":scope>.bg"))el.insertAdjacentHTML("afterbegin",`<button type="button" class="bg" aria-label="Move this bar">⠿</button>`);});
    this.watch();this.obs.takeRecords();this.quiet=false;},
  grips(el,m){if(!el.querySelector(":scope>.ag"))el.insertAdjacentHTML("beforeend",`<button type="button" class="ag" aria-label="Move or resize: ${esc(el.dataset.n||el.dataset.b)}"><span aria-hidden="true">⠿</span><b>${esc(el.dataset.n||el.dataset.b)}</b></button>`);
    const want=m==="board"?["e","w","s","se"]:m==="r"?["w"]:m==="l"?["e"]:m==="b"?["n"]:["s"],have=[...el.querySelectorAll(":scope>.rz")].map(x=>x.dataset.z);
    if(have.join()!==want.join()){el.querySelectorAll(":scope>.rz").forEach(x=>x.remove());el.insertAdjacentHTML("beforeend",want.map(z=>`<i class="rz rz-${z}" data-z="${z}" aria-hidden="true"></i>`).join(""));}},
  panelGrips(){const p=$("panel");if(p.hidden)return;const s=this.panelState(),want=s.m==="f"?["e","w","s","n","se"]:s.m==="r"?["w"]:s.m==="l"?["e"]:s.m==="b"?["n"]:["s"];
    const have=[...p.querySelectorAll(":scope>.rz")].map(x=>x.dataset.z);if(have.join()!==want.join()){p.querySelectorAll(":scope>.rz").forEach(x=>x.remove());p.insertAdjacentHTML("beforeend",want.map(z=>`<i class="rz rz-${z}" data-z="${z}" aria-hidden="true"></i>`).join(""));}p.dataset.dock=s.m;},
  watch(){if(!this.ro)return;this.ro.disconnect();if(this.custom())this.blocks().forEach(el=>{if(!el.classList.contains("pin")){this.ro.observe(el);this.seen.set(el,el.offsetHeight);}});},
  stick(el){const y=el.scrollTop;el.querySelectorAll(":scope>.ag,:scope>.rz").forEach(x=>x.style.transform=y?`translateY(${y}px)`:"");},
  soon(){cancelAnimationFrame(this.raf);this.raf=requestAnimationFrame(()=>this.apply());},

  /* ---------- the menu behind each handle ---------- */
  menu(btn,kind,el){this.shutMenu();const it=(a,t)=>`<button type="button" data-am="${a}">${t}</button>`;let h="";
    if(kind==="panel"){h=(narrow()?"":it("r","Pin to the right")+it("l","Pin to the left"))+it("b","Pin to the bottom")+it("t","Pin to the top")+it("f","Float")+it("half","Half the screen")+it("full","Whole screen")+it("reset","Back to normal");}
    else if(kind==="bar"){h=it("v","Stack upright or flat")+it("reset","Back to normal");}
    else{const docked=el.classList.contains("pin");h=it("b","Pin to the bottom")+it("t","Pin to the top")+(narrow()?"":it("r","Pin to the right")+it("l","Pin to the left"))
        +(docked?it("half","Half the screen")+it("full","Whole screen")+it("un","Put back on the page"):it("up","Move up")+it("down","Move down")+(narrow()?"":it("lh","Left half")+it("rh","Right half")+it("fw","Full width"))+it("tall","Half screen tall")+it("fit","Height fits content"))+it("reset","Reset this screen");}
    const m=document.createElement("div");m.id="amenu";m.setAttribute("role","menu");m.innerHTML=h;document.body.appendChild(m);const r=btn.getBoundingClientRect();
    m.style.left=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,r.left))+"px";m.style.top=Math.max(8,Math.min(innerHeight-m.offsetHeight-8,r.bottom+4))+"px";
    m.onclick=e=>{const b=e.target.closest("[data-am]");if(b){this.act(b.dataset.am,kind,el);this.shutMenu();}};m.querySelector("button").focus({preventScroll:true});},
  shutMenu(){const m=$("amenu");if(m)m.remove();},
  act(a,kind,el){const before=this.centre();
    if(kind==="panel"){const s=this.panelState();if(a==="reset")this.set({panel:null});else if(a==="half")this.set({panel:{...s,m:s.m==="f"?"b":s.m,s:.5}});else if(a==="full")this.set({panel:{...s,m:s.m==="f"?"b":s.m,s:1}});
        else if(a==="f")this.set({panel:{m:"f",s:s.s,x:.55,y:.1,w:narrow()?.9:.36,h:.6}});else this.set({panel:{...s,m:a,s:a==="r"||a==="l"?(s.m==="r"||s.m==="l"?s.s:400/innerWidth):(s.m==="b"||s.m==="t"?s.s:.5)}});$("panel").classList.remove("low","full");this.clear($("panel"));}
    else if(kind==="bar"){const k=el.dataset.bar,s=this.get("t:"+k);if(a==="reset")this.set({["t:"+k]:null});else{const r=el.getBoundingClientRect(),o=s||{x:r.left/Math.max(1,innerWidth-r.width),y:(r.top-this.top())/Math.max(1,this.wh()-r.height),v:0};this.set({["t:"+k]:{x:o.x,y:o.y,v:o.v?0:1}});}}
    else{const k=this.key(el),s=this.get(k);if(a==="reset"){this.resetScreen();return;}
      if("lrtb".includes(a)){this.free();this.set({[k]:{...(this.get(k)||{}),m:a,s:a==="r"||a==="l"?.4:.5}});}
      else if(a==="half"||a==="full")this.set({[k]:{...s,s:a==="half"?.5:1}});
      else if(a==="un")this.set({[k]:{...s,m:"board",x:0,w:1,h:null,r:s.r||0,g:0}});
      else{this.free();const items=this.items(),me=items.find(i=>i.el===el);if(!me)return;
        if(a==="up"||a==="down"){const col=items.filter(p=>p.x<me.x+me.w-.001&&me.x<p.x+p.w-.001).sort((x,y)=>x.top-y.top),i=col.indexOf(me),o=col[i+(a==="up"?-1:1)];if(!o)return;const r=me.r;me.r=o.r;o.r=r;me.g=o.g=0;this.flow(items);this.save(items);}
        else if(a==="tall"){me.h=Math.round(this.wh()*.5);this.size(items,this.board().clientWidth);this.flow(items);this.save(items);}
        else if(a==="fit"){me.h=null;this.size(items,this.board().clientWidth);this.flow(items);this.save(items);}
        else{me.x=a==="rh"?.5:0;me.w=a==="fw"?1:.5;this.size(items,this.board().clientWidth);this.insert(items,me,me.top);}}}
    this.apply();this.recentre(before);},
  /* keep the middle of the map in the middle of what is still visible */
  centre(){const i=UI.inset();return {x:(i.l+innerWidth-i.r)/2,y:(i.t+innerHeight-i.b)/2,h:innerHeight-i.t-i.b,w:innerWidth-i.l-i.r};},
  recentre(a){const b=this.centre();if(!a||Math.min(a.h,b.h,a.w,b.w)<200)return;const s=UI.tab==="map"?Map1.stage:UI.tab==="world"&&Links.mode==="sky"?World.stage:null;if(!s||(!(b.x-a.x)&&!(b.y-a.y)))return;s.x-=(b.x-a.x)/s.z;s.y-=(b.y-a.y)/s.z;s.draw();},

  resetScreen(){const o={};this.blocks().forEach(el=>{o[this.key(el)]=null;el.classList.remove("pin");this.clear(el);});this.bars().forEach(([k,el])=>{o["t:"+k]=null;this.clear(el);});o.panel=null;this.clear($("panel"));this.set(o);
    const s=this.screen();if(s==="map"){const m={};Object.keys(this.get("map")||{}).forEach(k=>m[k]=null);this.set({map:m});Map1.layout(null,true);Map1.home();}
    if(s==="sky"){const m={};Object.keys(this.doc().sky||{}).forEach(k=>m[k]=null);DB.patch("layout",{sky:m},true);World.place();World.home();}
    this.apply();UI.toast("This screen is back to normal.");},
  resetAll(){const d=this.doc(),nul=o=>Object.fromEntries(Object.keys(o||{}).map(k=>[k,null]));["w","n"].forEach(c=>{if(d[c])DB.patch("layout",{[c]:{...nul(d[c]),map:nul(d[c].map)}},true);});if(d.sky)DB.patch("layout",{sky:nul(d.sky)},true);
    document.querySelectorAll("[data-b],[data-bar],#panel").forEach(el=>{el.classList.remove("pin","moved","vert");this.clear(el);});World.place();Map1.layout(null,true);this.apply();UI.toast("Every screen is back to normal.");},

  /* ---------- arrange mode ---------- */
  toggle(on){this.mode=on==null?!this.mode:on;document.body.classList.toggle("arranging",this.mode);$("arr").setAttribute("aria-pressed",this.mode);this.shutMenu();
    let bar=$("abar");if(!this.mode){if(bar)bar.remove();this.apply();return;}
    if(!bar){bar=document.createElement("div");bar.id="abar";document.body.appendChild(bar);}
    bar.innerHTML=`<p>${narrow()?"Drag a piece by its handle. Drop it at the top or bottom edge to pin it. Press and hold a subject on the map to move it.":"Drag a piece by its handle and stretch its edges. Drop it on a screen edge to pin it there. Drag subjects on the map too."}</p><div><button type="button" data-ab="screen">Reset this screen</button><button type="button" data-ab="all">Reset all</button><button type="button" class="ok" data-ab="done">Done</button></div>`;
    bar.onclick=e=>{const b=e.target.closest("[data-ab]");if(!b)return;const a=b.dataset.ab;if(a==="done")this.toggle(false);if(a==="screen")this.resetScreen();if(a==="all")this.resetAll();};this.apply();},

  /* ---------- dragging ---------- */
  zone(x,y){const t=this.top(),b=innerHeight-this.bot();if(y>b-44)return "b";if(y<t+20)return "t";if(!narrow()){if(x<28)return "l";if(x>innerWidth-28)return "r";}return null;},
  ghost(r){let g=$("aghost");if(!r){if(g)g.remove();return;}if(!g){g=document.createElement("div");g.id="aghost";document.body.appendChild(g);}this.put(g,r);},
  zoneRect(z,isPanel){const t=this.top(),H=this.wh(),W=innerWidth,w=Math.round(W*(isPanel?Math.max(.25,400/W):.4));return z==="b"?{x:0,y:t+H/2,w:W,h:H/2}:z==="t"?{x:0,y:t,w:W,h:H/2}:{x:z==="l"?0:W-w,y:t,w,h:H};},
  down(e){if(e.button>0&&e.button!==2)return;const t=e.target;if(t.closest("#amenu")||t.closest("#abar"))return;this.shutMenu();this.touched=true;
    const right=e.button===2;let d=null;
    const rz=t.closest(".rz");
    if(rz){const el=rz.parentElement;d={k:"size",z:rz.dataset.z,el,panel:el.id==="panel",now:true};}
    else if(t.closest("#panel")&&!t.closest("#tNote,input,textarea,select")&&!(narrow()&&t.closest("#grab")&&this.panelState().m!=="f")&&(right||t.closest(".ph")&&!t.closest("button")||t.closest("#pMove"))){d={k:"panel",el:$("panel"),btn:t.closest("#pMove")};}
    else if(t.closest(".ag")){d={k:"block",el:t.closest("[data-b]"),btn:t.closest(".ag")};}
    else if(t.closest("[data-bar]")&&(right||this.mode||t.closest(".bg"))){d={k:"bar",el:t.closest("[data-bar]"),btn:t.closest(".bg")};}
    else if(right&&t.closest("[data-b]")&&!t.closest("input,textarea,select,a")){d={k:"block",el:t.closest("[data-b]")};}
    if(!d)return;const r=d.el.getBoundingClientRect();Object.assign(d,{x0:e.clientX,y0:e.clientY,r,id:e.pointerId,moved:false,right});this.pend=d;if(rz||t.closest(".ag,.bg,.ph"))e.preventDefault();},
  move(e){const d=this.pend;if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x0,dy=e.clientY-d.y0;
    if(!d.moved){if(Math.hypot(dx,dy)<(d.k==="size"?2:6))return;d.moved=true;this.begin(d);if(!this.drag)return;}
    e.preventDefault();d.last=e;this["drag_"+d.k](d,e,dx,dy);},
  begin(d){this.before=this.centre();document.body.classList.add("dragging");
    if(d.k==="block"&&!d.el.classList.contains("pin")){this.free();this.apply();d.r=d.el.getBoundingClientRect();}
    if(d.k==="size"&&!d.panel&&!d.el.classList.contains("pin")){this.free();this.apply();d.r=d.el.getBoundingClientRect();}
    if(d.k==="block"||d.k==="size"&&!d.panel){d.pinned=d.el.classList.contains("pin");if(!d.pinned){const items=this.items();d.items=items;d.me=items.find(i=>i.el===d.el);if(!d.me){this.drag=null;return;}}}
    if(d.k==="block"&&d.pinned){const w=Math.min(d.r.width,innerWidth*.5),h=Math.min(d.r.height,300);d.r={left:d.x0-w/2,top:d.y0-20,width:w,height:h};}
    d.el.classList.add("held");this.drag=d;},
  drag_panel(d,e,dx,dy){if(!d.f){const w=Math.min(d.r.width,narrow()?innerWidth*.94:460),h=Math.min(d.r.height,this.wh()*.6);d.f={w,h,ox:Math.min(d.x0-d.r.left,w-40),oy:Math.min(d.y0-d.r.top,30)};d.el.classList.remove("low","full");}
    const f=d.f,x=e.clientX-f.ox,y=e.clientY-f.oy;d.z=this.zone(e.clientX,e.clientY);this.ghost(d.z?this.zoneRect(d.z,true):null);this.put(d.el,{x,y,w:f.w,h:f.h});d.pos={x,y,w:f.w,h:f.h};},
  drag_bar(d,e,dx,dy){const el=d.el,w=d.r.width,h=d.r.height,x=Math.max(0,Math.min(innerWidth-w,d.r.left+dx)),y=Math.max(this.top(),Math.min(this.top()+this.wh()-h,d.r.top+dy));Object.assign(el.style,{position:"fixed",left:x+"px",top:y+"px",right:"auto",bottom:"auto",transform:"none",width:"max-content",height:"auto"});d.pos={x,y};d.px=e.clientX;},
  drag_block(d,e,dx,dy){d.z=this.zone(e.clientX,e.clientY);const el=d.el;
    if(d.pinned){const x=e.clientX-d.r.width/2,y=e.clientY-20;this.put(el,{x,y,w:d.r.width,h:d.r.height});}
    else{el.style.left=(parseFloat(d.sl==null?(d.sl=parseFloat(el.style.left)):d.sl)+dx)+"px";const b=this.board().getBoundingClientRect();el.style.top=(d.r.top+dy-b.top)+"px";}
    if(d.z){this.ghost(this.zoneRect(d.z));d.drop=null;return;}
    const b=this.board().getBoundingClientRect(),W=this.board().clientWidth,me=d.me,px=(e.clientX-b.left)/W;let w=me?me.w:.5,x;
    if(narrow()){x=0;w=1;}else if(w>.9){if(px<.3){x=0;w=.5;}else if(px>.7){x=.5;w=.5;}else x=0;}else{x=Math.round(((me?me.x:0)+dx/W)*24)/24;if(d.pinned)x=Math.round((px-w/2)*24)/24;x=Math.max(0,Math.min(1-w,x));if(x<.04)x=0;if(x+w>.96)x=1-w;}
    const top=Math.max(0,(d.pinned?e.clientY-b.top-20:d.r.top+dy-b.top));d.drop={x,w,top};const h=me?me.H:Math.min(d.r.height,300);this.ghost({x:b.left+x*W,y:b.top+top,w:w*W-this.G,h:Math.min(h,this.wh())});
    const p=this.page(),pr=p.getBoundingClientRect();if(e.clientY>pr.bottom-90)p.scrollTop+=14;else if(e.clientY<pr.top+this.top()+60)p.scrollTop-=14;},
  drag_size(d,e,dx,dy){const z=d.z,el=d.el,W=innerWidth,H=this.wh();
    if(d.panel||d.pinned){const m=d.panel?this.panelState().m:el.dataset.dock;
      if(m==="f"){let {left:x,top:y,width:w,height:h}=d.r;if(z.includes("e"))w+=dx;if(z.includes("s"))h+=dy;if(z==="w"){x+=dx;w-=dx;}if(z==="n"){y+=dy;h-=dy;}w=Math.max(260,w);h=Math.max(160,h);this.put(el,{x,y,w,h});d.pos={x,y,w,h};return;}
      const s=m==="r"?(d.r.width-dx)/W:m==="l"?(d.r.width+dx)/W:m==="b"?(d.r.height-dy)/H:(d.r.height+dy)/H;d.s=Math.max(.1,Math.min(1,s));
      if(d.panel)el.classList.remove("low","full");this.live[d.panel?"panel":this.key(el)]=d.s;
      const dk=this.docks();dk.list.forEach(x=>this.put(x.el,x.r));["l","r","t","b"].forEach(k=>document.documentElement.style.setProperty("--p"+k,dk.ins[k]+"px"));return;}
    const me=d.me,b=this.board(),bw=b.clientWidth,br=b.getBoundingClientRect(),o=d.o||(d.o={x:me.x,w:me.w,h:me.H});
    if(z.includes("e"))me.w=Math.max(.25,Math.min(1-me.x,Math.round((o.w+dx/bw)*24)/24));
    if(z==="w"){const x=Math.max(0,Math.min(o.x+o.w-.25,Math.round((o.x+dx/bw)*24)/24));me.x=x;me.w=o.x+o.w-x;}
    if(z.includes("s"))me.h=Math.max(120,Math.round((o.h+dy)/8)*8);
    this.size(d.items,bw);el.classList.toggle("own-h",!!me.h);el.style.top=me.top+"px";},
  up(e){const d=this.pend;if(!d||e.pointerId!==d.id)return;this.pend=null;
    if(!d.moved){if(d.btn&&e.type==="pointerup"){this.eat=true;setTimeout(()=>this.eat=false,60);this.menu(d.btn,d.k==="block"?"block":d.k,d.el);}return;}
    if(!this.drag)return;this.drag=null;this.ghost(null);document.body.classList.remove("dragging");d.el.classList.remove("held");this.eat=true;setTimeout(()=>this.eat=false,60);
    if(e.type!=="pointercancel")this["end_"+d.k](d);this.live={};this.apply();this.recentre(this.before);},
  end_panel(d){const s=this.panelState(),z=d.z,H=this.wh(),p=d.pos;if(!p)return;
    if(z)this.set({panel:{...s,m:z,s:z==="r"||z==="l"?(s.m==="r"||s.m==="l"?s.s:400/innerWidth):.5}});
    else{const x=Math.max(0,Math.min(innerWidth-p.w,p.x)),y=Math.max(this.top(),Math.min(this.top()+H-p.h,p.y));this.set({panel:{m:"f",s:s.s<.95?s.s:.56,x:x/innerWidth,y:(y-this.top())/H,w:p.w/innerWidth,h:p.h/H}});}},
  end_bar(d){const el=d.el,k=el.dataset.bar,was=this.get("t:"+k),p=d.pos;if(!p)return;const edge=d.px<30||d.px>innerWidth-30,v=edge?1:(was&&was.v&&d.r.left>40&&p.x>60&&p.x<innerWidth-d.r.width-60?0:(was?was.v:0));
    el.classList.toggle("vert",!!v);const w=el.offsetWidth,h=el.offsetHeight;this.set({["t:"+k]:{x:Math.max(0,Math.min(1,d.px>innerWidth-30?1:p.x/Math.max(1,innerWidth-d.r.width))),y:Math.max(0,Math.min(1,(p.y-this.top())/Math.max(1,this.wh()-h))),v}});},
  end_block(d){const k=this.key(d.el);
    if(d.z){const other=this.blocks().find(el=>el!==d.el&&el.classList.contains("pin")&&el.dataset.dock===d.z);if(other){const ok=this.key(other);this.set({[ok]:{...this.get(ok),m:"board",h:null,g:0}});other.classList.remove("pin");this.clear(other);}
      this.set({[k]:{...(this.get(k)||{x:0,w:1,r:0,g:0}),m:d.z,s:d.z==="r"||d.z==="l"?.4:.5}});return;}
    if(!d.drop)return;const {x,w,top}=d.drop;d.el.classList.remove("pin");
    if(d.pinned){this.clear(d.el);this.set({[k]:{m:"board",x,w,h:null,r:top,g:0}});const items=this.items(),me=items.find(i=>i.el===d.el);if(me){me.x=x;me.w=w;this.insert(items,me,top);}return;}
    d.me.x=x;d.me.w=w;this.insert(d.items,d.me,top);},
  end_size(d){this.live={};if(d.s){const k=d.panel?"panel":this.key(d.el);this.set({[k]:{...(d.panel?this.panelState():this.get(k)),s:d.s}});}if(d.panel){if(d.pos&&this.panelState().m==="f"){const p=d.pos,H=this.wh();this.set({panel:{m:"f",s:this.panelState().s,x:p.x/innerWidth,y:(p.y-this.top())/H,w:p.w/innerWidth,h:p.h/H}});}return;}
    if(d.pinned)return;this.flow(d.items);this.insert(d.items,d.me,d.me.top,true);},

  /* ---------- the view you left: map, table and tab ---------- */
  prefill(){const v=this.view(),put=(k,x)=>{if(x!=null)try{localStorage.setItem(k,typeof x==="string"?x:JSON.stringify(x));}catch(e){}};put("nodal-table",v.table);put("nodal-links",v.world);put("nodal-open",v.open);put("nodal-tab",v.tab);if(v.planTab)UI.planTab=v.planTab;},
  /* a new device shows the last view as soon as the account arrives, unless you are already using it */
  restore(){if(this.restored||this.touched||Sync.state!=="saved")return;this.restored=true;const v=this.view();if(!v.tab)return;this.prefill();Links.load();Tbl.load();if(v.open){Map1.open=new Set(v.open);Map1.make();Map1.layout(null,true);}UI.mapped=UI.worlded=0;UI.go(v.tab,v.planTab);},
  camSave(k,s){if(!this.touched)return;clearTimeout(this["cam_"+k]);this["cam_"+k]=setTimeout(()=>{if(s.on&&!s.an)this.set({cam:{[k]:[Math.round(s.x),Math.round(s.y),+s.z.toFixed(4)]}});},900);},
  camLoad(k,s,box){const c=(this.get("cam")||{})[k];if(!c)return false;const [x,y,z]=c,hw=s.w/2/z,hh=s.h/2/z;if(!(z>0)||x+hw<box.x0||x-hw>box.x1||y+hh<box.y0||y-hh>box.y1)return false;s.x=x;s.y=y;s.z=z;s.an=null;s.draw();return true;},

  init(){
    this.seen=new WeakMap();this.ro=new ResizeObserver(es=>{if(this.drag||this.quiet)return;if(es.some(e=>Math.abs((this.seen.get(e.target)||0)-e.target.offsetHeight)>1))this.soon();});
    this.obs=new MutationObserver(list=>{if(this.drag||this.quiet)return;if(list.every(m=>m.target.id==="where"||m.target.closest&&m.target.closest("#where,#aghost,#amenu")))return;this.apply();});
    const o={childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]};[$("main"),$("timer"),$("mapbar")].forEach(el=>this.obs.observe(el,o));this.obs.observe($("panel"),{...o,attributeFilter:["hidden","class"]});
    $("pClose").insertAdjacentHTML("beforebegin",`<button type="button" class="ib" id="pMove" aria-label="Move this panel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg></button>`);
    addEventListener("pointerdown",e=>this.down(e),true);addEventListener("pointermove",e=>this.move(e),{capture:true,passive:false});addEventListener("pointerup",e=>this.up(e),true);addEventListener("pointercancel",e=>this.up(e),true);
    addEventListener("click",e=>{if(this.eat){e.stopPropagation();e.preventDefault();this.eat=false;return;}if($("amenu")&&!e.target.closest("#amenu,.ag,.bg,#pMove"))this.shutMenu();},true);
    /* a keyboard press on a handle opens its menu */
    addEventListener("click",e=>{if(e.detail!==0)return;const g=e.target.closest(".ag,.bg,#pMove");if(!g)return;e.preventDefault();if(g.id==="pMove")this.menu(g,"panel",$("panel"));else if(g.classList.contains("bg"))this.menu(g,"bar",g.closest("[data-bar]"));else this.menu(g,"block",g.closest("[data-b]"));});
    addEventListener("contextmenu",e=>{if(e.target.closest("input,textarea,select,a"))return;if(String(getSelection()))return;if(e.target.closest("[data-b],[data-bar],#panel,canvas"))e.preventDefault();});
    addEventListener("scroll",e=>{const el=e.target;if(el.dataset&&el.dataset.b){this.sc[this.key(el)]=el.scrollTop;this.stick(el);}},true);
    addEventListener("keydown",e=>{if(e.key!=="Escape")return;if($("amenu")){this.shutMenu();e.stopImmediatePropagation();}else if(this.mode){this.toggle(false);e.stopImmediatePropagation();}},true);
    addEventListener("resize",()=>this.soon());
    addEventListener("keydown",()=>this.touched=true,true);addEventListener("wheel",()=>this.touched=true,{capture:true,passive:true});
    $("arr").onclick=()=>this.toggle();this.apply();}
};
