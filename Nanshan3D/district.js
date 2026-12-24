// Derive context only from locally indexed OSM names, without interpreting
// vehicle depots, petrol stations or information hubs as passenger stops.
const kindsOfPlace=[
  {name:"学校圈",icon:"campus",match:n=>/学校|中学|小学|大学|学院|校区|教学楼/.test(n)&&!/地铁|酒店|站$|公寓|宿舍/.test(n)},
  {name:"居民区",icon:"homes",match:n=>/小区|花园|家园|公寓|住宅|新村|雅苑|宿舍/.test(n)&&!/花园城|酒店|会所/.test(n)},
  {name:"商圈",icon:"retail",match:n=>/商场|购物|商城|商业|广场|万象|商厦|商贸|mall/i.test(n)&&!/写字楼|住宅|公寓|展示中心|停车场/.test(n)},
  {name:"交通站点",icon:"rail",match:n=>(/^.{1,6}站$/.test(n)&&!/加油|收费|驿站|工作|管理|消防|检测|监测|服务|应急|变电/.test(n))||/客运站|口岸旅检/.test(n)}
];
const localContext=[];
let contextFilter=-1;
function indexPlaces(){
  for(let i=0;i<landmarks.length;i++){
    const name=landmarks[i];
    if(!name)continue;
    const kind=kindsOfPlace.findIndex(k=>k.match(name));
    if(kind>=0)localContext.push({name,kind,p:roofs[i],index:i});
  }
}
let previousLocation=null,cachedNearby=[];
function surroundings(s){
  if(previousLocation===s)return cachedNearby;
  previousLocation=s;
  const used=new Set();
  return cachedNearby=localContext.map(o=>({...o,d:distance(o,s.p[0],s.p[1])})).filter(o=>o.d<=1200)
    .sort((a,b)=>a.d-b.d).filter(o=>{
      if(used.has(o.name))return false;
      used.add(o.name);return true;
    });
}
function compassDir(o){
  const [x,y]=focused.p;
  const a=Math.atan2(o.p[0]-x,o.p[1]-y);
  return o.d<10?"同址附近":["北","东北","东","东南","南","西南","西","西北"][Math.round(a*4/Math.PI+8)%8];
}
function contextPanel(){
  const nearby=surroundings(focused);
  const options=[{name:"全部",icon:"layers"},...kindsOfPlace];
  const list=nearby.filter(o=>contextFilter<0||o.kind===contextFilter);
  const button=(o,i)=>btn("context:"+(i-1),ic(o.icon)+o.name,i-1===contextFilter?"on":"","aria-pressed="+(i-1===contextFilter));
  modal("铺位周边",'<div class="localIntro">'+addr(focused)+' · 约 1.2 公里内</div>'+
    '<div class="localTabs">'+options.map(button).join("")+'</div>'+
    (list.length?list.map(o=>btn("contextInfo:"+o.index,ic(kindsOfPlace[o.kind].icon)+
      "<span>"+safe(o.name)+"<small>"+kindsOfPlace[o.kind].name+" · "+compassDir(o)+"</small></span>"+
      "<small>约 "+fmt(o.d)+" 米</small>"+ic("right"),"item contextRow")).join(""):'<p>现有建筑索引中没有匹配项。</p>')+
    '<p class="muted">按底图建筑名称归类，显示到铺位的直线距离。未核实用途和运营状态，不代表学区、客流或实际步行距离。</p>'+
    btn("context:-2","关闭地图上的周边标识","outline"));
}
function contextInfo(index){
  const o=localContext.find(a=>a.index===index);
  if(!o)return;
  const n={...o,d:distance(o,focused.p[0],focused.p[1])};
  const label=kindsOfPlace[o.kind];
  const closest=all.reduce((a,b)=>distance(a,...o.p)<distance(b,...o.p)?a:b);
  const tip=["工作日放学后和周末，门前经过的人有什么不同？","看看晚饭前后，居民回家是否经过这侧店面。","从主要出入口走到店前，会不会被另一排店铺挡住？","从站口到铺位需要过几次马路？通勤高峰过后还有人停留吗？"][o.kind];
  modal(label.name, '<h2>'+safe(o.name)+'</h2><p>距 '+addr(focused)+' 直线约 '+fmt(n.d)+' 米 · '+compassDir(n)+'</p>'+
    notice("到现场看看",tip)+'<p class="muted">依据 OpenStreetMap 的建筑名称与中心点进行示意分类。设施用途、出入口和运营状态未经核实，附近所有餐饮铺位均为模拟。</p>'+
    mainbtn("visit:"+closest.id+":"+year,"逛附近的 "+addr(closest)),"around");
}
let lastCue="";
function updateCue(){
  const cue=$("#nearbyCue");
  cue.hidden=contextFilter===-2||touring||!$("#time").hidden||H<530;
  if(cue.hidden)return;
  const key=focused.id+":"+contextFilter+":"+tiny();
  if(key!==lastCue){
    lastCue=key;
    const seen=new Set(),list=[];
    for(const o of surroundings(focused)){
      if(contextFilter!==-1&&o.kind!==contextFilter || seen.has(o.kind))continue;
      seen.add(o.kind);list.push(o);
      if(list.length===(tiny()?1:2))break;
    }
    cue.innerHTML=list.map(o=>btn("contextInfo:"+o.index,ic(kindsOfPlace[o.kind].icon)+
      "<span>"+safe(o.name)+"</span><small>"+fmt(o.d)+" m</small>","","title=查看周边地标")).join("");
  }
  if(!cue.innerHTML)cue.hidden=true;
}
const contextMarks=new Map();
function placeContext(boxes){
  const kept=new Set();
  if(contextFilter!==-2 && !touring){
    const types=new Set();
    for(const o of surroundings(focused)){
      if(contextFilter!==-1&&o.kind!==contextFilter)continue;
      if(contextFilter<0&&types.has(o.kind))continue;
      if(o.d<29)continue;
      const [x,y]=project(o.p[0],o.p[1],topAt.get(o.p)??3);
      if(x<36||x>W-36||y<110||y>H-80)continue;
      let node=contextMarks.get(o.index);
      if(!node){
        node=document.createElement("button");node.className="poi";
        node.dataset.a="contextInfo:"+o.index;
        const label=kindsOfPlace[o.kind];
        node.title=label.name+" · "+o.name;
        node.setAttribute("aria-label",node.title);
        node.innerHTML=ic(label.icon)+"<span>"+safe(o.name)+"</span>";
        $("#markers").append(node);contextMarks.set(o.index,node);
      }
      const u=node.offsetWidth/2+7,v=node.offsetHeight/2+7,q=y-v;
      if(x<u||x>W-u||boxes.some(([a,b,c,d])=>x+u>a&&x-u<c&&q+v>b&&q-v<d))continue;
      node.style.left=x+"px";node.style.top=q+"px";
      boxes.push([x-u,q-v,x+u,q+v]);kept.add(o.index);types.add(o.kind);
      if(kept.size>=(tiny()?1:2))break;
    }
  }
  for(const [i,el] of contextMarks)if(!kept.has(i)){el.remove();contextMarks.delete(i)}
}
