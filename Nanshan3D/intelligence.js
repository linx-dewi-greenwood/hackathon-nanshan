// Site scouting. The map stays in front, a single bar at its foot carries
// the decision. Layers are painted on the ground from the location model.
const layerList=[
  {name:"智能综合",unit:"功能分区，加上你这个品类的客源和对手",use:"综合"},
  {name:"人流密度",use:"参与结算",get:e=>e.footfall,show:e=>fmt(e.footfall)+" 人次/天"},
  {name:"有效消费客流",use:"参与结算",get:e=>e.effective,show:e=>fmt(e.effective)+" 人/天"},
  {name:"租金水平",use:"参与结算",get:e=>e.s.rent,show:e=>"¥"+fmt(e.s.rent)+"/月"},
  {name:"消费能力",use:"参与结算",get:e=>siteProfile(e.s).spend,show:e=>"指数 "+siteProfile(e.s).spend.toFixed(2)},
  {name:"直接竞品",use:"参与结算",get:e=>market(e.s).filter(r=>r.type===e.k&&r.d<=300).length,show:(e,v)=>"300 米内 "+v+" 家"},
  {name:"替代竞品",use:"参与结算",get:e=>market(e.s).filter(r=>substitutes[e.k].includes(r.type)&&r.d<=300).length,show:(e,v)=>"300 米内 "+v+" 家"},
  {name:"历史闭店频率",use:"仅供参考",get:e=>siteProfile(e.s).changes,show:(e,v)=>"五年换店 "+v+" 次"},
  {name:"空置铺位",use:"仅供参考",get:e=>e.s.h[4]?0:1,show:(e,v)=>v?"目前空置":"有店在营"},
  {name:"交通便利性",use:"参与结算",get:e=>siteProfile(e.s).access,show:(e,v)=>"指数 "+v.toFixed(2)},
  {name:"客群适配度",use:"参与结算",get:e=>e.fit,show:(e,v)=>"指数 "+v.toFixed(2)},
  {name:"商业风险",use:"由结算参数推算",get:e=>e.risk,show:(e,v)=>["较低","中等","偏高","很高"][Math.min(3,Math.floor(v*4))]},
  {name:"预计保本难度",use:"由结算参数推算",get:e=>1/Math.max(.05,e.coverage),show:(e,v)=>"保本 "+e.target+" 单，预计 "+expected(e)+" 单"}
];
const expected=e=>fmt(Math.min(e.demand,e.capacity));
const appetites=["求稳","都看看","敢赌"];
let scoutPrefs={k:1,b:2,risk:1};
const scoutPlan=()=>newPlan(focused,scoutPrefs.k,budgets[scoutPrefs.b]);
const assess=s=>({...evaluate(s,scoutPlan()),k:scoutPrefs.k});
let surveyKey="",survey=null;
function surveyAll(){
  if(surveyKey!==scoutPrefs.k+":"+scoutPrefs.b){surveyKey=scoutPrefs.k+":"+scoutPrefs.b;survey=all.map(assess)}
  return survey;
}
// ---- Ground paint -------------------------------------------------------
const paintCache=new Map();
function groundPaint(layer){
  const key=layer?layer+":"+scoutPrefs.k+":"+scoutPrefs.b:"zones";
  if(paintCache.has(key))return paintCache.get(key);
  const A=atlas(),up=layer?1:5,w=GW*up,h=GH*up;
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const x=c.getContext("2d"),img=x.createImageData(w,h),out=img.data;
  if(layer){
    const sum=new Float32Array(GW*GH),mass=new Float32Array(GW*GH),list=surveyAll(),get=layerList[layer].get;
    const v=list.map(get),sorted=[...v].sort((a,b)=>a-b),lo=sorted[Math.floor(v.length*.04)],hi=sorted[Math.floor(v.length*.96)];
    list.forEach((e,n)=>{
      const [px,py]=e.s.p,a=Math.floor((px-GX)/CELL),b=Math.floor((py-GY)/CELL);
      const value=Math.max(0,Math.min(1,(v[n]-lo)/(hi-lo||1)));
      for(let j=Math.max(0,b-3);j<=Math.min(GH-1,b+3);j++)for(let i=Math.max(0,a-3);i<=Math.min(GW-1,a+3);i++){
        const d=Math.hypot(GX+(i+.5)*CELL-px,GY+(j+.5)*CELL-py),k=Math.exp(-d*d/18000);
        sum[j*GW+i]+=k*value;mass[j*GW+i]+=k;
      }
    });
    const low=[244,226,184],high=[164,62,38];
    for(let q=0;q<sum.length;q++){
      if(mass[q]<.12)continue;
      const t=sum[q]/mass[q];
      for(let n=0;n<3;n++)out[q*4+n]=low[n]+(high[n]-low[n])*t;
      out[q*4+3]=Math.min(1,mass[q]*1.6)*(52+104*t);
    }
  }else{
    // Interpolate densities, then label, so borders curve with the kernel.
    const f=A.field.map((v,k)=>[v,A.scale[k]]),at=(v,u,t)=>{
      const i=Math.max(0,Math.min(GW-2,Math.floor(u))),j=Math.max(0,Math.min(GH-2,Math.floor(t))),a=Math.max(0,Math.min(1,u-i)),b=Math.max(0,Math.min(1,t-j)),q=j*GW+i;
      return (v[q]*(1-a)+v[q+1]*a)*(1-b)+(v[q+GW]*(1-a)+v[q+GW+1]*a)*b;
    };
    for(let y=0;y<h;y++)for(let z=0;z<w;z++){
      const u=(z+.5)/up-.5,t=(y+.5)/up-.5,land=at(A.built,u,t);
      if(land<.35)continue;
      let one=-1,two=-1,p=0,r=0;
      for(let k=0;k<6;k++){const v=at(f[k][0],u,t)/f[k][1];if(v>p){two=one;r=p;one=k;p=v}else if(v>r){two=k;r=v}}
      let kind=p<.42?QUIET:one,mix=null;
      // Overlapping functions share the ground as wide diagonal stripes.
      if(kind!==QUIET&&r>.55&&r>p*.72&&((z+y)%9)<4)mix=zones[two].color;
      const q=(y*w+z)*4,rgb=zones[kind].color.map((v,n)=>mix?v*.45+mix[n]*.55:v);
      out[q]=rgb[0];out[q+1]=rgb[1];out[q+2]=rgb[2];
      out[q+3]=Math.min(1,(land-.35)*2.4)*(kind===QUIET?44:68+30*Math.min(1,p-.4));
    }
  }
  x.putImageData(img,0,0);
  const result={c,size:CELL/up};
  if(paintCache.size>9)paintCache.delete([...paintCache.keys()].find(k=>k!=="zones"));
  paintCache.set(key,result);return result;
}
function drawGround(layer){
  const {c,size}=groundPaint(layer),[x,y]=project(GX,GY),k=unit*size;
  pen.save();pen.imageSmoothingEnabled=true;
  pen.transform(ca*k,sa*st*k,sa*k,-ca*st*k,x,y);
  pen.drawImage(c,0,0);pen.restore();
}
// ---- Entering and leaving -----------------------------------------------
function scoutCamera(s=focused){
  const z=Math.min(W/1750,H/1500)/base;
  return {x:s.p[0],y:s.p[1],a:.52,t:.98,z:Math.max(.34,z)};
}
function startScouting(ask=true){
  if(venture)leaveTrade();
  cancelFlight();stop();D.close();touring=false;story();$("#time").hidden=true;
  if(year!==4){year=4;updateTime()}
  if(M.hidden)reveal();
  scouting={home:focused,layer:0,pick:null,compare:[],ask,list:[],open:false};
  $("#scout").hidden=false;M.classList.add("scouting");
  for(const list of [marks,contextMarks,shopWaypoints]){for(const el of list.values())el.remove();list.clear()}
  $("#storeHit").hidden=$("#pointer").hidden=true;
  // The first half of the climb still shows the detailed street.
  prepare();renderScout();
  animate(scoutCamera(),1700);
}
function endScouting(){
  if(!scouting)return;
  scouting=null;$("#scout").hidden=true;M.classList.remove("scouting");
  for(const [k,el] of scoutMarks){el.remove();scoutMarks.delete(k)}
  paintYear=-1;
}
function descend(s,after){
  const go=()=>{endScouting();after()};
  animate({x:s.p[0],y:s.p[1],a:Math.PI/6,t:.7,z:landing},900,go,k=>k*k);
}
const landing=2.9, settle=k=>1-(1-k)*(1-k);
// 0 at street level, 1 once the camera has cleared the roofs.
const altitude=()=>Math.max(0,Math.min(1,(3-view.z)/1.9));
function scoutMiddle(){
  const top=tiny()?100:70,foot=$("#scoutBar").offsetHeight+24;
  return Math.max(.3,Math.min(.6,(top+H-foot)/2/H));
}
function backToShop(walk=false){
  const scouting0=scouting.home,s=walk&&scouting.pick?scouting.pick.s:scouting0;
  descend(s,()=>{
    enter(s,year);
    if(walk&&s===scouting0){Object.assign(view,homeCam());walkTo(nearbySite());return}
    Object.assign(view,{x:s.p[0],y:s.p[1],a:Math.PI/6,t:.7,z:landing});
    animate(homeCam(),1000,null,settle);
  });
}
function openHere(){
  const s=scouting.pick.s,p=businesses.get(s.id),plan={...scoutPlan(),id:s.id,crew:scouting.pick.crew};
  descend(s,()=>{
    if(focused!==s){trail.push(focused);focused=s;region=s.r}
    beginTrade(s,p?null:plan);
    const target=tradeCamera();
    Object.assign(view,target,{z:landing,t:.7,a:Math.PI/6});draw();
    animate(target,1000,null,settle);
  });
}
function searchSites(){
  const c=scouting.home.p;
  scouting.ask=false;scouting.list=recommend(scoutPlan(),[c[0],c[1]]);
  scouting.pick=null;scouting.compare=[];
  if(!scouting.list.length)flash("这笔资金在附近付不起押金和设备，试试提高资金");
  renderScout();layout();
  const best=scouting.list[[0,0,1][scoutPrefs.risk]];
  if(best)frameSites(scouting.list.map(o=>o.s));
}
function frameSites(list){
  const xs=list.map(s=>s.p[0]),ys=list.map(s=>s.p[1]);
  const w=Math.max(900,Math.max(...xs)-Math.min(...xs)+700),h=Math.max(800,Math.max(...ys)-Math.min(...ys)+700);
  animate({x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2,z:Math.max(.3,Math.min(W/(w*1.25),H/(h*1.5))/base)},700);
}
function pickSite(s,move=true){
  const known=scouting.list.find(o=>o.s===s);
  scouting.ask=false;scouting.pick=known?{...known,k:scoutPrefs.k}:assess(s);scouting.open=false;
  scouting.near=nearFacilities(s);
  scouting.pick.quip=remark(siteFacts(scouting.pick),"site",s.id);
  renderScout();layout();
  if(move)animate({x:s.p[0],y:s.p[1]-(tiny()?170:90),z:Math.min(W/1250,H/1250)/base*(tiny()?1:1.15)},620);
}
function tapScout(x,y){
  let best=26,hit=null;
  for(const s of all){
    const [u,v]=project(s.p[0],s.p[1],2),d=Math.hypot(u-x,v-y)-(s.h[4]?0:5);
    if(d<best){best=d;hit=s}
  }
  if(hit)pickSite(hit,false);
}
// ---- Bar ----------------------------------------------------------------
const scoutButton=(a,label,cls="",extra="")=>btn("scout:"+a,label,cls,extra);
const pickList=(id,label,items,value)=>'<label>'+label+'<select id="'+id+'">'+items.map((t,i)=>'<option value="'+i+'"'+(i===value?" selected":"")+">"+t+"</option>").join("")+"</select></label>";
function renderScout(){
  const S=scouting,L=layerList[S.layer];
  $("#scoutTop").innerHTML=scoutButton("back",ic("back")+"回到门店")+scoutButton("street",ic("pin")+"街景漫步")+
    '<label class="layerPick">'+ic("layers")+'<select id="scoutLayer" aria-label="商业情报图层">'+
    layerList.map((l,i)=>'<option value="'+i+'"'+(i===S.layer?" selected":"")+">"+l.name+"</option>").join("")+"</select></label>";
  $("#scoutLayer").onchange=e=>{S.layer=+e.target.value;renderScout();layout()};
  $("#scoutKey").innerHTML=S.layer?'<b>'+L.name+'</b><i class="ramp"></i><span>低 — 高</span><small>'+L.use+" · 模拟推断</small>":
    zones.map((z,i)=>'<span><i style="background:rgb('+z.color+')"></i>'+z.name+"</span>").join("")+"<small>由底图建筑名称推断，条纹表示功能重叠。灰色只代表信息不足，不等于没人。</small>";
  const setup='<div class="scoutSetup">'+pickList("scoutKind","想做什么",kinds,scoutPrefs.k)+
    pickList("scoutBudget","带多少钱",budgets.map(n=>n/10000+" 万"),scoutPrefs.b)+pickList("scoutRisk","风险偏好",appetites,scoutPrefs.risk);
  let html;
  if(S.ask)html=setup+scoutButton("find","帮我找铺","accent")+scoutButton("find","跳过，用默认","plain")+"</div>";
  else if(S.pick)html=pickPanel(S.pick);
  else html=setup+"</div>"+'<div class="scoutTrio">'+S.list.map((o,i)=>scoutButton("pick:"+o.s.id,
    "<b>"+"ABC"[i]+" · "+o.title+"</b><small>"+addr(o.s)+" · 月租 ¥"+fmt(o.s.rent)+"</small><small>"+o.why+" · 保本 "+o.target+" 单，预计 "+expected(o)+" 单</small>",
    i===[0,-1,1][scoutPrefs.risk]||scoutPrefs.risk===2&&i===2?"likely":"")).join("")+'</div><p class="hint">也可以直接点地图上的任何铺位。空心圆是空铺。</p>';
  $("#scoutBar").innerHTML=html+compareTable();
  for(const [id,key] of [["#scoutKind","k"],["#scoutBudget","b"],["#scoutRisk","risk"]]){
    const el=$(id);if(el)el.onchange=e=>{scoutPrefs[key]=+e.target.value;if(!S.ask){if(key==="risk")renderScout();else searchSites()}};
  }
}
function pickPanel(e){
  const o=siteProfile(e.s),z=zones[o.zone],own=businesses.get(e.s.id),S=scouting,n=S.list.findIndex(x=>x.s===e.s);
  const cell=(a,b,c="")=>"<div><small>"+a+'</small><b class="'+c+'">'+b+"</b></div>";
  const chain=[["路过",e.footfall],["有效需求",e.effective],["分流后",e.effective*e.share],["预计进店",e.demand]];
  return '<div class="pickHead"><div><b>'+(n<0?"":"ABC"[n]+" · "+e.title+"　")+addr(e.s)+'</b><small>'+z.name+(o.also>=0?" / "+zones[o.also].name:"")+
    " · 主要客群"+zones[strongest(e.s)].crowd+" · "+(e.s.h[4]?"现有 "+e.s.h[4].name+"（模拟可接手）":"空铺")+"</small></div>"+scoutButton("clear",ic("close"),"round",'aria-label="收起铺位"')+"</div>"+
    '<div class="pickStats">'+cell("月租","¥"+fmt(e.s.rent))+cell("有效客流",fmt(e.effective)+" 人")+cell("保本",e.target+" 单/天")+
    cell("预计",expected(e)+" 单/天",e.coverage<1?"loss":"gain")+cell("竞品分流",Math.round(100*(1-e.share))+"%")+cell("经营风险",layerList[11].show(e,e.risk),e.risk>.5?"loss":"")+"</div>"+
    (S.layer?'<p class="hint">'+layerList[S.layer].name+"："+layerList[S.layer].show(e,layerList[S.layer].get(e))+"</p>":"")+
    '<p class="quip">'+safe(e.quip)+"</p>"+
    (S.open?'<div class="pickMore"><div class="years5">'+years.map(t=>"<span><small>"+Y(t)+"</small>"+(e.s.h[t]?.name||"空铺")+"</span>").join("")+"</div>"+
      "<p>"+chain.map(([a,b])=>a+" "+fmt(b)).join(" → ")+"。接单上限 "+e.capacity+" 单（"+e.crew+" 名雇员）。"+(e.initial<0?"资金还差 ¥"+fmt(-e.initial):"开业后剩 ¥"+fmt(e.initial))+"。</p><p>500 米内："+
      (S.near.slice(0,6).map(f=>safe(f.name)+" "+f.d+" 米").join("、")||"底图没有可识别的设施")+"。历史换店 "+o.changes+" 次，只是风险信号，不能证明这里开不成店。以上均为模拟推断，按平日均值估算，不含天气和突发事件。</p></div>":"")+
    '<div class="pickActs">'+scoutButton("compare",S.compare.some(c=>c.s===e.s)?"移出对比":"加入对比")+scoutButton("history",S.open?"收起详情":"查看历史店铺")+
    scoutButton("open",ic("shop")+(own?"回到我的店":"在这里开店"),"accent")+"</div>";
}
function compareTable(){
  const c=scouting.compare;
  if(c.length<2)return c.length?'<p class="hint">已加入 '+addr(c[0].s)+"，再选一个就能对比，最多 3 个。</p>":"";
  const rows=[["月租",e=>"¥"+fmt(e.s.rent),e=>-e.s.rent],["有效客流",e=>fmt(e.effective),e=>e.effective],["保本 / 预计",e=>e.target+" / "+expected(e),e=>e.coverage],
    ["竞品分流",e=>Math.round(100*(1-e.share))+"%",e=>e.share],["风险",e=>layerList[11].show(e,e.risk),e=>-e.risk],["五年换店",e=>siteProfile(e.s).changes+" 次",()=>0]];
  return '<table class="versus"><tr><th></th>'+c.map(e=>"<th>"+scoutButton("pick:"+e.s.id,addr(e.s))+"</th>").join("")+"</tr>"+rows.map(([t,f,g])=>{
    const best=Math.max(...c.map(g)),flat=c.every(e=>g(e)===best);
    return "<tr><td>"+t+"</td>"+c.map(e=>'<td class="'+(!flat&&g(e)===best?"gain":"")+'">'+f(e)+"</td>").join("")+"</tr>"}).join("")+"</table>";
}
function scoutAction(a,x){
  const S=scouting;
  if(a==="start")return startScouting(!scoutPrefs.used);
  if(!S)return;
  if(a==="find"){scoutPrefs.used=true;return searchSites()}
  if(a==="back")return backToShop();
  if(a==="street")return backToShop(true);
  if(a==="pick")return pickSite(byId(+x));
  if(!S.pick)return;
  if(a==="open")return openHere();
  if(a==="clear"){S.pick=null;S.near=null;if(!S.list.length)return searchSites()}
  if(a==="history")S.open=!S.open;
  if(a==="compare"){
    const i=S.compare.findIndex(c=>c.s===S.pick.s);
    if(i>=0)S.compare.splice(i,1);
    else if(S.compare.length>2)return flash("最多同时对比 3 个铺位");
    else S.compare.push(S.pick);
  }
  renderScout();layout();
}
// ---- Marks on the map ---------------------------------------------------
const scoutMarks=new Map();
function ring(p,r,alpha){
  const [x,y]=project(p[0],p[1],.3);
  pen.beginPath();pen.ellipse(x,y,r*unit,r*unit*st,0,0,Math.PI*2);
  pen.strokeStyle="rgba(150,54,34,"+alpha+")";pen.lineWidth=1.6;pen.setLineDash([6,5]);pen.stroke();pen.setLineDash([]);
  if(r*unit*st>26){pen.font="600 11px system-ui";pen.textAlign="center";pen.fillStyle="#7c3524";
    pen.strokeStyle="#fffaf0";pen.lineWidth=3;pen.strokeText(r+" 米",x,y-r*unit*st-4);pen.fillText(r+" 米",x,y-r*unit*st-4)}
}
function spot(x,y,r,fill,stroke){
  pen.beginPath();pen.arc(x,y,r,0,Math.PI*2);
  if(fill){pen.fillStyle=fill;pen.fill()}
  pen.strokeStyle=stroke;pen.lineWidth=1.5;pen.stroke();
}
function scoutLayout(){
  const S=scouting,pick=S.pick,k=scoutPrefs.k;
  M.style.setProperty("--bar",$("#scoutBar").offsetHeight+"px");
  const lift=altitude();
  if(lift<=.02)return;
  pen.globalAlpha=lift;
  drawGround(S.layer);
  // Main roads stay readable above the paint.
  pen.strokeStyle="rgba(255,252,243,.62)";pen.lineCap="round";
  for(const [a,b,c,d,r] of roads){
    if(r<13)continue;
    const [x,y]=project(a,b,.3),[u,v]=project(c,d,.3);
    if(Math.max(x,u)<0||Math.min(x,u)>W||Math.max(y,v)<0||Math.min(y,v)>H)continue;
    pen.lineWidth=Math.max(1,Math.min(8,r*unit*.42));pen.beginPath();pen.moveTo(x,y);pen.lineTo(u,v);pen.stroke();
  }
  pen.lineCap="butt";
  const seen=(x,y)=>x>-20&&x<W+20&&y>-20&&y<H+20;
  const big=unit>.75?1:.7;
  let shown=0;
  for(const s of all){
    const type=s.h[4]?.type,direct=type===k,swap=substitutes[k].includes(type);
    const d=pick?distance(s,...pick.s.p):0;
    if(type!=null&&(!(direct||swap&&pick)||pick&&d>500))continue;
    if(type==null&&S.layer!==0&&S.layer!==8&&pick&&d>500)continue;
    const [x,y]=project(s.p[0],s.p[1],2);
    if(!seen(x,y)||++shown>700)continue;
    if(type==null)spot(x,y,3.4*big,"#fffdf3","#59645b");
    else spot(x,y,(direct?4.4:3.3)*big,direct?"#a53a26":"#d39a5c",pick?"#fffaf0":"#fffaf0aa");
  }
  for(const p of businesses.values()){const s=byId(p.id),[x,y]=project(s.p[0],s.p[1],2);if(seen(x,y))spot(x,y,6,inks[p.color],"#fff8e4")}
  const want=[],[hx,hy]=[S.home.p[0],S.home.p[1]];
  if(pick){
    for(const r of [100,300,500])ring(pick.s.p,r,.85-r/900);
    const [x,y]=project(pick.s.p[0],pick.s.p[1],2);
    spot(x,y,9,"#ad4227","#fffaf0");
    want.push({key:"pick",p:pick.s.p,cls:"site on",html:addr(pick.s),a:"scout:pick:"+pick.s.id});
    const kindsSeen=new Map(),cap=tiny()?3:6;
    for(const f of S.near){
      const n=kindsSeen.get(f.kind)||0;
      if(n>1||want.length>cap)continue;
      kindsSeen.set(f.kind,n+1);
      const [u,v]=project(f.p[0],f.p[1],2);
      if(!seen(u,v))continue;
      // Thicker lines come from facilities that feed this category more.
      pen.beginPath();pen.moveTo(u,v);pen.quadraticCurveTo((u+x)/2,(v+y)/2-24,x,y);
      pen.strokeStyle="rgba("+zones[f.kind].color+",.9)";pen.lineWidth=1+2.6*taste[k][f.kind];pen.stroke();
      want.push({key:"f"+f.name,p:f.p,cls:"facility",html:ic(["office","homes","campus","retail","ticket","rail"][f.kind])+"<span>"+safe(f.name)+"</span><small>"+f.d+" m</small>"});
    }
  }else S.list.forEach((o,i)=>want.push({key:"c"+i,p:o.s.p,cls:"site",html:"<b>"+"ABC"[i]+"</b>"+o.title,a:"scout:pick:"+o.s.id}));
  if(!pick||distance(S.home,...pick.s.p)>60)want.push({key:"home",p:S.home.p,cls:"home",html:ic("pin")+"出发的门店",a:"scout:back"});
  const boxes=[];
  for(const id of ["#scoutTop","#scoutBar","#scoutKey","#controls","#orient","header .place","header .brand",".actions"]){
    const el=$(id);if(!el||el.hidden)continue;const r=el.getBoundingClientRect();boxes.push([r.left-4,r.top-4,r.right+4,r.bottom+4]);
  }
  const keep=new Set();
  for(const o of want){
    let el=scoutMarks.get(o.key);
    if(!el){el=document.createElement("button");el.className="scoutMark";$("#markers").append(el);scoutMarks.set(o.key,el)}
    if(el.dataset.html!==o.html){el.dataset.html=o.html;el.innerHTML=o.html}
    el.className="scoutMark "+o.cls;el.dataset.a=o.a||"scout:none";
    const [x,y]=project(o.p[0],o.p[1],2),u=el.offsetWidth/2+3,v=el.offsetHeight/2+3;
    let top=null;
    for(const off of [-v-9,v+9,-v*3-8,v*3+8]){
      const q=y+off;
      if(x-u<0||x+u>W||q<v||q>H-v||boxes.some(([a,b,c,d])=>x+u>a&&x-u<c&&q+v>b&&q-v<d))continue;
      top=q;break;
    }
    if(top==null)continue;
    boxes.push([x-u,top-v,x+u,top+v]);keep.add(o.key);
    el.style.left=x+"px";el.style.top=top+"px";
  }
  for(const [key,el] of scoutMarks)if(!keep.has(key)){el.remove();scoutMarks.delete(key)}
}
