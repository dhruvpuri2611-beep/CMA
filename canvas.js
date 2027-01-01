/* Nodal: the two canvases, Map and World. */
"use strict";
const calm=()=>!cfg().motion||matchMedia("(prefers-reduced-motion: reduce)").matches;
const THEMES={ /* bg, panel, line, ink, muted, L and C of the subject colours, light? */
  black:{n:"Black",bg:"#000000",pn:"#0c0c0d",ln:"#232326",ink:"#f5f5f6",mu:"#93939b",L:.8,C:.135},
  carbon:{n:"Carbon",bg:"#17181a",pn:"#202225",ln:"#34373b",ink:"#eceded",mu:"#9a9ea4",L:.81,C:.115},
  forest:{n:"Forest",bg:"#07130e",pn:"#0d1c15",ln:"#1e3529",ink:"#e9f2ec",mu:"#8ba396",L:.83,C:.12},
  plum:{n:"Plum",bg:"#150b18",pn:"#1f1223",ln:"#38243d",ink:"#f4ecf6",mu:"#a892ad",L:.82,C:.125},
  steel:{n:"Steel",bg:"#0b1518",pn:"#122024",ln:"#24383e",ink:"#e8f0f2",mu:"#8ca1a7",L:.82,C:.115},
  mono:{n:"Mono",bg:"#000000",pn:"#0c0c0d",ln:"#262628",ink:"#ffffff",mu:"#8a8a8e",L:.86,C:.012},
  paper:{n:"Paper",bg:"#ffffff",pn:"#f6f7f8",ln:"#dfe2e5",ink:"#111315",mu:"#646a71",L:.5,C:.15,light:1},
  mist:{n:"Mist",bg:"#e9eeef",pn:"#f7f9f9",ln:"#ccd5d7",ink:"#10191b",mu:"#566467",L:.46,C:.13,light:1}};
let TH=THEMES.black;
const colMemo=new Map();
function hue(h,a,dl,dc){const k=h+"|"+a+"|"+dl+"|"+dc+"|"+TH.n;let c=colMemo.get(k);if(!c){c=`oklch(${Math.min(.97,Math.max(.2,TH.L+(dl||0)*(TH.light?-1:1)))} ${(TH.C*(dc==null?1:dc)).toFixed(3)} ${h}${a!=null&&a<1?" / "+a:""})`;colMemo.set(k,c);}return c;}
const pcol=(p,a,dl,dc)=>hue(p.h,a,dl,dc);
const ASC=()=>TH.light?"oklch(.5 .12 60)":TH.C<.05?"#ffffff":"oklch(.86 .1 85)";
const F_UI='Geist,"Segoe UI",system-ui,-apple-system,sans-serif',F_M='"STIX Two Text","Cambria Math",Cambria,Georgia,serif',F_H='Kalam,"Segoe Print","Bradley Hand",cursive';

/* ---------- a surface you can drag, wheel and pinch ---------- */
class Stage{
  constructor(cv,o){this.cv=cv;this.o=o;this.c=cv.getContext("2d");this.x=0;this.y=0;this.z=1;this.w=0;this.h=0;this.need=true;this.an=null;this.pt=new Map();this.min=.002;this.max=3.5;this.on=false;this.bind();}
  size(){const r=this.cv.getBoundingClientRect(),d=Math.min(2.5,window.devicePixelRatio||1);if(!r.width)return;this.w=r.width;this.h=r.height;this.d=d;const W=Math.round(r.width*d),H=Math.round(r.height*d);if(this.cv.width!==W||this.cv.height!==H){this.cv.width=W;this.cv.height=H;}this.draw();}
  sx(x){return (x-this.x)*this.z+this.w/2;}sy(y){return (y-this.y)*this.z+this.h/2;}
  wx(x){return (x-this.w/2)/this.z+this.x;}wy(y){return (y-this.h/2)/this.z+this.y;}
  draw(){if(this.need===2)return;this.need=2;requestAnimationFrame(t=>{this.need=0;this.frame(t);});}
  frame(t){if(!this.on||!this.w)return;let more=false;
    if(this.an){const a=this.an,k=Math.min(1,(t-a.t0)/a.ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;this.z=Math.exp(Math.log(a.z0)+(Math.log(a.z1)-Math.log(a.z0))*e);const f=a.z0===a.z1?e:(1/a.z0-1/this.z)/(1/a.z0-1/a.z1);this.x=a.x0+(a.x1-a.x0)*f;this.y=a.y0+(a.y1-a.y0)*f;if(k<1)more=true;else this.an=null;}
    if(this.vx||this.vy){this.x-=this.vx/this.z;this.y-=this.vy/this.z;this.vx*=.93;this.vy*=.93;if(Math.hypot(this.vx,this.vy)<.25)this.vx=this.vy=0;else more=true;}
    const c=this.c;c.setTransform(this.d,0,0,this.d,0,0);c.fillStyle=TH.bg;c.fillRect(0,0,this.w,this.h);if(this.o.paint(c,t))more=true;if(more)this.draw();else if(this.o.settled)this.o.settled();}
  fly(x,y,z,ms){z=Math.max(this.min,Math.min(this.max,z));this.vx=this.vy=0;if(calm()||ms===0||!this.on){this.x=x;this.y=y;this.z=z;this.an=null;this.draw();return;}this.an={x0:this.x,y0:this.y,z0:this.z,x1:x,y1:y,z1:z,t0:performance.now(),ms:ms||520};this.draw();}
  fit(b,pad,ms,mz){const i=this.o.inset?this.o.inset():{l:0,r:0,t:0,b:0},W=Math.max(60,this.w-i.l-i.r-pad*2),H=Math.max(60,this.h-i.t-i.b-pad*2),z=Math.min(mz||1.4,W/Math.max(1,b.x1-b.x0),H/Math.max(1,b.y1-b.y0));this.fly((b.x0+b.x1)/2-(i.l-i.r)/2/z,(b.y0+b.y1)/2-(i.t-i.b)/2/z,z,ms);}
  zoom(f,px,py,ms){px=px==null?this.w/2:px;py=py==null?this.h/2:py;const z=Math.max(this.min,Math.min(this.max,(ms&&this.an?this.an.z1:this.z)*f)),X=this.wx(px),Y=this.wy(py);const nx=X-(px-this.w/2)/z,ny=Y-(py-this.h/2)/z;if(ms)this.fly(nx,ny,z,ms);else{this.an=null;this.x=nx;this.y=ny;this.z=z;this.draw();}}
  bind(){const cv=this.cv;let mv=0,last=null,pin=null;const loc=e=>{const r=cv.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
    cv.addEventListener("wheel",e=>{e.preventDefault();const p=loc(e);if(e.ctrlKey||!e.shiftKey){const k=e.deltaMode?e.deltaY*18:e.deltaY;this.zoom(Math.exp(-Math.max(-240,Math.min(240,k))*(e.ctrlKey?.01:.0016)),p.x,p.y);}else{this.x+=(e.deltaX||e.deltaY)/this.z;this.draw();}},{passive:false});
    let held=null,lp=0,btn=0;const drop=()=>{clearTimeout(lp);if(held){held.end();held=null;}};
    cv.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button>2)return;cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);const p=loc(e);this.pt.set(e.pointerId,p);this.an=null;this.vx=this.vy=0;pin=null;
      if(this.pt.size>1){drop();return;}mv=0;last={...p,t:performance.now()};btn=e.button;
      /* move a thing, not the view: right button, arrange mode, or press and hold */
      if(this.o.grab){if(e.button===2||Arrange.mode){held=this.o.grab(p.x,p.y);if(held)cv.style.cursor="move";}
        else if(e.pointerType!=="mouse")lp=setTimeout(()=>{if(this.pt.size===1&&mv<8){held=this.o.grab(p.x,p.y);if(held){mv=99;if(navigator.vibrate)navigator.vibrate(14);UI.toast("Holding "+held.name+". Drag it where you want.");}}},450);}});
    cv.addEventListener("pointermove",e=>{const p=loc(e);if(!this.pt.has(e.pointerId)){if(e.pointerType==="mouse"&&this.o.hover)this.o.hover(p.x,p.y);return;}const o=this.pt.get(e.pointerId);this.pt.set(e.pointerId,p);
      if(this.pt.size===1){const dx=p.x-o.x,dy=p.y-o.y;mv+=Math.abs(dx)+Math.abs(dy);if(held){held.move(dx/this.z,dy/this.z);this.draw();return;}if(mv>8)clearTimeout(lp);if(mv>5||e.pointerType==="mouse"&&mv>3){this.x-=dx/this.z;this.y-=dy/this.z;const n=performance.now(),k=Math.max(1,n-last.t);this.vx=dx/k*16*.6+(this.vx||0)*.4;this.vy=dy/k*16*.6+(this.vy||0)*.4;last={...p,t:n};cv.style.cursor="grabbing";this.vpend=true;this.need=this.need;const a=this.vx,b=this.vy;this.vx=this.vy=0;this.hold=[a,b];this.draw();}}
      else if(this.pt.size===2){const [a,b]=[...this.pt.values()],d=Math.hypot(a.x-b.x,a.y-b.y),cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;if(pin){this.zoom(d/pin.d,cx,cy);this.x-=(cx-pin.x)/this.z;this.y-=(cy-pin.y)/this.z;}pin={d,x:cx,y:cy};mv=99;}});
    const up=e=>{if(!this.pt.has(e.pointerId))return;const p=loc(e);this.pt.delete(e.pointerId);pin=null;cv.style.cursor="";clearTimeout(lp);if(held){const still=mv<=3&&e.type!=="pointercancel";held.end();held=null;if(still&&btn===0)this.o.tap(p.x,p.y,e);return;}if(e.type==="pointercancel"||btn===2)return;if(mv<=(e.pointerType==="mouse"?3:7))this.o.tap(p.x,p.y,e);else if(this.hold&&last&&performance.now()-last.t<60&&!this.pt.size&&!calm()){[this.vx,this.vy]=this.hold;this.draw();}this.hold=null;};
    cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
    cv.addEventListener("keydown",e=>{const s=90/this.z,k=e.key;if(k==="ArrowLeft")this.x-=s;else if(k==="ArrowRight")this.x+=s;else if(k==="ArrowUp")this.y-=s;else if(k==="ArrowDown")this.y+=s;else if(k==="+"||k==="=")return this.zoom(1.3,null,null,160);else if(k==="-")return this.zoom(1/1.3,null,null,160);else if(k==="0")return this.o.home();else return;e.preventDefault();this.draw();});
    new ResizeObserver(()=>this.size()).observe(cv);}
}

