// Chat bubbles that drift across the upper part of the map. The layer sits
// under every label and button and never takes a pointer event.
let heroBox=null;                                // Screen box of the enlarged shop, set by layout().
const dmLayer=$("#danmaku"), dmPool=[], dmLive=new Set(), dmQueue=[], dmLanes=[], dmRecent=[];
let dmWait=1500, dmBurst=0;
const dmOn=()=>prefs.danmaku&&!prefs.calm&&motionOn()&&onStreet()&&!filming()&&!D.open&&!forecast;
function danmakuLine(m){
  if(nostalgic()||Math.random()>.5||m.text.length>34)return;
  dmQueue.push({text:m.text,first:m.first,tone:m.tone,cls:["shop","own"].includes(m.role)?"green":"cream"});
  if(dmQueue.length>6)dmQueue.shift();
}
function danmakuEvent(e){
  if(nostalgic()&&e.scope!=="mine")return;
  const text={open:(e.d||"几十")+" 米「"+e.shop+"」开张",promo:"「"+e.shop+"」降到 ¥"+e.price,close:"「"+e.shop+"」关门了",takeover:"「"+e.old+"」换成「"+e.shop+"」",hot:"「"+e.shop+"」排队了",broke:e.scope==="mine"?"「"+e.mine+"」现金偏紧":"",
    loss:"「"+e.mine+"」"+e.event,incident:"「"+e.mine+"」"+e.event,full:"「"+e.mine+"」今天满座",opened:"「"+e.mine+"」开业大吉",closed:"「"+e.mine+"」闭店了，辛苦"}[e.kind];
  if(!text||e.away)return;
  dmQueue.unshift({text,icon:e.scope==="mine"?"shop":{promo:"ticket",close:"stone"}[e.kind]||"c"+(e.k>=0&&e.k<kinds.length?e.k:0),cls:["promo","open","takeover"].includes(e.kind)?"brick":"gold",event:true});
  if(["open","promo","close","takeover"].includes(e.kind)&&!nostalgic()){dmBurst=Math.max(dmBurst,performance.now()+9000);for(let i=0;i<3;i++)dmQueue.push(passing("heat"))}
  dmQueue.length=Math.min(dmQueue.length,10);
}
function passing(kind){
  const all0=quickLines[kind],list=all0.filter(t=>!dmRecent.includes(t)),text=(list.length?list:all0)[Math.floor(Math.random()*(list.length||all0.length))];
  dmRecent.push(text);if(dmRecent.length>26)dmRecent.shift();
  return {text,cls:kind==="old"?"old":kind==="trade"?"green":"cream"};
}
function laneTops(){
  const size=tiny()?31:38,top=Math.max(H*.08,8),bottom=H*.3,out=[];
  for(let y=top;y+size-6<=bottom||!out.length;y+=size)out.push(y);
  // Never cross the shop front or its signboard.
  const rest=out.filter(y=>!heroBox||y+size-4<heroBox[1]||y>heroBox[3]);
  return rest.length>1?rest:out.slice(0,2);
}
// Bubbles pass behind shops. The layer is cut along each shop's outline.
function outline(at,k,[l,t,r,b,top]){
  const pts=[];
  for(const x of [l,r])for(const y of [t,b])for(const z of [0,top])pts.push(project(at[0]+x*k,at[1]+y*k,z*k));
  pts.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);
  const half=list=>{const h=[];for(const p of list){while(h.length>1&&(h.at(-1)[0]-h.at(-2)[0])*(p[1]-h.at(-2)[1])-(h.at(-1)[1]-h.at(-2)[1])*(p[0]-h.at(-2)[0])<=0)h.pop();h.push(p)}return h.slice(0,-1)};
  return "M"+[...half(pts),...half(pts.reverse())].map(p=>p[0].toFixed(0)+" "+p[1].toFixed(0)).join("L")+"Z";
}
function maskDanmaku(){
  if(!dmOn()){dmLayer.style.clipPath="";return}
  const holes=[[focused.p,1,[-13,-11,16,10.5,18.4]],...standList.filter(o=>o.face).map(o=>[o.at,standScale,[-11.8,-10,11.8,9.4,15.6]])]
    .filter(([p])=>{const [x,y]=project(...p.slice(0,2),8);return x>-250&&x<W+250&&y>-200&&y<H*.45+200});
  dmLayer.style.clipPath=holes.length?'path(evenodd,"M0 0H'+W+"V"+H+"H0Z"+holes.map(h=>outline(...h)).join("")+'")':"";
}
function clearDanmaku(){
  for(const b of [...dmLive])retire(b);
  dmQueue.length=0;dmLanes.length=0;dmBurst=0;
}
function retire(b){
  dmLive.delete(b);b.run?.cancel();b.run=null;b.el.hidden=true;
  if(dmPool.length<14)dmPool.push(b);else b.el.remove();
}
function launch(item){
  const now=performance.now(),b=dmPool.pop()||{el:document.createElement("div")},el=b.el;
  if(!el.isConnected)dmLayer.append(el);
  el.hidden=false;el.className="dm "+item.cls;
  const face=document.createElement("i"),text=document.createElement("span");
  if(item.first){face.textContent=item.first;face.style.background=item.tone}else if(item.icon)face.innerHTML=ic(item.icon);
  text.textContent=item.text;el.replaceChildren(...(item.first||item.icon?[face]:[]),text);
  const w=el.offsetWidth,duration=(W+w)/(tiny()?46:62+Math.random()*34+(item.event?8:0))*1000*(nostalgic()?1.35:1),v=(W+w)/duration;
  // A lane is free when the last bubble is fully in and will not be caught.
  const free=laneTops().filter(y=>{
    const last=dmLanes.find(l=>Math.abs(l.y-y)<20);
    if(!last||last.end<now)return true;
    const tail=last.start+(last.w+26)/last.v;     // When its tail clears the right edge.
    return now>tail&&now+(W-26)/v>=last.end;
  });
  if(!free.length){retire(b);return false}
  const y=free[Math.floor(Math.random()*free.length)],i=dmLanes.findIndex(l=>Math.abs(l.y-y)<20),lane={y,start:now,end:now+duration,w,v};
  if(i<0)dmLanes.push(lane);else dmLanes[i]=lane;
  el.style.top=Math.round(y)+"px";el.style.opacity=(item.event?.96:.74+Math.random()*.18).toFixed(2);
  b.run=el.animate([{transform:"translate3d("+W+"px,0,0)"},{transform:"translate3d("+-w+"px,0,0)"}],{duration,easing:"linear",fill:"both"});
  b.run.onfinish=()=>retire(b);dmLive.add(b);
  return true;
}
function danmakuCap(){
  const now=performance.now(),base=[3,5,6][prefs.density];
  if(nostalgic())return 2;
  if(now<dmBurst&&prefs.density)return tiny()?7:prefs.density===2?12:9;
  return Math.max(2,base-(heat.level?0:1)-(tiny()?1:0));
}
function stepDanmaku(dt){
  if(!dmOn()){if(dmLive.size||dmQueue.length)clearDanmaku();return}
  if((dmWait-=dt)>0||dmLive.size>=danmakuCap())return;
  const quiet=nostalgic(),item=dmQueue.shift()||passing(quiet?"old":Math.random()<.66?"calm":heat.level===2?"heat":"trade");
  if(!launch(item)){if(item.event||item.first)dmQueue.unshift(item);dmWait=350;return}
  dmWait=quiet?4200:performance.now()<dmBurst?420:[3400,2100,1300][heat.level]*[1.4,1,.75][prefs.density];
}
loadWorld();
startChat();
startWorld();
document.addEventListener("visibilitychange",startWorld);
addEventListener("pagehide",saveWorld);
