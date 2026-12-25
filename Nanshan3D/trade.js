// Map controls and live preview share the actual focused site's projected anchor.
const tradeButton=(action,label,cls="",extra="")=>btn("business:"+action,label,cls,extra);
const yuan=n=>(n<0?"−":"")+"¥"+fmt(Math.abs(n));
const signed=n=>(n<0?"−":"+")+"¥"+fmt(Math.abs(n));
const reducedMotion=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
let guestTime=3200,guestFrame=0;
function updateShopLink(){
  const el=$("#myShops");
  el.hidden=!businesses.size;
  el.innerHTML=ic("shop")+"<span>我的店</span>"+businesses.size;
  el.setAttribute("aria-label","我的店 "+businesses.size);
  $("#shopList").hidden=true;
}
function showShopList(){
  const list=$("#shopList");
  list.hidden=!list.hidden;
  if(list.hidden)return;
  list.innerHTML=[...businesses.values()].reverse().map(p=>btn("manage:"+p.id,
    '<i style="background:'+inks[p.color]+'">'+ic("shop")+'</i><span>'+safe(p.name)+
    '<small>'+addr(byId(p.id))+" · "+(p.closed?"已闭店":p.running?"营业中":p.cash<0?"资金不足":"已暂停")+
    "</small></span>"+ic("right"),"item")).join("");
}
function leaveTrade(){
  if(!venture)return;
  if(forecast){forecast.token.cancelled=true;forecast=null;filmOff()}
  shutter=1;
  cancelAnimationFrame(opening);opening=0;shopScale=1;
  cancelAnimationFrame(guestFrame);guestFrame=0;
  rivalFocus=null;$("#rivalLayer")?.remove();venture=null;preview=false;staffMenu=false;
  $("#trade").hidden=true;
  $("#tradePin").replaceChildren();
  $("#tradePin").classList.remove("arriving");
  $("#tradeBar").replaceChildren();
  M.classList.remove("trading","planning");
  paintYear=-1;
}
function returnToStreet(){
  cancelFlight();leaveTrade();prepare();
  Object.assign(view,homeCam());renderMap();draw();
}
function beginTrade(site,plan,retry=false){
  cancelFlight();endScouting();leaveTrade();stop();
  if(focused!==site){trail=[];compared=3;year=4;cat=-1}
  focused=site;region=site.r;touring=false;
  $("#time").hidden=true;$("#story").hidden=true;
  reveal();
  preview=retry||!businesses.has(site.id);
  venture=(!retry&&businesses.get(site.id)) || (Array.isArray(plan)?newPlan(site,plan[0],budgets[plan[1]],plan[2]):plan||newPlan(site));
  $("#trade").hidden=false;
  M.classList.add("trading");M.classList.toggle("planning",preview);
  $("#tradeNav").innerHTML=tradeButton("back",ic("back")+"回街区")+
    '<span><i></i>模拟经营</span>';
  $("#trade").insertAdjacentHTML("beforeend",'<div id="rivalLayer"></div>');
  if(preview)renderPlanner();
  else renderLedger();
  updateTradePin();prepare();Object.assign(view,tradeCamera());
  paintYear=-1;renderMap();draw();scheduleTrades();
}
function tradeBounds(){
  const wide=H<=500;
  const top=(wide?63:W<670?103:72)+(tickerOn()?30:0);
  const start=top+$("#tradePin").offsetHeight+12;
  const end=wide?H-4:H-$("#tradeBar").offsetHeight-(W<760?28:36);
  const zoom=Math.min((W*(wide ? .5 : 1)-52)/43,Math.max(2.1,(end-start)/35),11.7);
  return {top,start,end,zoom};
}
function tradeCenter(){
  const {start,end,zoom}=tradeBounds();
  return (start+end+zoom*6)*.5;
}
function tradeCamera(){
  const {zoom}=tradeBounds();
  return {x:focused.p[0],y:focused.p[1],a:.38,t:.51,z:zoom/base};
}
function positionTrade(x,y,boxes){
  const pin=$("#tradePin");
  const w=pin.offsetWidth/2,h=pin.offsetHeight;
  const onMap=x>=0&&x<=W&&y>=-h&&y<H;
  pin.style.visibility=onMap?"visible":"hidden";
  const left=Math.max(w+5,Math.min(W-w-5,x));
  const bottom=Math.max(h+tradeBounds().top,Math.min(H-15,y-9));
  pin.style.left=left+"px";pin.style.top=bottom+"px";
  if(onMap)boxes.push([left-w-6,bottom-h-6,left+w+6,bottom+5]);
  for(const sel of ["#tradeNav","#tradeBar"]){
    const r=$(sel).getBoundingClientRect();
    boxes.push([r.left-6,r.top-6,r.right+6,r.bottom+6]);
  }
}
function updateTradePin(){
  const p=venture, pin=$("#tradePin");
  const state=forecast?.phase==="film"?"推演 第 "+p.day+" 天":forecast?.phase==="result"?"推演结果":p.closed?"已闭店":preview?"招牌预览":p.cash<0?"周转不足":p.running?"营业中":"已暂停";
  let actions="";
  if(forecast)actions="";
  else if(p.closed)actions='<div class="tradeActions">'+tradeButton("retry","原址重开","accent")+tradeButton("report","商业尸检")+'</div>';
  else if(!preview){
    if(staffMenu){
      const extra=shopBudget({...p,crew:p.crew+1},focused.rent).capacity-shopBudget(p,focused.rent).capacity;
      actions='<div class="crewLine">'+(p.crew===maxCrew?"已满员":"每人 ¥5,500 / 月 · 每天多接 "+extra+" 单")+'</div>'+
        '<div class="tradeActions">'+tradeButton("crew","返回")+
        (p.crew?tradeButton("release","减 1 人"):"")+
        (p.crew<maxCrew?tradeButton("hire","确认招工","accent"):"")+'</div>';
    }else{
      actions='<div class="tradeActions">'+
        (p.cash<0?tradeButton("fund","补入 ¥10,000","accent"):
        tradeButton("toggle",ic(p.running?"pause":"play",true)+(p.running?"暂停经营":"继续经营"),"accent"))+
        tradeButton("crew",ic("plus")+(p.crew===maxCrew?"排班":"招工"))+'</div>';
    }
  }
  const key=[preview,forecast?forecast.phase:state,p.crew,staffMenu].join("-");
  // Keep buttons stable when a day settles or the name changes mid-composition.
  if(pin.dataset.layout!==key||!pin.firstChild){
    pin.dataset.layout=key;
    pin.innerHTML=actions+'<div class="signboard"><i></i><b></b><span></span></div>';
  }
  const sign=pin.querySelector(".signboard");
  sign.querySelector("i").textContent=tradeTypes[p.k][2];
  sign.querySelector("b").textContent=p.name.trim()||"未题名";
  sign.querySelector("span").textContent=(p.kind.trim()||"自定义")+" · "+state;
  pin.style.setProperty("--paint",inks[p.color]);

}
function renderPlanner(){
  const p=venture;
  const options=(items,current)=>items.map((v,i)=>'<option value="'+i+'" '+(i===current?"selected":"")+'>'+v+'</option>').join("");
  const field=(label,id,value,props)=>'<label>'+label+'<input id="'+id+'" value="'+safe(value)+'" '+props+'></label>';
  const bar=$("#tradeBar");
  bar.innerHTML='<form id="planner" autocomplete="off">'+
    '<div class="tradeFields"><label>经营品类<select id="tradeKind">'+options(tradeTypes.map(t=>t[0]),p.k)+'</select></label>'+
    field("自定品类","customKind",p.kind,'maxlength="10" placeholder="如 饺子馆"')+
    field("店名","tradeName",p.name,'maxlength="16" placeholder="写下店名"')+
    '<label>启动预算<select id="tradeBudget">'+options(budgets.map(n=>n/10000+" 万元"),budgets.indexOf(p.budget))+'</select></label>'+
    '<div class="paintLabel">门面颜色<div class="paints">'+inks.map((c,i)=>tradeButton("paint:"+i,"","","type=button aria-label="+["朱红","松绿","栗棕","梅红","草绿","靛蓝"][i]+' style="--ink-tone:'+c+'"')).join("")+'</div></div></div>'+
    '<div class="riskPlan"><select aria-label="经营模式" id="deal">'+options(deals.map(d=>d.name),0)+'</select><span id="dealNote"></span></div>'+
    '<div class="tradeCosts">'+field("客单价 ¥","tradePrice",p.price,'type="number" min="1" max="9999"')+
    field("单均成本 ¥","tradeCost",p.materials,'type="number" min="0" max="9998"')+
    '<div id="estimate"></div><button type="submit" id="launchShop">'+ic("shop")+'挂牌开业</button></div></form>';
  $("#customKind").parentElement.hidden=p.k!==customType;
  $("#planner").oninput=e=>{
    if(e.target.id==="tradeKind"){
      const k=+e.target.value;
      const next=newPlan(focused,k,p.budget,p.crew);
      if(p.name!==tradeTypes[p.k][1])next.name=p.name;
      Object.assign(p,next);
      $("#tradeName").value=p.name;
      $("#customKind").value=p.kind;$("#customKind").parentElement.hidden=k!==customType;
      $("#tradePrice").value=p.price;$("#tradeCost").value=p.materials;
      paintYear=-1;
    }
    p.deal=+$("#deal").value;
    p.name=$("#tradeName").value;
    if(p.k===customType)p.kind=$("#customKind").value;
    p.price=$("#tradePrice").valueAsNumber;p.materials=$("#tradeCost").valueAsNumber;
    p.budget=budgets[+$("#tradeBudget").value];
    updateEstimate();updateTradePin();
    if(e.target.id==="tradeKind"){prepare();Object.assign(view,tradeCamera());draw()}
    else layout();
  };
  $("#planner").onsubmit=e=>{e.preventDefault();tradeAction("open")};
  updateEstimate();
}
function updateEstimate(){
  const p=venture, {initial,equipment,target,capacity}=shopBudget(p,focused.rent);
  const issue=planIssue(p,focused.rent);
  $("#dealNote").textContent=marketNote(p);
  $("#launchShop").disabled=!!issue;
  $("#estimate").innerHTML='<span>月租 ¥'+fmt(focused.rent)+' · 装修设备 ¥'+fmt(equipment)+
    ' · 押二'+(p.crew?" · 雇员 "+p.crew+" 人":"")+'</span><b class="'+(issue||target>capacity?"loss":"")+'">'+
    (issue||'余 ¥'+fmt(initial)+' · 保本 '+target+' 单/天'+(target>capacity?'，建议招工':''))+'</b>';
  $$(".paints button").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===p.color)));
}
function renderLedger(){
  $("#tradeBar").innerHTML='<div class="tradeNews"><span id="dailyEvent"></span><span id="tradeRate"></span></div>'+
    '<div class="riskTools">'+tradeButton("look","周边竞品")+'<span id="impact"></span><select id="strategy" aria-label="应对策略"><option>照常经营</option><option>维护熟客 · ¥65/天</option><option>全场九折</option><option>投放推广 · ¥180/天</option><option>日常检修 · ¥45/天</option></select></div>'+
    '<p id="tradeQuip" hidden></p><div id="aftermath" hidden></div>'+
    '<div class="ledger"><div id="tradeStats"></div><div class="ledgerActions">'+tradeButton("forecast",ic("forward",true)+"推演","accent")+tradeButton("speed","1×")+
    tradeButton("detail",ic("chart")+"账本","","aria-expanded=false")+'</div></div>'+
    '<div id="tradeDetail" hidden></div><div class="dayTrack"><div id="dayFill"></div></div>';
  $("#strategy").selectedIndex=venture.strategy||0;
  $("#strategy").onchange=e=>{decide(venture,"strategy",e.target.selectedIndex);flash("新策略从下个营业日生效");saveTrades();updateTradeBar();layout()};
  updateTradeBar();
}
function updateTradeBar(){
  const p=venture,r=p.last;
  const {capacity,fixed,target,utilities}=shopBudget(p,focused.rent);
  $("#strategy").disabled=!!p.closed;
  $('[data-a="business:speed"]').disabled=!!p.closed;
  const rivals=rivalsAt(p,focused,p.day);
  $('[data-a="business:look"]').textContent="竞品 "+rivals.length+" 家 ›";
  const change=competition(100,rivals);
  $("#impact").textContent="预计分流 "+(100-change.demand)+"% · 今日少接 "+(r?.lostOrders??0)+" 单";
  const stat=(label,value,cls="")=>'<div><small>'+label+'</small><b class="'+cls+'">'+value+'</b></div>';
  $('[data-a="business:forecast"]').hidden=!!p.closed;
  $("#tradeQuip").hidden=!p.quip&&!p.closed;
  $("#tradeQuip").textContent=p.closed?makeCard(p).quip:p.quip||"";
  $("#aftermath").hidden=!p.closed;
  if(p.closed)$("#aftermath").innerHTML=tradeButton("whatif","如果当初…","accent")+tradeButton("keep",hasCard(p)?"看纪念册":"保存纪念卡")+tradeButton("elsewhere","换个位置重新经营");
  $("#tradeStats").innerHTML=stat("营业日","第 "+p.day+" 天")+stat("接单 / 上限",(r?.served??0)+" / "+(Number.isSafeInteger(r?.capacity)?r.capacity:capacity))+
    stat("今日净流入",r?signed(r.net):"—",r?.net<0?"loss":"gain")+
    stat("可用现金",yuan(p.cash),p.cash<0?"loss":"")+stat("雇员",p.crew+" 人");
  $("#dailyEvent").textContent=p.closed?"第 "+p.day+" 天闭店 · "+(p.cash<0?"现金缺口 ¥"+fmt(-p.cash):"主动止损")+" · "+(r?.event||"未营业"):p.cash<0?"现金不足 · 可借 ¥10,000，仅一次 · "+r.event:
    !r?"新招牌挂好了，等第一位客人上门":r.event+(r.demand>r.served?" · 未接 "+(r.demand-r.served)+" 单":" · 接下了全部订单");
  $("#tradeRate").textContent=p.running?(6/p.speed)+" 秒 / 天":"已暂停";
  $('[data-a="business:speed"]').textContent=p.speed+"×";
  $("#dayFill").style.transform="scaleX("+(dayProgress.get(p.id)||0)/6000+")";
  $("#tradeDetail").innerHTML='<p>今日营收 ¥'+fmt(r?.revenue||0)+' − 原料 ¥'+fmt((r?.served||0)*p.materials)+
    ' − 其他支出 ¥'+fmt(r?.expense||0)+'　·　累计 '+fmt(p.orders)+' 单，净利 '+signed(p.net)+'</p>'+
    '<p>月租 ¥'+fmt(focused.rent)+' ＋ 人工 ¥'+fmt(p.crew*pay)+' ＋ 杂费 ¥'+fmt(utilities)+' ＝ ¥'+fmt(fixed)+
    '，按 26 个营业日分摊。客单 ¥'+p.price+'，成本 ¥'+p.materials+'，每天 '+target+' 单保本（常价，未计突发支出及营销）。上限 '+capacity+' 单/天。</p>'+
    chainText(r)+riskSummary(p,r)+'<p>已借入 ¥'+fmt(p.topups)+' （月息 1.5%）· 未计店主工资、税费及开店投入。全部为模拟，客流由底图推断。</p>'+
    (p.closed?"":tradeButton("report","阶段复盘","minor")+tradeButton("whatif","如果当初…","minor"))+(undoOf(p.id)?tradeButton("undo","恢复到推演前","minor"):"");
}
function tradeAction(action,index){
  if(!venture)return;
  if(action==="back")return returnToStreet();
  if(action==="rival"||action==="look")return inspectRival(+index);
  if(action==="retry"&&venture.closed)return beginTrade(focused,null,true);
  if(["report","whatif","keep","elsewhere","epilogue"].includes(action))return reviewAction(action);
  if(forecast||action==="forecast")return forecastAction(action,index);
  if(action==="undo")return undoForecast();
  if(venture.closed&&action!=="detail")return;
  const p=venture;
  if(preview){
    if(action==="paint"){
      p.color=+index;updateEstimate();updateTradePin();paintYear=-1;draw();
    }
    if(action!=="open"||planIssue(p,focused.rent))return;
    venture=startTrading(p,focused);takeAddress(p.id);
    const former=businesses.get(p.id);
    if(former?.closed)venture.past=[{name:former.name,day:former.day,net:former.net},...(former.past||[])].slice(0,12);
    venture.origin=originOf(venture);
    venture.quip=remark(shopFacts(venture,focused),"open",venture.id,venture.said);
    dropUndo(p.id);dayProgress.delete(p.id);
    businesses.set(p.id,venture);preview=false;
    M.classList.remove("planning");
    renderLedger();updateTradePin();
    header();panel();saveTrades();
    prepare();Object.assign(view,tradeCamera());paintYear=-1;
    animateOpening();scheduleTrades();
    publish({kind:"opened",scope:"mine",site:venture.id,mine:venture.name,day:0,k:venture.k});return;
  }
  switch(action){
    case "detail":{
      const detail=$("#tradeDetail");
      detail.hidden=!detail.hidden;
      $('[data-a="business:detail"]').setAttribute("aria-expanded",String(!detail.hidden));
      prepare();Object.assign(view,tradeCamera());draw();return;
    }
    case "retire":
      if(!confirm("结束这家店的经营？门店会落闸并保留账本，之后可以在原址重开。"))return;
      decide(p,"retire","主动止损");tradeQuip(p);staffMenu=false;closeUp();
      publish({kind:"closed",scope:"mine",site:p.id,mine:p.name,day:p.day,days:p.day,reason:"主动止损"});break;
    case "toggle":if(p.cash>=0)p.running=!p.running;break;
    case "crew":staffMenu=!staffMenu;break;
    case "hire":case "release":{
      const count=p.crew+(action==="hire"?1:-1);
      if(count<0||count>maxCrew)return;
      decide(p,"crew",count);staffMenu=false;paintYear=-1;
      break;
    }
    case "fund":if(decide(p,"fund",loanCap)&&p.closed){closeUp();publish({kind:"closed",scope:"mine",site:p.id,mine:p.name,day:p.day,days:p.day,reason:p.closeReason})}break;
    case "speed":p.speed=p.speed===1?3:1;break;
    default:return;
  }
  updateTradeBar();updateTradePin();
  if(["crew","hire","release"].includes(action)){
    prepare();Object.assign(view,tradeCamera());
  }
  if(action==="hire"||action==="release")tradePulse("上限 "+shopBudget(p,focused.rent).capacity+" 单/天");
  draw();saveTrades();scheduleTrades();
}
function tradePulse(value,lower=false){
  if(reducedMotion())return;
  const el=document.createElement("strong");
  el.className="tradePulse";
  el.textContent=typeof value==="string"?value:signed(value);
  if(value<0)el.classList.add("debit");
  if(lower)el.classList.add("lower");
  $("#tradePin").append(el);setTimeout(()=>el.remove(),1750);
}
function celebrate(){
  if(reducedMotion())return;
  const pin=$("#tradePin"),burst=document.createElement("div");
  burst.className="ribbons";
  for(let j=0;j<28;j++){
    const strip=document.createElement("i");
    const angle=j*2.4,r=48+rand(j)*118;
    strip.style.cssText="--dx:"+Math.cos(angle)*r+"px;--dy:"+(Math.sin(angle)*r*.62-10)+"px;--spin:"+j*85+"deg;background:"+[inks[venture.color],"#f8bc50","#fff4cc","#2b7768"][j%4];
    burst.append(strip);
  }
  pin.append(burst);setTimeout(()=>burst.remove(),1750);
}
function animateOpening(){
  if(reducedMotion()){draw();return}
  const start=performance.now(),pin=$("#tradePin");
  pin.classList.add("arriving");celebrate();
  function rise(t){
    const k=Math.min(1,Math.max(0,(t-start)/960));
    const u=k-1;
    liftShop(1+.96*(2.7*u*u*u+1.7*u*u));
    moveGuests(guestTime);
    if(k===1){
      opening=0;pin.classList.remove("arriving");draw();
    }else{draw(true);opening=requestAnimationFrame(rise)}
  }
  shopScale=.04;opening=requestAnimationFrame(rise);draw(true);
}