/* ---------- text that wraps, measured once ---------- */
const mctx=document.createElement("canvas").getContext("2d"),wmemo=new Map();
function wWidth(font,s){let m=wmemo.get(font);if(!m)wmemo.set(font,m=new Map());let w=m.get(s);if(w===undefined){if(mctx.font!==font)mctx.font=font;w=mctx.measureText(s).width;m.set(s,w);}return w;}
function wrap(font,s,max){const sp=wWidth(font," "),L=[];let cur="",w=0,mx=0;s.split(" ").forEach(x=>{const k=wWidth(font,x);if(cur&&w+sp+k>max){L.push(cur);mx=Math.max(mx,w);cur=x;w=k;}else{cur=cur?cur+" "+x:x;w+=(w?sp:0)+k;}});if(cur){L.push(cur);mx=Math.max(mx,w);}return {L,w:mx};}

/* =====================================================================
   MAP: CMA in the middle, Inter to the left, Final to the right
   ===================================================================== */
const ST={ /* font, line height, widest, gap between children, gap to children */
  root:[`600 46px ${F_UI}`,52,400,90,90],lvl:[`600 30px ${F_UI}`,36,400,30,80],pap:[`600 22px ${F_UI}`,28,330,20,64],sec:[`500 18px ${F_UI}`,24,280,14,50],chp:[`500 16px ${F_UI}`,21,270,9,44],
  top:[`500 14.5px ${F_UI}`,19,270,9,36],grp:[`500 13px ${F_UI}`,17,250,5,28],cue:[`italic 400 13px ${F_UI}`,17,320],f:[`400 15.5px ${F_M}`,21,430],r:[`400 13px ${F_UI}`,17.5,340],a:[`400 15px ${F_H}`,20,340],s:[`400 13px ${F_UI}`,18,340],note:[`400 13px ${F_UI}`,17.5,300]};