// Optional personal waypoints on the street. Suppress them during historical replay.
const shopWaypoints=new Map();
function placeShopLinks(boxes,noCover){
  const keep=new Set();
  if(!venture&&!touring&&$("#time").hidden&&cat<0&&year===4){
    for(const p of businesses.values()){
      const site=byId(p.id),here=site===focused;
      if(!here&&distance(site)>Math.min(280,W/unit*.6))continue;
      const [x,y]=here?project(site.p[0],site.p[1]-24,.4):
        project(site.p[0],site.p[1],topAt.get(site.p)??8);
      if(x<10||x>W-10||y<80||y>H-25)continue;
      let el=shopWaypoints.get(p.id);
      if(!el){
        el=document.createElement("button");
        el.dataset.a="manage:"+p.id;
        el.className="personalPin";
        el.style.setProperty("--paint",inks[p.color]);
        el.title="模拟经营 · "+addr(site)+" · "+p.name;
        el.innerHTML=ic("shop")+"<span>我的店 · "+safe(p.name)+"</span>";
        $("#markers").append(el);shopWaypoints.set(p.id,el);
      }
      const u=el.offsetWidth/2+4,v=el.offsetHeight/2+4;
      const cy=here?Math.max(y+v,noCover[3]+v):y-v;
      if(x<u||x>W-u||cy>H-v||boxes.some(([l,t,r,b])=>x+u>l&&x-u<r&&cy+v>t&&cy-v<b))continue;
      el.style.left=x+"px";el.style.top=cy+"px";
      boxes.push([x-u,cy-v,x+u,cy+v]);keep.add(p.id);
    }
  }
  for(const [id,el] of shopWaypoints)if(!keep.has(id)){el.remove();shopWaypoints.delete(id)}
}