const narrow=()=>innerWidth<900;
const Map1={nw:false,open:new Set(),filter:"all",test:false,shown:new Set(),sel:null,root:null,hits:[],stage:null,t0:0,
  /* the tree is made as it is opened */
  node(k,id,text,o){return Object.assign({k,id,text,x:null,y:null,side:1,p:null,ks:null},o);},
  make(){this.nw=narrow();const r=this.node("root","cma","CMA");const mk=(p,k,id,text,o)=>{const n=this.node(k,id,text,o);n.p=p;return n;};
    const F=()=>PAPERS.filter(p=>p.L==="F");
    r.make=()=>[["I","Inter",this.nw?1:-1],["F","Final",1]].map(([L,t,s])=>{const n=mk(r,"lvl",L,t,{side:s});n.make=()=>(L==="I"?PAPERS.filter(p=>p.L==="I"):F()).map(p=>this.paper(n,p,s));return n;});this.root=r;},
  paper(par,p,s){const n=this.node("pap","P"+p.id,p.n,{p:par,side:s,P:p,sub:"Paper "+p.id});
    n.make=()=>{const secs=p.s.map(S=>{const m=this.node("sec","S"+S.id,S.n,{p:n,side:s,P:p,S,sub:S.w+"%"});m.make=()=>S.c.map(c=>this.chap(m,c,s));return m;});return secs.length===1?secs[0].make().map(x=>(x.p=n,x)):secs;};return n;},
  chap(par,c,s){const n=this.node("chp","C"+c.id,c.n,{p:par,side:s,P:c.P,C:c});n.make=()=>c.t.filter(t=>this.has(t)).map(t=>this.topic(n,t,s));return n;},
  has(t){const f=this.filter;if(f==="all")return true;if(f==="a")return !!t.as||t.p.some(p=>p[0]==="a"||p[0]==="t"&&p[2].some(i=>i[0]==="a"));if(f==="m")return !!noteOf(t)||isHard(t);return t.p.some(p=>p[0]===f||p[0]==="t"&&p[2].some(i=>i[0]===f));},
  topic(par,t,s){const n=this.node("top","T"+t.id,t.n,{p:par,side:s,P:t.P,T:t});n.make=()=>this.points(n,t,s);return n;},
  points(n,t,s){const f=this.filter,o=[],add=(k,text,x)=>{const q=this.node(k,`${n.id}#${o.length}`,text,{p:n,side:s,P:t.P,T:t,leaf:true,...x});o.push(q);return q;},want=k=>f==="all"||f===k;
    if(t.q&&f==="all")add("cue","When: "+t.q);
    t.p.forEach(p=>{if(p[0]==="t"){const its=p[2].filter(i=>want(i[0]));if(!its.length)return;if(f!=="all"){its.forEach(i=>add(i[0],i[1]));return;}
        const g=this.node("grp",`${n.id}#${o.length}`,p[1],{p:n,side:s,P:t.P,T:t});g.make=()=>its.map((i,j)=>this.node(i[0],`${g.id}.${j}`,i[1],{p:g,side:s,P:t.P,T:t,leaf:true}));g.auto=its.length<=9;o.push(g);}
      else if(p[0]==="s"){if(want("s"))add("s",p[1],{lines:p[2]});}
      else if(want(p[0]))add(p[0],p[1]);});
    if(t.as&&(f==="all"||f==="a"))t.as.forEach(a=>add("a",a));
    const nt=noteOf(t);if(nt&&(f==="all"||f==="m"))nt.split("\n").filter(Boolean).forEach(x=>add("note",x));return o;},
  isOpen(n){return n.k==="root"||(n.auto?!this.open.has("-"+n.id):this.open.has(n.id));},
  kids(n){if(n.leaf||!this.isOpen(n))return [];if(!n.ks)n.ks=n.make();return n.ks;},
  maxW(k){return this.nw?Math.min(ST[k][2],k==="f"||k==="r"||k==="a"||k==="note"||k==="cue"?300:k==="s"?290:k==="pap"?330:230):ST[k][2];},
  gx(k){const g=ST[k][4]||26;return this.nw?Math.min(g,{root:46,lvl:40,pap:36}[k]||28):g;},
  hid(n){return this.test&&(n.k==="f"||n.k==="r"||n.k==="s")&&!this.shown.has(n.id);},
  measure(n){const s=ST[n.k],hid=this.hid(n),key=(hid?"h":"")+(n.leaf||n.k==="root"?"":this.tailW(n)+"|")+n.text;if(n.mk===key)return;n.mk=key;
    if(n.k==="s"){const t=wrap(`500 13px ${F_UI}`,n.text,this.maxW(n.k)),b=hid?[]:n.lines.map(x=>wrap(s[0],x,this.maxW(n.k)-14));n.tl=t.L;n.bl=b;n.w=Math.max(t.w,...b.map(q=>q.w+14),hid?60:0);n.h=t.L.length*18+(hid?18:b.reduce((a,q)=>a+q.L.length*18,0)+2);return;}
    let tx=n.text;if(hid){const m=n.k==="f"?tx.indexOf("="):tx.search(/[:=]/);tx=m>1&&m<tx.length-2?tx.slice(0,m+1)+" ……":tx.split(" ").slice(0,3).join(" ")+" ……";}
    const q=wrap(s[0],tx,this.maxW(n.k));n.L=q.L;n.w=q.w;n.h=q.L.length*s[1];
    if(n.k==="pap"||n.k==="sec")n.w=Math.max(n.w,40);
    n.tail=!n.leaf;if(n.k!=="root"&&n.tail)n.w+=this.tailW(n);},
  tailW(n){const o=this.isOpen(n);let w=0;if(n.k==="top"){w=isDone(n.T)?15:o?0:11;if(isHard(n.T))w+=10;}else if(!o)w=n.k==="grp"?11:24;return w;},
  size(n){this.measure(n);const K=n.K=this.kids(n);n.cols=null;if(!K.length){n.sh=n.h;n.kh=0;n.sw=n.w;return n.sh;}let s=0,mw=0,ar=0;const g=ST[n.k][3]||4,gx=this.gx(n.k);for(const k of K){s+=this.size(k);mw=Math.max(mw,k.sw);ar+=(k.sh+g)*(k.sw+40);}s+=g*(K.length-1);n.kh=s;n.sw=n.w+gx+mw;
    /* a very long branch folds into columns, so the whole syllabus fits on one wide sheet */
    if(n.k!=="root"&&n.k!=="grp"&&s>2600&&K.length>2){const H=Math.max(1500,Math.sqrt(ar/(n.k==="lvl"?.75:1.35)),...K.map(k=>k.sh)),C=[];let c=null;for(const k of K){if(!c||c.h+g+k.sh>H*1.04){c={K:[],h:-g,w:0};C.push(c);}c.K.push(k);c.h+=g+k.sh;c.w=Math.max(c.w,k.sw);}
      if(C.length>1){n.cols=C;n.kh=Math.max(...C.map(c=>c.h))+34;n.sw=n.w+gx+C.reduce((a,c)=>a+c.w+70,0);}}
    n.sh=Math.max(n.h,n.kh);return n.sh;},
  place(n,x,top){n.tx=x;n.ty=top+n.sh/2;if(n.x===null||n.x===undefined){n.x=n.p&&n.p.x!=null?n.p.x+(n.side>0?n.p.w*.6:-n.p.w*.6):x;n.y=n.p&&n.p.y!=null?n.p.y:n.ty;}n.fx=n.x;n.fy=n.y;
    if(n.k==="root"){const side=[-1,1].map(s=>n.K.filter(k=>k.side===s));side.forEach((K,i)=>{const G=60;let h=K.reduce((a,k)=>a+k.sh+G,-G),y=-h/2;K.forEach(k=>{this.place(k,i?n.w/2+this.gx("root"):-n.w/2-this.gx("root"),y);y+=k.sh+G;});});n.ty=0;return;}
    const g=ST[n.k][3]||4,gx=this.gx(n.k);let X=x+n.side*(n.w+gx);if(n.cols){const y0=n.ty-n.kh/2;n.rail=y0+8;n.cols.forEach(c=>{let y=y0+34;c.x=X;c.K.forEach(k=>{this.place(k,X,y);y+=k.sh+g;});X+=n.side*(c.w+70);});return;}
    let y=n.ty-n.kh/2;for(const k of n.K){this.place(k,X,y);y+=k.sh+g;}},
  layout(anchor,snap){const r=this.root;let ax,ay;if(anchor&&anchor.y!=null){ax=anchor.dx==null?anchor.x:anchor.dx;ay=anchor.dy==null?anchor.y:anchor.dy;}
    this.size(r);r.sh=Math.max(r.sh,...[-1,1].map(s=>r.K.filter(k=>k.side===s).reduce((a,k)=>a+k.sh,0)));this.place(r,0,-r.sh/2);this.offsets();
    const st=this.stage;if(anchor&&ay!=null){/* the node you clicked stays where it is on the screen */this.shift={x0:st.x,y0:st.y,x1:st.x+(anchor.tx-ax),y1:st.y+(anchor.ty-ay)};st.an=null;}else this.shift=null;
    if(snap||calm()){this.walk(r,n=>{n.x=n.fx=n.tx;n.y=n.fy=n.ty;n.a=1;});if(this.shift){st.x=this.shift.x1;st.y=this.shift.y1;this.shift=null;}this.t0=0;}else this.t0=performance.now();st.draw();},
  walk(n,f){f(n);if(n.K)for(const k of n.K)this.walk(k,f);},
  /* where you dragged things: added on top of the automatic layout */
  offsets(){const M=Arrange.get("map")||{};this.moved=false;this.seenOff=JSON.stringify(M);const go=(n,ox,oy)=>{const o=M[n.id];n.off=!!(o&&(o[0]||o[1]));if(n.off){ox+=o[0];oy+=o[1];this.moved=true;}if(ox||oy){n.tx+=ox;n.ty+=oy;if(n.cols){n.rail+=oy;n.cols.forEach(c=>c.x+=ox);}}if(n.K)n.K.forEach(k=>go(k,ox,oy));};go(this.root,0,0);if(this.moved)this.bounds(this.root);},
  bounds(n){const l=n.k==="root"?n.tx-n.w/2:n.side>0?n.tx:n.tx-n.w,b=n.bb=[l,l+n.w,n.ty-n.h/2,n.ty+n.h/2];if(n.K)for(const k of n.K){const c=this.bounds(k);b[0]=Math.min(b[0],c[0]);b[1]=Math.max(b[1],c[1]);b[2]=Math.min(b[2],c[2]);b[3]=Math.max(b[3],c[3]);}return b;},
  sync(){if(this.root&&this.seenOff!==JSON.stringify(Arrange.get("map")||{}))this.layout(null,true);},
  grab(x,y){let best=null,bd=14;for(const h of this.hits){const n=h[4];if(n.leaf||n.k==="root")continue;const d=Math.hypot(Math.max(h[0]-x,0,x-h[0]-h[2]),Math.max(h[1]-y,0,y-h[1]-h[3]));if(d<bd){bd=d;best=n;}}
    if(!best)return null;const n=best;let X=0,Y=0;return {name:n.text,move:(dx,dy)=>{X+=dx;Y+=dy;this.walk(n,k=>{k.tx+=dx;k.ty+=dy;k.x+=dx;k.y+=dy;k.fx+=dx;k.fy+=dy;if(k.cols){k.rail+=dy;k.cols.forEach(c=>c.x+=dx);}});n.off=true;this.moved=true;this.bounds(this.root);},
      end:()=>{if(!X&&!Y)return;const c=(Arrange.get("map")||{})[n.id]||[0,0];Arrange.set({map:{[n.id]:[Math.round(c[0]+X),Math.round(c[1]+Y)]}});this.seenOff=JSON.stringify(Arrange.get("map")||{});}};},
  color(n){const p=n.P;switch(n.k){case "root":case "lvl":return TH.ink;case "pap":return pcol(p);case "sec":return pcol(p,1,.05,.75);case "chp":return TH.ink;case "top":return isDone(n.T)?pcol(p,.55,0,.6):pcol(p,1,.05,.62);
      case "grp":return TH.ink;case "f":return pcol(p,1,.02,1.05);case "a":return ASC();case "cue":return TH.mu;case "s":return pcol(p,1,.07,.4);case "note":return TH.ink;default:return TH.light?"#33383d":"#c3c3c8";}},
  paint(c,t){const st=this.stage;let k=1;if(this.t0){k=Math.min(1,(t-this.t0)/300);const e=1-Math.pow(1-k,3);this.ease=e;if(this.shift){st.x=this.shift.x0+(this.shift.x1-this.shift.x0)*e;st.y=this.shift.y0+(this.shift.y1-this.shift.y0)*e;}if(k>=1){this.t0=0;this.shift=null;}}else this.ease=1;
    this.hits=[];this.names=[];const z=st.z,vt=st.wy(0),vb=st.wy(st.h),vl=st.wx(0),vr=st.wx(st.w),mv=this.ease<1?600:0;this.v={vt,vb,vl,vr};c.textBaseline="middle";c.lineCap="round";this.rows=0;
    this.paintNode(c,this.root,z,mv);
    /* far away, names keep a readable size; bigger branches win when two would touch */
    const used=[],O={root:0,lvl:1,pap:2,sec:3,chp:4};this.names.sort((a,b)=>O[a[0].k]-O[b[0].k]).forEach(([n,X,Y,W,col])=>{const f=n.k==="pap"||n.k==="lvl"?600:500,fs=n.k==="lvl"||n.k==="root"?17:n.k==="pap"?15:n.k==="sec"?12.5:11.5;c.font=`${f} ${fs}px ${F_UI}`;const tx=n.text,w=c.measureText(tx).width,x=n.k==="root"?X+W/2-w/2:n.side>0?X:X+W-w,r=[x-4,Y-fs*.72,w+8,fs*1.44],bad=()=>used.some(u=>u[0]<r[0]+r[2]&&r[0]<u[0]+u[2]&&u[1]<r[1]+r[3]&&r[1]<u[1]+u[3]),lim=n.sh*z/2;let ok=!bad();if(!ok&&n.k!=="root")for(const d of [20,-20,40,-40]){if(Math.abs(d)>lim)break;r[1]=Y+d-fs*.72;if(!bad()){Y+=d;ok=true;break;}}if(!ok)return;used.push(r);c.fillStyle=TH.bg;c.globalAlpha=.86;c.fillRect(...r);c.globalAlpha=1;c.fillStyle=col;c.fillText(tx,x,Y);this.hits.push([r[0]-4,Y-15,w+16,30,n]);});
    return this.t0>0;},
  pos(n){const e=this.ease;n.x=n.fx+(n.tx-n.fx)*e;n.y=n.fy+(n.ty-n.fy)*e;
    /* a parent keeps in sight while you are inside its branch */
    let y=n.y;if(e>=1&&n.K&&n.K.length&&n.k!=="root"){const z=this.stage.z,m=70/z,a=n.ty-n.sh/2+n.h/2,b=n.ty+n.sh/2-n.h/2;const lo=this.v.vt+m,hi=this.v.vb-m;if(lo<hi)y=Math.max(a,Math.min(b,Math.max(lo,Math.min(hi,n.y))));}
    n.dx=n.x;n.dy=y;},
  paintNode(c,n,z,mv){const st=this.stage,v=this.v;this.pos(n);const half=n.sh/2+mv;if(this.moved){const b=n.bb;if(b&&n.k!=="root"&&(b[3]+mv<v.vt||b[2]-mv>v.vb||b[1]+mv+40<v.vl||b[0]-mv-40>v.vr))return;}else if(n.k!=="root"){if(n.y+half<v.vt||n.y-half>v.vb)return;const o=mv+40;if(n.side>0?(n.x+n.sw+o<v.vl||n.x-o>v.vr):(n.x-n.sw-o>v.vr||n.x+o<v.vl))return;}
    const s=ST[n.k],px=s[1]*z,x0=n.k==="root"?n.dx-n.w/2:n.side>0?n.dx:n.dx-n.w,X=st.sx(x0),Y=st.sy(n.dy),W=n.w*z,H=n.h*z,vis=X<st.w+20&&X+W>-20&&Y+H/2>-20&&Y-H/2<st.h+20;
    if(n.K&&n.K.length){const small=n.sh*z<3;if(!small){/* branches */
        const ex=n.k==="root"?0:(n.side>0?n.dx+n.w+6:n.dx-n.w-6);let same=null;
        for(const k of n.K){this.paintNode(c,k,z,mv);}
        c.lineWidth=Math.max(.5,Math.min(1.6,1.3*Math.sqrt(z)));
        if(n.cols&&this.ease>=1){const col=pcol(n.P||PAPERS[n.side<0?3:11],.4),r=Math.min(14,14*z);c.strokeStyle=n.P?col:TH.ln;const ry=st.sy(n.rail),y0=st.sy(n.dy),xs=st.sx(ex+n.side*8),d=n.side;c.beginPath();c.moveTo(st.sx(ex),y0);c.lineTo(xs,y0);c.lineTo(xs,ry+r);c.quadraticCurveTo(xs,ry,xs+d*r,ry);const lc=n.cols[n.cols.length-1];c.lineTo(st.sx(lc.x-d*20)-d*r,ry);c.stroke();
          for(const o of n.cols){const X=st.sx(o.x-d*20),stay=o.K.filter(k=>!k.off),z0=stay[stay.length-1];if(!z0)continue;const yb=z0.dy==null?st.sy(z0.ty):st.sy(z0.dy);if((X<-30||X>st.w+30))continue;c.beginPath();c.moveTo(X-d*r,ry);c.quadraticCurveTo(X,ry,X,ry+r);c.lineTo(X,Math.max(ry+r,yb-r));for(const k of stay){if(k.y+k.sh/2<v.vt||k.y-k.sh/2>v.vb)continue;const y=st.sy(k.dy);c.moveTo(X,y-Math.min(r,6*z));c.quadraticCurveTo(X,y,X+d*Math.min(r,6*z),y);c.lineTo(st.sx(k.dx-d*7),y);}c.stroke();}for(const k of n.K){if(!k.off)continue;const sx=st.sx(ex),tx=st.sx(k.dx-d*7),mx=(sx+tx)/2;c.beginPath();c.moveTo(sx,y0);c.bezierCurveTo(mx,y0,mx,st.sy(k.dy),tx,st.sy(k.dy));c.stroke();}}
        else for(const k of n.K){const sy=k.dy;if(sy==null||(!this.moved&&(k.y+k.sh/2+mv<v.vt||k.y-k.sh/2-mv>v.vb)))continue;const sxx=n.k==="root"?(k.side>0?n.w/2+14:-n.w/2-14):ex,tx=k.side>0?k.dx-7:k.dx+7,mx=(sxx+tx)/2;const col=k.P?pcol(k.P,k.leaf?.28:.42):TH.ln;if(col!==same){if(same)c.stroke();c.beginPath();c.strokeStyle=col;same=col;}c.moveTo(st.sx(sxx),st.sy(n.dy));c.bezierCurveTo(st.sx(mx),st.sy(n.dy),st.sx(mx),st.sy(sy),st.sx(tx),st.sy(sy));}
        if(same)c.stroke();}}
    if(!vis)return;const col=this.color(n);
    if(px<4.6){if(H<.35)return;c.globalAlpha=n.k==="pap"||n.k==="lvl"?.9:.42;c.fillStyle=col;c.fillRect(X,Y-H*.28,Math.max(1,W),Math.max(.6,H*.56));c.globalAlpha=1;
      if(n.k==="pap"||n.k==="lvl"||n.k==="root"||n.k==="sec"&&z>.05||n.k==="chp"&&z>.11)this.names.push([n,X,Y,W,col]);
      return;}
    const sel=this.sel===n.id;c.font=scale(s[0],z);c.fillStyle=col;const lh=s[1]*z;
    if(sel){c.fillStyle=n.P?pcol(n.P,.16):TH.ln;rr(c,X-9*z,Y-H/2-5*z,W+18*z,H+10*z,8*z);c.fill();c.fillStyle=col;}
    if(n.k==="s"){let y=Y-H/2+9*z;c.font=scale(`500 13px ${F_UI}`,z);c.fillStyle=TH.ink;n.tl.forEach(l=>{c.fillText(l,X,y);y+=18*z;});c.font=scale(s[0],z);if(!n.bl.length){c.fillStyle=TH.mu;c.fillText("……",X,y);}n.bl.forEach((b,i)=>{const tot=/^= /.test(n.lines[i]),minus=/^– /.test(n.lines[i]);c.fillStyle=tot?pcol(n.P):minus?TH.mu:this.color(n);b.L.forEach((l,j)=>{c.fillText(l,X+(j?14:4)*z,y);y+=18*z;});});c.fillStyle=pcol(n.P,.35);c.fillRect(X-5*z,Y-H/2+20*z,1,H-22*z);}
    else{let y=Y-H/2+lh/2;n.L.forEach(l=>{c.fillText(l,X,y);y+=lh;});
      if(n.tail&&n.k!=="root"){const lw=wWidth(s[0],n.L[n.L.length-1])*z,ly=Y+H/2-lh/2,ox=X+lw+7*z;c.font=scale(`400 11px ${F_UI}`,z);
        if(n.T&&isDone(n.T)&&n.k==="top"){tick(c,ox+4*z,ly,z,pcol(n.P));}
        else if(!this.isOpen(n)){c.fillStyle=TH.mu;const q=n.C?n.C.t.length:n.S?n.S.c.length:n.P&&n.k==="pap"?n.P.ch.length:n.k==="lvl"?(n.id==="I"?8:10):"";if(n.k!=="top"&&q)c.fillText(q,ox,ly);else{c.beginPath();c.arc(ox+4*z,ly,1.8*z,0,7);c.fillStyle=pcol(n.P,.7);c.fill();}}
        if(n.T&&n.k==="top"&&isHard(n.T)){c.beginPath();c.arc(ox+15*z,ly,2.6*z,0,7);c.fillStyle=ASC();c.fill();}}
      if(n.sub&&px>9){c.font=scale(`400 12px ${F_UI}`,z);c.fillStyle=TH.mu;c.fillText(n.sub,X,Y-H/2-8*z);}}
    this.hits.push([X-8,Y-H/2-4,W+16,H+8,n]);},
  tap(x,y,e){let best=null,bd=14;for(const h of this.hits){const dx=Math.max(h[0]-x,0,x-h[0]-h[2]),dy=Math.max(h[1]-y,0,y-h[1]-h[3]),d=Math.hypot(dx,dy)+(h[4].leaf?1:0);if(d<bd){bd=d;best=h[4];}}
    if(!best){if(this.sel){this.sel=null;UI.mapPick(null);this.stage.draw();}return;}this.toggle(best);},
  toggle(n){if(n.leaf){if(this.hid(n)){this.shown.add(n.id);this.layout(n);}else if(this.test&&this.shown.has(n.id)){this.shown.delete(n.id);this.layout(n);}else if(n.T){this.sel="T"+n.T.id;UI.mapPick(n.T);this.stage.draw();}return;}
    if(n.k==="root"){this.home();return;}
    const was=this.isOpen(n);if(n.auto){was?this.open.add("-"+n.id):this.open.delete("-"+n.id);}else{was?this.open.delete(n.id):this.open.add(n.id);}
    if(n.k==="top"){this.sel=n.id;UI.mapPick(n.T);}else if(n.k!=="grp"){this.sel=null;UI.mapPick(null);}
    if(!was)n.ks=n.k==="top"?null:n.ks;this.layout(n);this.keep();
    if(!was)setTimeout(()=>this.nudge(n),320);},
  /* after opening, slide just enough to show the new branch */
  nudge(n){if(!n.K||!n.K.length)return;const st=this.stage,i=UI.inset(),a=st.sx(n.side>0?n.tx:n.tx-n.w),kw=Math.max(...n.K.slice(0,60).map(k=>k.w)),far=n.side>0?n.K[0].tx+kw:n.K[0].tx-kw,b=st.sx(far),L=i.l+16,R=st.w-i.r-16;let dx=0;if(n.side>0&&b>R)dx=Math.min(b-R,narrow()?st.sx(n.K[0].tx)-L-6:a-L);if(n.side<0&&b<L){dx=-Math.min(L-b,R-st.sx(n.tx));}let z=st.z;const cf={lvl:22,pap:16,sec:16,chp:14.5}[n.k]||13;if(cf*z<11.5)z=Math.min(1.05,13.5/cf);
    if(z!==st.z){this.show(n.id,z);return;}if(Math.abs(dx)>4)st.fly(st.x+dx/z,st.y,z,360);},
  keep(){try{localStorage.setItem("nodal-open",JSON.stringify([...this.open].slice(0,400)));}catch(e){}},
  box(){const b={x0:0,x1:0,y0:0,y1:0};this.walk(this.root,n=>{const l=n.k==="root"?-n.w/2:n.side>0?n.tx:n.tx-n.w;b.x0=Math.min(b.x0,l);b.x1=Math.max(b.x1,l+n.w);b.y0=Math.min(b.y0,n.ty-n.sh/2);b.y1=Math.max(b.y1,n.ty+n.sh/2);});return b;},
  home(ms){this.stage.fit(this.box(),30,ms,1.05);},
  openAll(deep){this.sel=null;UI.mapPick(null);const all=n=>{if(n.leaf)return;if(n.auto)this.open.delete("-"+n.id);else this.open.add(n.id);if(!n.ks)n.ks=n.make();if(deep||n.k!=="chp")n.ks.forEach(all);};all(this.root);this.layout(null,true);this.home();},
  closeAll(){this.open.clear();this.open.add("I");this.open.add("F");this.sel=null;UI.mapPick(null);this.layout(null,true);this.home();this.keep();},
  setFilter(f){this.filter=f;this.make();this.layout(null,true);this.stage.draw();},
  setTest(on){this.test=on;this.shown.clear();this.layout(null,true);},
  refresh(){this.walk(this.root,n=>{if(n.k==="top")n.ks=null;});this.layout(null,true);},
  find(id){let r=null;this.walk(this.root,n=>{if(n.id===id)r=n;});return r;},
  show(id,z){const n=this.find(id);if(!n)return;const st=this.stage,i=UI.inset();z=z||(narrow()?1:Math.max(.8,Math.min(1.1,st.z)));const vw=st.w-i.l-i.r,kw=n.K&&n.K.length?Math.max(...n.K.slice(0,40).map(k=>k.w))+50:0,w=n.w+kw;let cx;if(w*z<vw-30)cx=n.side>0?n.tx+w/2:n.tx-w/2;else if(kw&&n.side>0){const far=n.K[0].tx+kw-50;cx=Math.min(n.K[0].tx-14/z+vw/2/z,far+12/z-vw/2/z);cx=Math.max(cx,n.tx-20/z+vw/2/z);}else cx=n.side>0?n.tx-20/z+vw/2/z:n.tx+20/z-vw/2/z;st.fly(cx-(i.l-i.r)/2/z,n.ty-(i.t-i.b)/2/z,z);},
  /* open every branch down to a topic, then go to it */
  go(t,openIt){if(!this.has(t)){this.filter="all";UI.mapBar();}const c=t.C;["I","F"].forEach(x=>this.open.add(x));this.open.add("P"+t.P.id);this.open.add("S"+t.S.id);this.open.add("C"+c.id);if(openIt!==false)this.open.add("T"+t.id);this.make();this.layout(null,true);this.sel="T"+t.id;this.show("T"+t.id);UI.mapPick(t);this.keep();},
  goPaper(p){["I","F"].forEach(x=>this.open.add(x));this.open.add("P"+p.id);p.s.length===1||p.s.forEach(s=>this.open.add("S"+s.id));this.layout(null,true);this.show("P"+p.id);},
  /* what the middle of the screen is about */
  where(){const st=this.stage,y=st.wy(st.h/2),x=st.wx(st.w/2);let n=this.root,o=[];for(;;){const k=n.K&&n.K.find(k=>(n.k!=="root"||(x<0?k.side<0:k.side>0))&&y>=k.ty-k.sh/2&&y<=k.ty+k.sh/2&&(!n.cols||(k.side>0?x>=k.tx-40&&x<=k.tx+k.sw+40:x<=k.tx+40&&x>=k.tx-k.sw-40)));if(!k||k.leaf||k.k==="grp")break;o.push(k);n=k;if(o.length>5)break;}return o;}
};
const fmemo=new Map();
function scale(f,z){const q=Math.round(z*40)/40;const k=f+q;let r=fmemo.get(k);if(!r){r=f.replace(/([\d.]+)px/,(m,a)=>(a*q).toFixed(2)+"px");fmemo.set(k,r);}return z===q?r:f.replace(/([\d.]+)px/,(m,a)=>(a*z).toFixed(2)+"px");}
function rr(c,x,y,w,h,r){r=Math.min(r,h/2,w/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function tick(c,x,y,z,col){c.strokeStyle=col;c.lineWidth=1.6*z;c.beginPath();c.moveTo(x-3.5*z,y);c.lineTo(x-1*z,y+3*z);c.lineTo(x+4*z,y-3.5*z);c.stroke();}

/* =====================================================================
   WORLD: every book is an island of its topics; ideas are the bridges
   ===================================================================== */
const World={sel:null,hits:[],stage:null,pos:{},R:{},hov:null,
  init(){const ring=(ids,r,a0)=>ids.forEach((id,i)=>{const a=a0+i*2*Math.PI/ids.length;PX[id].cx=Math.cos(a)*r*1.18;PX[id].cy=Math.sin(a)*r;});
    ring(["5","10","6","7","8","12","11","9"],345,-Math.PI/2);ring(["13","17","18","15","19","16","14","20A","20B","20C"],690,-Math.PI/2);
    PAPERS.forEach(p=>{p.cx0=p.cx;p.cy0=p.cy;p.R=8.1*Math.sqrt(p.t.length)+8;});this.place();
    this.links();},
  /* every book sits where you left it, or in its ring */
  place(){const M=Arrange.doc().sky||{};PAPERS.forEach(p=>{const c=M[p.id];p.cx=c?c[0]:p.cx0;p.cy=c?c[1]:p.cy0;this.dots(p);});},
  dots(p){p.t.forEach((t,i)=>{const a=i*2.399963,r=8.1*Math.sqrt(i+.6);t.wx=p.cx+Math.cos(a)*r;t.wy=p.cy+Math.sin(a)*r;});},
  box(){const b={x0:-960,x1:960,y0:-830,y1:830};PAPERS.forEach(p=>{b.x0=Math.min(b.x0,p.cx-p.R-40);b.x1=Math.max(b.x1,p.cx+p.R+40);b.y0=Math.min(b.y0,p.cy-p.R-40);b.y1=Math.max(b.y1,p.cy+p.R+20);});return b;},
  grab(x,y){const st=this.stage,X=st.wx(x),Y=st.wy(y);let p=null,bd=1e9;PAPERS.forEach(q=>{const d=Math.hypot(X-q.cx,Y-q.cy)-q.R;if(d<bd){bd=d;p=q;}});const named=this.hits.find(h=>h[4].book&&x>=h[0]&&x<=h[0]+h[2]&&y>=h[1]&&y<=h[1]+h[3]);if(named)p=named[4].book;else if(bd>24/st.z)return null;
    let moved=false;return {name:p.n,move:(dx,dy)=>{moved=true;p.cx+=dx;p.cy+=dy;this.dots(p);},end:()=>{if(moved)DB.patch("layout",{sky:{[p.id]:[Math.round(p.cx),Math.round(p.cy)]}},true);}};},
  links(){this.pair={};IDEAS.forEach(i=>{for(let a=0;a<i.ps.length;a++)for(let b=a+1;b<i.ps.length;b++){const k=[i.ps[a],i.ps[b]].sort((x,y)=>PAPERS.indexOf(PX[x])-PAPERS.indexOf(PX[y])).join("|");(this.pair[k]=this.pair[k]||[]).push(i);}});
    MAP.flow.forEach(([a,b])=>{const A=IDEAS[a],B=IDEAS[b];if(!A.ps.length||!B.ps.length||A.ps.some(p=>B.ps.includes(p)))return;const k=[A.ps[0],B.ps[0]].sort((x,y)=>PAPERS.indexOf(PX[x])-PAPERS.indexOf(PX[y])).join("|");(this.pair[k]=this.pair[k]||[]).push(B);});},
  /* the lines and lit topics for what is chosen */
  lit(){const s=this.sel;if(!s)return null;const k=s.type+s.id+REV;if(this.lk===k)return this.lr;const L=[],on=new Map();const lab=(t,p)=>{const v=on.get(t);if(!v||v<p)on.set(t,p);};
    const same=(i,from)=>{const seen=new Set([from.P.id]);i.t.forEach(x=>{const t=T[x];if(t===from)return;if(t.P===from.P){lab(t,1);return;}const f=!seen.has(t.P.id);seen.add(t.P.id);L.push([from,t,0,f?1:.35]);lab(t,f?2:1);});};
    const flow=i=>{const m=T[i.t[0]];i.from.forEach(f=>{const a=T[(f.t.find(x=>T[x].P===m.P)||f.t[0])];if(a!==m){L.push([a,m,1,1]);lab(a,2);}});i.to.forEach(f=>{const a=T[(f.t.find(x=>T[x].P===m.P)||f.t[0])];if(a!==m){L.push([m,a,2,1]);lab(a,2);}});};
    if(s.type==="book"){const p=PX[s.id];p.t.forEach(t=>{on.set(t,1);const seen=new Set();t.i.forEach(i=>{if(i.t.find(x=>T[x].P===p)!==t.id)return;i.ps.forEach(q=>{if(q===p.id||seen.has(q))return;seen.add(q);const u=T[i.t.find(x=>T[x].P.id===q)];L.push([t,u,0,.5]);lab(u,1);});});});}
    if(s.type==="topic"){const t=T[s.id];on.set(t,3);t.i.forEach(i=>{same(i,t);});if(t.i[0]){const m=t.i[0];m.from.forEach(f=>{const a=T[f.t.find(x=>T[x].P===t.P)||f.t[0]];if(a!==t){L.push([a,t,1,1]);lab(a,2);}});m.to.forEach(f=>{const a=T[f.t.find(x=>T[x].P===t.P)||f.t[0]];if(a!==t){L.push([t,a,2,1]);lab(a,2);}});}}
    if(s.type==="idea"){const i=IDX[s.id],m=T[i.t[0]];same(i,m);on.set(m,3);flow(i);}
    this.lk=k;this.lr={L,on};return this.lr;},
  choose(s,fly){this.sel=s;const st=this.stage;if(s&&fly!==false){const {on}=this.lit();const b={x0:1e9,x1:-1e9,y0:1e9,y1:-1e9};if(s.type==="book"){const ps=new Set([PX[s.id]]);on.forEach((v,t)=>ps.add(t.P));ps.forEach(p=>{b.x0=Math.min(b.x0,p.cx-p.R-60);b.x1=Math.max(b.x1,p.cx+p.R+60);b.y0=Math.min(b.y0,p.cy-p.R-50);b.y1=Math.max(b.y1,p.cy+p.R+30);});}else on.forEach((v,t)=>{if(v<2)return;b.x0=Math.min(b.x0,t.wx-60);b.x1=Math.max(b.x1,t.wx+90);b.y0=Math.min(b.y0,t.wy-40);b.y1=Math.max(b.y1,t.wy+40);});st.fit(b,26,620,2.4);}st.draw();},
  home(ms){this.stage.fit(this.box(),4,ms,1.2);},
  paint(c){const st=this.stage,z=st.z;this.hits=[];c.textBaseline="middle";c.textAlign="center";const s=this.sel,lit=this.lit(),el=cfg().elective;
    const off=p=>p.id.startsWith("20")&&p.id!==el;
    if(!s){Object.entries(this.pair).forEach(([k,v])=>{const [a,b]=k.split("|").map(x=>PX[x]),h=this.hov;const hot=h&&(h===a||h===b);if(!hot&&(v.length<3||off(a)||off(b)))return;this.arc(c,a.cx,a.cy,b.cx,b.cy,a,b,(hot?.75:.1+Math.min(.3,v.length*.014)),Math.min(5,.6+v.length*.16)*Math.max(.6,Math.min(1.4,z)));});}
    PAPERS.forEach(p=>{const X=st.sx(p.cx),Y=st.sy(p.cy),R=p.R*z;if(X+R<-60||X-R>st.w+60||Y+R<-60||Y-R>st.h+60)return;const dim=(s&&s.type==="book"&&s.id!==p.id)||off(p)&&!(s&&lit.on.size&&[...lit.on.keys()].some(t=>t.P===p));
      const dotR=Math.max(.7,2.6*z);p.t.forEach(t=>{const x=st.sx(t.wx),y=st.sy(t.wy);if(x<-9||x>st.w+9||y<-9||y>st.h+9)return;const v=lit&&lit.on.get(t),d=isDone(t);let r=dotR*(t.i.length?1.05+Math.min(.5,t.i.length*.16):.6);c.globalAlpha=s?(v?1:.17):(t.i.length?.92:.4)*(dim?.4:1);c.fillStyle=pcol(p,1,d?.08:0,1);if(v>=2)r*=1.7;c.beginPath();c.arc(x,y,r,0,6.3);if(d&&z>.7){c.lineWidth=Math.max(1,1.1*z);c.strokeStyle=pcol(p);c.fill();c.beginPath();c.arc(x,y,r+2.2*z,0,6.3);c.stroke();}else c.fill();});c.globalAlpha=1;});
    if(lit){const A=lit.L.length>90?.42:.75;lit.L.forEach(([a,b,k,w])=>this.line(c,a,b,k,A*w));}
    /* names */
    PAPERS.forEach(p=>{const X=st.sx(p.cx),Y=st.sy(p.cy-p.R)-13,fs=Math.max(11,Math.min(19,17*Math.sqrt(z)));if(X<-160||X>st.w+160||Y<-30||Y>st.h+30)return;const dim=s&&s.type==="book"&&s.id!==p.id&&![...lit.on.keys()].some(t=>t.P===p);
      const short=z<.34,nm=short?p.id:p.n;c.font=`600 ${fs}px ${F_UI}`;c.globalAlpha=dim||off(p)?.55:1;const w=c.measureText(nm).width;c.fillStyle=TH.bg;c.globalAlpha*=.8;c.fillRect(X-w/2-4,Y-fs*.7,w+8,fs*1.4);c.globalAlpha=dim||off(p)?.55:1;c.fillStyle=pcol(p,1,.03);c.fillText(nm,X,Y);if(!short&&z>.45){c.font=`400 11px ${F_UI}`;c.fillStyle=TH.mu;c.fillText("Paper "+p.id,X,Y-fs);}c.globalAlpha=1;this.hits.push([X-w/2-8,Y-22,w+16,40,{book:p}]);});
    /* topic names: the chosen ones first, all of them when close */
    const used=[];const put=(t,v)=>{let x=st.sx(t.wx);const y=st.sy(t.wy);if(x<-20||x>st.w+20||y<-20||y>st.h+20)return;const fs=v>=3?15:v>=2?12.5:Math.min(13,5.4*z);c.font=`${v>=3?600:v>=2?500:400} ${fs}px ${F_UI}`;let n=t.n.length>42?t.n.slice(0,40)+"…":t.n;const w=c.measureText(n).width;if(v>=2)x=Math.max(w/2+8,Math.min(st.w-UI.inset().r-w/2-8,x));const r=[x-w/2-3,y+6*Math.min(1.6,z),w+6,fs+4];if(used.some(u=>u[0]<r[0]+r[2]&&r[0]<u[0]+u[2]&&u[1]<r[1]+r[3]&&r[1]<u[1]+u[3]))return;used.push(r);c.fillStyle=TH.bg;c.globalAlpha=.78;c.fillRect(...r);c.globalAlpha=1;c.fillStyle=v>=2?pcol(t.P,1,.06,.8):TH.mu;c.fillText(n,x,r[1]+r[3]/2);};
    if(lit)[...lit.on].filter(a=>a[1]>=2).sort((a,b)=>b[1]-a[1]).forEach(([t,v])=>put(t,v));
    if(z>1.9)PAPERS.forEach(p=>{const X=st.sx(p.cx),Y=st.sy(p.cy),q=p.R*z+80;if(X+q<0||X-q>st.w||Y+q<0||Y-q>st.h)return;[...p.t].sort((a,b)=>b.i.length-a.i.length).forEach(t=>{if(t.wn||(z<2.8&&!t.i.length))return;if(!lit||!(lit.on.get(t)>=2))put(t,1);});});
    c.textAlign="left";return false;},
  arc(c,x0,y0,x1,y1,a,b,al,w){const st=this.stage,X0=st.sx(x0),Y0=st.sy(y0),X1=st.sx(x1),Y1=st.sy(y1),mx=(x0+x1)/2*.72,my=(y0+y1)/2*.72;const g=c.createLinearGradient(X0,Y0,X1,Y1);g.addColorStop(0,pcol(a,al));g.addColorStop(1,pcol(b,al));c.strokeStyle=g;c.lineWidth=w;c.beginPath();c.moveTo(X0,Y0);c.quadraticCurveTo(st.sx(mx),st.sy(my),X1,Y1);c.stroke();},
  line(c,a,b,k,al){const st=this.stage,x0=st.sx(a.wx),y0=st.sy(a.wy),x1=st.sx(b.wx),y1=st.sy(b.wy),d=Math.hypot(x1-x0,y1-y0);if(d<4)return;const mx=(x0+x1)/2-(y1-y0)*.14,my=(y0+y1)/2+(x1-x0)*.14;c.lineWidth=k?1.7:1.1;c.setLineDash(k===1?[5,4]:[]);const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,pcol(a.P,al));g.addColorStop(1,pcol(b.P,al));c.strokeStyle=g;c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(mx,my,x1,y1);c.stroke();c.setLineDash([]);
    if(k){const an=Math.atan2(y1-my,x1-mx),r=8;const ex=x1-Math.cos(an)*7,ey=y1-Math.sin(an)*7;c.fillStyle=pcol(b.P,al);c.beginPath();c.moveTo(ex,ey);c.lineTo(ex-Math.cos(an-.42)*r,ey-Math.sin(an-.42)*r);c.lineTo(ex-Math.cos(an+.42)*r,ey-Math.sin(an+.42)*r);c.fill();}},
  at(x,y){const h=this.hits.find(h=>x>=h[0]&&x<=h[0]+h[2]&&y>=h[1]&&y<=h[1]+h[3]);if(h)return h[4];const st=this.stage,X=st.wx(x),Y=st.wy(y);let best=null,bd=Math.max(7,15/st.z);const p=PAPERS.find(p=>Math.hypot(p.cx-X,p.cy-Y)<p.R+10);if(!p)return null;if(st.z<.95)return {book:p};p.t.forEach(t=>{const d=Math.hypot(t.wx-X,t.wy-Y);if(d<bd){bd=d;best=t;}});return best?{topic:best}:{book:p};},
  tap(x,y){const a=this.at(x,y);if(!a){if(this.sel)UI.world(null);return;}if(a.book)UI.world({type:"book",id:a.book.id});else UI.world({type:"topic",id:a.topic.id});},
  hover(x,y){const a=this.at(x,y),b=a&&a.book&&!this.sel?a.book:null;this.stage.cv.style.cursor=a?"pointer":"";if(b!==this.hov){this.hov=b;this.stage.draw();}}
};