// Competitors use the same projection as the shop. The bearing remains
// clickable when a competing address is outside the current viewport.
let rivalFocus=null;
function rivalPins(boxes){
  const layer=$("#rivalLayer");
  if(!layer)return;
  // Substitutes stay in the ledger on phones, where labels would hide the shop.
  const p=venture, list=rivalsAt(p,focused,p.day||0).filter(r=>r.direct||!tiny());
  const key=list.map(r=>r.id+":"+r.weight+(r.promo||"")).join("|");
  if(layer.dataset.key!==key){
    layer.dataset.key=key;
    layer.innerHTML=list.map(r=>tradeButton("rival:"+r.id,ic("shop")+"<span>"+(r.direct?safe(brandOf(p,r)):r.name)+
      "<small>"+(r.promo?"促销 ¥"+r.price+" · ":r.direct?r.name+" ":"")+r.d+" m · 分流 "+Math.round(r.weight*100)+"%</small></span>","rival"+(r.promo?" sale":""),'type="button"')).join("");
  }
  const bottom=$("#tradeBar").getBoundingClientRect().top;
  const edge=H<=500?W*.55:W;
  const slots=[];
  list.forEach((r,i)=>{
    const s=byId(r.id),el=layer.children[i];
    const [x,y]=project(...spotOf(s,topAt.get(s.p)||6));
    const w=el.offsetWidth/2+5,h=el.offsetHeight/2+4;
    let left=Math.max(w,Math.min(edge-w-42,x)),top;
    const lo=(H<=500?100:132)+(tickerOn()?30:0),hi=(H<=500?H:bottom)-h-6;
    // Prefer spots clear of the shop front, then any free spot.
    for(const taken of [[...boxes,...slots,...(heroBox?[heroBox]:[])],[...boxes,...slots]]){
     for(const a of [left,w+4,edge-w-50]){
      for(let j=0;j<16;j++){
        const b=Math.min(hi,Math.max(lo+h,y-h))+(j%2?-1:1)*Math.ceil(j/2)*h*2;
        if(b<lo||b>hi||taken.some(([l,t,u,v])=>a+w>l&&a-w<u&&b+h>t&&b-h<v))continue;
        left=a;top=b;break;
      }
      if(top!=null)break;
     }
     if(top!=null)break;
    }
    el.hidden=false;
    el.style.visibility=top==null?"hidden":"visible";
    if(top==null)return;
    slots.push([left-w,top-h,left+w,top+h]);
    el.style.left=left+"px";el.style.top=top+"px";
    el.classList.toggle("tracked",rivalFocus===r.id);
    pen.save();pen.strokeStyle="#a03528";pen.lineWidth=1.7;pen.setLineDash([4,4]);
    const length=Math.hypot(x-left,y-top)||1;
    pen.beginPath();pen.moveTo(left,top);
    pen.lineTo(left+(x-left)*Math.min(1,92/length),top+(y-top)*Math.min(1,92/length));pen.stroke();
    pen.fillStyle="#982f20";pen.beginPath();pen.arc(x,y,5,0,Math.PI*2);pen.fill();pen.restore();
  });
  boxes.push(...slots);
}
function inspectRival(id){
  const list=rivalsAt(venture,focused,venture.day||0);
  const r=list.find(o=>o.id===id)||list[0];
  if(!r)return flash("当前没有竞品");
  const s=byId(r.id);
  if(rivalFocus===r.id){rivalFocus=null;fit();return}
  rivalFocus=r.id;
  const z=Math.min(tradeCamera().z,Math.max(.85,Math.min(W*.62,H*.55)/(r.d*base)));
  animate({x:(s.p[0]+focused.p[0])/2,y:(s.p[1]+focused.p[1])/2,z,a:Math.atan2(s.p[1]-focused.p[1],s.p[0]-focused.p[0]),t:.8});
  flash((r.direct?"「"+brandOf(venture,r)+"」"+r.name:r.name)+(r.direct?" · 模拟客单 ¥":" · 顾客可能改去这里 · 模拟客单 ¥")+r.price+" · "+r.d+" 米 · 再点回店");
}
function marketNote(p){
  const d=contract(p),count=rivalsAt(p,focused,0).length;
  const e=evaluate(focused,{...p,price:p.price||tradeTypes[p.k][3]}),location=e.demand/Math.max(.2,e.share)/tradeTypes[p.k][8];
  const note=p.deal===2?"仅样板间 · 引流 5 天 · 第 2 天强制设备 ¥18,000":p.deal===1?"品牌引流假设 +18%":"无品牌引流";
  return "模拟客源 "+(location<.75?"偏弱":location<1.2?"一般":"较强")+" · 有效客流 "+fmt(e.effective)+" 人/天 · 竞品 "+count+" 家 · "+note+
    (d.entry?" · 首付 ¥"+fmt(d.entry)+" · 抽成 "+Math.round(d.fee*100)+"% · 进货加价 "+Math.round(d.supply*100)+"%":"");
}
function riskSummary(p,r){
  const list=rivalsAt(p,focused,p.day);
  const journal=p.journal||[];
  const burn=-journal.reduce((a,x)=>a+x.net,0)/Math.max(1,journal.length);
  const daysLeft=p.cash<0?"已断流":burn>0?"按近期净流出约可撑 "+Math.floor(p.cash/burn)+" 天":"近期未净流出";
  const past=(p.past||[]).filter(s=>s&&typeof s.name==="string").map(s=>"<div>旧招牌 · "+safe(s.name)+" · "+fmt(s.day)+" 天 · "+signed(s.net)+"</div>").join("");
  return (p.closed?"":tradeButton("retire","止损闭店","retire"))+past+'<p class="riskText">'+contract(p).name+" · "+daysLeft+" · "+list.length+" 家竞品"+
    (r?.potential!=null?" · 当日分流率 "+fmt(r.diversion??0)+"% · 原需求 "+r.potential+" → 分流后 "+r.demand+" · 实少接 "+r.lostOrders+" 单":"")+'</p>'+
    '<p>分摊 ¥'+fmt(r?.overhead??r?.expense??0)+' · 加盟及采购溢价 ¥'+fmt(r?.franchise||0)+' · 事件支出 ¥'+fmt(r?.loss||0)+' · 维护熟客 ¥'+fmt(r?.outreach||0)+'</p>'+
    '<div class="riskHistory">'+journal.map(j=>'<div>第 '+j.day+' 天　'+safe(j.event)+' · 分流 '+fmt(j.diverted||0)+' 单　'+signed(j.net)+'</div>').join("")+'</div>';
}
