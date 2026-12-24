// Virtual shops have their own clock. Never write to a site's history.
const tradeTypes = [
  // category, sample name, sign, ticket, materials, equipment, utilities, solo capacity, demand, colour
  ["茶饮","一口春茶","茶",16,6,50000,2200,88,105,0],
  ["咖啡","山风咖啡","啡",24,9,85000,2800,61,76,1],
  ["火锅","围炉小锅","锅",78,46,155000,6600,24,49,0],
  ["甜品","月白糖水","甜",19,8,65000,2700,75,93,3],
  ["面馆","一碗南山","面",23,10,68000,3600,63,89,0],
  ["烘焙","晴天面包","麦",28,12,95000,4200,58,74,2],
  ["粤式早茶","榕下茶楼","点",42,21,128000,5300,39,64,1],
  ["烧烤","南风夜串","串",56,29,88000,4700,31,55,0],
  ["轻食","青禾厨房","蔬",32,15,58000,2500,54,70,4],
  ["卤味","老街卤铺","卤",36,19,52000,2900,69,76,2],
  ["鲜花","一枝花房","花",65,34,38000,2100,29,38,3],
  ["书店","纸上南山","书",48,29,70000,1800,48,45,5],
  ["自定义","街角小铺","铺",30,12,60000,3000,52,69,5]
];
const inks = ["#ad402a","#116861","#985323","#9e4260","#4c713e","#335984"];
const customType=tradeTypes.length-1;
const pay=5500, maxCrew=3, seasonLength=26;
function newPlan(site,k=1,budget=250000,crew=0){
  const [kind,name,,price,materials,,,,,color]=tradeTypes[k];
  return {id:site.id,k,kind:k===customType?"":kind,name,price,materials,budget,crew,color};
}
function shopBudget(p,rent){
  const [, , , , ,equipment,utilities,solo]=tradeTypes[p.k];
  const fixed=rent+utilities+p.crew*pay;
  return {equipment,utilities,fixed,initial:p.budget-equipment-2*rent-contract(p).entry,
    capacity:Math.round(solo*(1+.62*p.crew)),
    target:Math.ceil(fixed/seasonLength/unitMargin(p))};
}
function planIssue(p,rent){
  if(!p.name.trim())return "请写下店名";
  if(!p.kind.trim())return "请填写自定义品类";
  if(![p.price,p.materials].every(Number.isInteger)||p.price<1||p.price>9999||
    p.materials<0||p.materials>=p.price)return "请填整数，客单价须高于成本，最高 9999 元";
  if(unitMargin(p)<=0)return "扣除加盟费用后单笔亏损";
  const {initial}=shopBudget(p,rent);
  return initial<0?"还差 "+fmt(-initial)+" 元，请提高预算":"";
}
// A year has twelve simulated months of 26 trading days.
const yearLength=12*seasonLength, loanCap=10000, loanRate=.015;
const copy=o=>JSON.parse(JSON.stringify(o));
function startTrading(p,site,now=new Date()){
  const {initial,equipment}=shopBudget(p,site.rent);
  return {...p,name:p.name.trim(),kind:p.kind.trim(),cash:initial,net:0,orders:0,day:0,
    running:true,speed:1,regulars:0,last:null,topups:0,seed:p.seed??site.id,
    opened:p.opened??now.toISOString().slice(0,10),
    startDay:p.startDay??Math.floor((now.getMonth()+(now.getDate()-1)/31)*seasonLength),
    capital:{equipment,deposit:2*site.rent,entry:contract(p).entry},
    log:[],events:[],decisions:[],said:[],street:[],rulesFrom:p.rulesFrom??0};
}
// What a replay needs: the opening state without its later history.
const originOf=p=>copy({...p,log:[],events:[],decisions:[],said:[],street:[],journal:[],past:[],origin:undefined});
// Every choice goes through here, by hand or by an automatic policy.
function decide(p,type,value,by="me"){
  if(p.closed)return false;
  if(type==="crew"){
    if(value<0||value>maxCrew||value===p.crew)return false;
    p.crew=value;
  }else if(type==="strategy"){
    if(value===(p.strategy||0))return false;
    p.strategy=value;
  }else if(type==="fund"){
    if(p.cash>=0||p.topups>=loanCap)return false;
    p.cash+=loanCap;p.topups+=loanCap;
    if(p.cash<0)shutDown(p,"补资后仍欠款");else p.running=true;
  }else if(type==="retire"){shutDown(p,value||"主动止损");p.retired=true}
  else if(type==="policy")p.policy=value;
  (p.decisions||=[]).push({day:p.day,type,value,by});
  return true;
}
function shutDown(p,reason){p.closed=true;p.running=false;p.closeReason=reason}
const deals=[
  {name:"自营",entry:0,fee:0,supply:0,lift:1},
  {name:"连锁加盟",entry:36000,fee:.05,supply:.06,lift:1.18},
  {name:"招商特惠",entry:9800,fee:.08,supply:.22,lift:1}
];
const contract=p=>Number.isInteger(p.deal)&&deals[p.deal]||deals[0];
function unitMargin(p){
  const d=contract(p);
  return p.price*(1-d.fee)-p.materials*(1+d.supply);
}
function exposure(site){
  return .62+.59*rand(site.id+130);
}
// Cache geographic candidates, never attach simulated events to historical tenants.
const marketCache=new Map();
const marketCells=new Map();
function market(site){
  if(marketCache.has(site.id))return marketCache.get(site.id);
  const near=[];
  if(typeof all!=="undefined"){
    if(!marketCells.size)for(const s of all){
      const k=Math.floor(s.p[0]/500)+":"+Math.floor(s.p[1]/500);
      if(!marketCells.has(k))marketCells.set(k,[]);marketCells.get(k).push(s);
    }
    const a=Math.floor(site.p[0]/500),b=Math.floor(site.p[1]/500);
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of marketCells.get((a+i)+":"+(b+j))||[]){
      const d=Math.round(Math.hypot(s.p[0]-site.p[0],s.p[1]-site.p[1]));
      if(s!==site&&d>=30&&d<=500)near.push({id:s.id,d,type:s.h[4]?.type});
    }
  }
  near.sort((a,b)=>a.d-b.d||a.id-b.id);
  marketCache.set(site.id,near);return near;
}
// Categories a customer may choose instead. They divert less than a twin.
const substitutes=[[1,3],[0,5],[7,6],[0,5],[8,9,6],[1,3],[4,2],[2,9],[4],[7,4],[],[1],[]];
function rivalSlots(p,site){
  const near=market(site);
  const direct=near.find(r=>r.type===p.k&&r.d<=250);
  const swaps=near.filter(r=>substitutes[p.k].includes(r.type)&&r.d<=250).slice(0,2);
  const others=near.filter(r=>r!==direct&&!swaps.includes(r));
  return {swaps,slots:[[direct,0,"街坊老店",.92,.19],[others[0],3+site.id%4,"折扣新店",.77,.32,130+site.id%70],
    [others.find(r=>r.d>=(others[0]?.d||0)+36),14+site.id%7,"连锁新店",.94,.32]]};
}
// Direct rivals run a five-day sale from time to time. The dates follow from
// the address alone, so a forecast, a replay and live play see the same ones.
// Shops from older saves keep the rules they were opened under until today.
const saleDays=5, saleCut=[.9,.82,.85];
function saleAt(p,r,start,day){
  if(!(day>p.rulesFrom))return false;
  const at=day-start-7-r.id%6;
  return at>=0&&at%(23+r.id%9)<saleDays;
}
function rivalsAt(p,site,day){
  if(p.lab?.noRivals)return [];
  const {swaps,slots}=rivalSlots(p,site);
  const list=slots.filter(([r,start,,,,end])=>r&&start<=day&&!(end<=day)).map(([r,start,name,usual,pull])=>{
    const promo=saleAt(p,r,start,day),price=promo?usual*saleCut[["街坊老店","折扣新店","连锁新店"].indexOf(name)]:usual;
    const relative=p.price*(p.strategy===2?.9:1)/(tradeTypes[p.k][3]*price);
    const weight=pull*Math.exp(-r.d/240)*Math.min(1.42,relative)*
      (start>0&&day-start<5?1.25:1)*(promo?1.12:1)*(p.strategy===1?.7:1);
    return {...r,name,start,direct:true,promo,price:Math.round(price*tradeTypes[p.k][3]),weight};
  });
  for(const r of swaps)list.push({...r,name:"替代 · "+tradeTypes[r.type][0],start:0,direct:false,
    price:tradeTypes[r.type][3],weight:.075*Math.exp(-r.d/240)*(p.strategy===1?.7:1)});
  return list;
}
// What changed between two consecutive days, for direct rivals only.
function streetChanges(was,now){
  const out=[],find=(list,r)=>list.find(x=>x.direct&&x.id===r.id),row=(kind,r)=>out.push({kind,rival:r.id,name:r.name,d:r.d,price:r.price});
  for(const r of now)if(r.direct){
    const old=find(was,r);
    if(!old)row("open",r);else if(r.promo&&!old.promo)row("promo",r);else if(!r.promo&&old.promo)row("promoEnd",r);
  }
  for(const r of was)if(r.direct&&!find(now,r))row("close",r);
  return out;
}
function competition(n,near){
  const share=near.reduce((a,b)=>a*(1-b.weight),1);
  return {share,demand:Math.round(n*share)};
}
// Each row defines a risk family. Individual incidents vary in duration and severity.
const riskFamilies=[
 ["场地",.48,900,4,"门前围挡|公交站迁走|天桥封闭|商场改入口|停车场停用|临街招牌被遮|门前道路积水|人行道开挖"],
 ["客群",.57,0,5,"写字楼搬迁|周边学校放假|园区居家办公|主力商户撤场|附近工地完工|社区入口改道|展会临时取消|游客团改线"],
 ["租约",.94,5800,1,"物业补收公摊|租金优惠到期补差|招牌位加收费用|空调费补缴|门前外摆撤除|物业追加清运费|公区维修分摊|装修复原索赔"],
 ["设备",.25,3500,2,"电路过载跳闸|空调压缩机故障|收银主机损坏|监控进水|卷帘门卡死|消防喷淋漏水|门店水管爆裂|后仓货架倒塌"],
 ["供货",.64,1500,3,"供应商断货|上游临时提价|采购起订量翻倍|到货批次不合格|物流延误|关键包装短缺|供应商拒退次品|预付款难追回"],
 ["库存",.83,2400,2,"备货过量报损|仓库返潮|库存账实不符|滞销品被迫清仓|运输挤压损坏|错订规格整批退货|过季库存积压|新品试销失败"],
 ["用工",.55,1700,3,"主力店员离职|临时工爽约|排班撞上高峰|新人连续出错|加班费集中补发|员工受伤停工|交接漏单|培训后集体跳槽"],
 ["口碑",.50,650,5,"排队过长引发差评|退款争议扩散|服务投诉|图片与实物不符|团购核销争议|熟客流失|卫生投诉|社交平台负面帖"],
 ["平台",.59,1200,3,"搜索排名下滑|同城广告竞价上涨|平台补贴取消|配送范围缩小|团购抽成上涨|优惠券叠加失控|线上门店误下架|平台活动结算扣款"],
 ["营销",.88,3100,2,"探店投放未转化|传单地址印错|开屏广告无效|联名活动取消|赠品预算超支|抽奖奖品超发|充值赠送过量|推广代理失联"],
 ["履约",.62,1100,2,"配送员短缺|错发订单集中退款|大客户临时撤单|订单系统重复接单|预订漏记|包装破损赔付|团单超时拒收|配送丢件"],
 ["管理",.81,2600,2,"收银交接短款|采购重复付款|盘点停业半天|账期坏账|标价录入错误|老客储值集中退款|对公订单拖欠|合作方突然撤资"],
 ["整改",.18,4800,3,"消防通道整改|门头拆改|排水管线整改|噪声扰民限时营业|用电增容施工|漏水殃及邻铺|广告物料返工|后仓违规搭建拆除"],
 ["天气",.38,400,2,"暴雨客流骤减|台风提前打烊|高温午市冷清|寒潮夜市缩短|大风刮坏雨棚|雷雨停电|暴晒损伤陈列|积水导致退单"],
 ["竞争",.55,0,4,"对街半价周|连锁品牌发券|同行复制爆款|隔壁店延长营业|同类店包揽团单|附近快闪店引流|竞品会员日|竞品免配送费"],
 ["餐饮",.27,3700,2,"冷柜故障整批报废|排烟管道堵塞|油烟投诉停厨|燃气检修停灶|核心厨师离职|备餐交叉污染报损|净水设备故障|食材冷链中断"],
 ["加盟",.68,6100,3,"总部强制门头换代|品牌联名摊派|指定设备返厂|总部提高进货门槛|培训改为收费|总部撤回驻店督导|总部指定仓缺货|品牌广告费追缴"]
];
const shocks=riskFamilies.flatMap(([group,factor,fee,span,items],g)=>
 items.split("|").map((event,i)=>({group,event,factor:Math.max(0,factor-(i%4)*.055),
 charge:Math.round(fee*(.73+((i*3+g)%8)*.09)),duration:Math.max(1,span-i%2)})));
// Events bound to an address. A replay at another address draws its own.
const localGroups=new Set(["场地","客群","租约","整改","竞争"]);
const applies=(p,x)=>(x.group!=="加盟"||p.deal>0)&&(x.group!=="餐饮"||p.k<10);
function incident(p,day){
  const seed=p.seed??p.id,period=9,block=Math.floor((day-5)/period),n=shocks.length;
  // The draw always runs over the full table, so changing one decision
  // does not reshuffle the shocks every other scenario would have met.
  let i=(Math.floor(rand(seed+720)*n)+block*37)%n;
  if(localGroups.has(shocks[i].group)&&seed!==p.id){
    const own=shocks.map((x,j)=>j).filter(j=>localGroups.has(shocks[j].group));
    i=own[Math.floor(rand(p.id*31+block*97)*own.length)];
  }
  while(!applies(p,shocks[i]))i=(i+41)%n;
  const delay=block===0?0:Math.floor(rand(seed+block*713)*4);
  return {...shocks[i],age:(day-5)%period-delay};
}
// Winter-peaking categories are positive. Year-round amplitude, assumed.
const seasonSwing=[-.12,.02,.2,-.14,.06,.03,.04,-.08,-.06,.05,.05,0,0];
function calendar(p,day){
  const at=((p.startDay||0)+day-1)%yearLength,month=Math.floor(at/seasonLength);
  return {month,season:["冬","冬","春","春","春","夏","夏","夏","秋","秋","秋","冬"][month],
    holiday:month===1||month===6||month===7,weekend:(day-1)%7>=5,
    warmth:-Math.cos(2*Math.PI*(at-15)/yearLength)};
}
// The only settlement routine. Live play, forecasts and replays all call it:
// footfall → target crowd → effective need → rivals → conversion → orders
// → revenue → gross margin → costs → cash.
function settleDay(p,site){
  if(!p.running||p.cash<0||p.closed)return;
  const {fixed,capacity}=shopBudget(p,site.rent), d=contract(p);
  const [,,,ticket,,,,,baseline]=tradeTypes[p.k];
  const day=++p.day, seed=((p.seed??p.id)+7)*10007+day*37;
  const {weekend,holiday,warmth}=calendar(p,day);
  const news=[],strategy=p.strategy||0;
  let flow=1,appeal=1,loss=0;
  if(day<=3){appeal=1.38-day*.1;news.push("开业热度递减")}
  if(p.deal===2&&day===2){
    loss+=18000;news.push("总部要求更换指定设备 −¥18,000");
    (p.events||=[]).push({day,group:"加盟",event:"总部要求更换指定设备",charge:18000,span:1});
  }
  if(p.deal===2&&day<6)appeal*=1.16;
  if(p.deal===2&&day===6)news.push("招商方停止引流，门店自行获客");
  if(day>=5&&!p.lab?.noEvents){
    const {age,event,factor:mult,charge,duration,group}=incident(p,day);
    // Daily upkeep softens failures the owner could have prevented.
    const care=strategy===4&&["设备","整改","库存","管理"].includes(group)?.55:1;
    const bill=age===0?Math.round(charge*care):0;
    if(age>=0&&age<duration){
      if(["场地","客群","天气"].includes(group))flow*=mult;else appeal*=mult;
      loss+=bill;
      if(age===0)(p.events||=[]).push({day,group,event,charge:bill,span:duration});
      news.push(group+" · "+event+(bill?" −¥"+fmt(bill):"")+(duration>1?" "+(age+1)+"/"+duration:""));
    }
  }
  if(rand(seed)<.14){flow*=.76;news.push("阵雨")}
  const rivals=rivalsAt(p,site,day);
  for(const r of rivals)if(r.start===day)news.unshift(r.d+" 米外"+r.name+"开张");
  // Changes on the street are part of the ledger, with their effect on demand.
  const was=rivalsAt(p,site,day-1),split=list=>Math.round(100*(1-competition(1,list).share));
  for(const c of streetChanges(was,rivals)){
    if(c.kind==="promo")news.push(c.d+" 米外"+c.name+"降到 ¥"+c.price);
    // Today's street, with only this rival as it was yesterday.
    const past=was.filter(r=>r.id===c.rival),rest=rivals.filter(r=>r.id!==c.rival);
    (p.street||=[]).push({day,...c,before:split([...rest,...past]),after:split(rivals)});
    if(p.street.length>120)p.street.shift();
  }
  const paid=Math.max(1,Math.round(p.price*(strategy===2?.9:1)));
  // Without the map (unit tests) fall back to the v0.6 address strength.
  const place=typeof placeDemand==="function"?placeDemand(p,site,{weekend,holiday}):
    {footfall:baseline*exposure(site)*40,target:baseline*exposure(site)*8,effective:baseline*exposure(site)*4,conversion:.25,sensitivity:1.45};
  if(weekend)news.push("周末客流");
  flow*=1+seasonSwing[p.k]*-warmth;
  appeal*=Math.min(1.65,Math.exp(place.sensitivity*(1-paid/ticket)))*d.lift*(1+p.regulars/100)*
    (1+Math.min(.08,day/1500))*(strategy===3?1.16:1)*(p.cash<5*fixed/26?.92:1);
  const effective=place.effective*flow*(.84+.32*rand(seed+1)),conversion=place.conversion*appeal;
  const potential=Math.round(effective*conversion);
  const {demand,share}=competition(potential,rivals);
  const served=Math.min(demand,capacity), revenue=served*paid;
  const overhead=Math.round(day*fixed/26)-Math.round((day-1)*fixed/26);
  const raw=served*p.materials,franchise=Math.round(revenue*d.fee+raw*d.supply);
  const outreach=[0,65,0,180,45][strategy];
  const interest=Math.round(p.topups*loanRate/26);
  const expense=overhead+loss+franchise+outreach+interest;
  const net=revenue-raw-expense;
  p.regulars=Math.max(0,Math.min(15,p.regulars+(served<demand*.7?-2:served?1:0)));
  p.cash+=net;p.net+=net;p.orders+=served;
  const event=news.join(" · ")||"平日营业";
  p.last={event,demand,served,revenue,expense,net,capacity,potential,overhead,loss,franchise,outreach,interest,
    diversion:Math.round(100*(1-share)),diverted:potential-demand,lostOrders:Math.min(potential,capacity)-served,
    chain:{footfall:Math.round(place.footfall*flow),target:Math.round(place.target*flow),effective:Math.round(effective),
      contested:Math.round(effective*share),conversion}};
  const b=p.book||={from:day-1,revenue:0,raw:0,overhead:0,loss:0,franchise:0,outreach:0,interest:0};
  b.revenue+=revenue;b.raw+=raw;b.overhead+=overhead;b.loss+=loss;b.franchise+=franchise;b.outreach+=outreach;b.interest+=interest;
  (p.log||=[]).push([day,net,p.cash,demand,served,capacity,potential,loss,revenue,p.last.diversion,rivals.length,p.crew,p.last.chain.footfall]);
  p.journal=[{day,event,net,diverted:potential-demand},...(p.journal||[])].slice(0,7);
  if(p.cash<0){
    p.running=false;
    if(p.topups>=loanCap){p.closed=true;p.closeReason=event}
  }
}
const tradeKey="nanshan.virtual.shops.v1", businesses=new Map(), dayProgress=new Map();
let venture=null, preview=false, staffMenu=false, opening=0, businessTimer=null;
function saveTrades(){
  try{localStorage.setItem(tradeKey,JSON.stringify([...businesses.values()]))}
  catch{if(!saveTrades.warned){flash("浏览器存储不可用，小店仅在本次页面有效");saveTrades.warned=true}}
}
function loadTrades(){
  try{
    for(const p of JSON.parse(localStorage.getItem(tradeKey)||"[]")){
      const site=all.find(s=>s.id===p?.id);
      if(!site||!Number.isInteger(p.k)||!tradeTypes[p.k]||!Number.isInteger(p.color)||!inks[p.color]||
        typeof p.name!=="string"||p.name.length>16||typeof p.kind!=="string"||p.kind.length>10||
        ![p.day,p.crew,p.cash,p.regulars,p.net,p.orders,p.topups].every(Number.isSafeInteger)||
        p.day<0||p.crew<0||p.crew>maxCrew||![1,3].includes(p.speed)||typeof p.running!=="boolean"||
        !budgets.includes(p.budget)||planIssue(p,site.rent))continue;
      if(p.last && (typeof p.last.event!=="string"||
        ![p.last.served,p.last.demand,p.last.net,p.last.revenue,p.last.expense].every(Number.isSafeInteger)))continue;
      p.journal=Array.isArray(p.journal)?p.journal.filter(x=>x&&Number.isInteger(x.day)&&Number.isInteger(x.net)&&typeof x.event==="string").slice(0,7):[];
      if(!Array.isArray(p.past))p.past=[];
      for(const key of ["log","events","decisions","said","street"])if(!Array.isArray(p[key]))p[key]=[];
      p.log=p.log.filter(r=>Array.isArray(r)&&r.length>=11&&r.every(Number.isFinite));
      p.events=p.events.filter(e=>e&&typeof e.event==="string"&&typeof e.group==="string"&&Number.isFinite(e.charge));
      p.decisions=p.decisions.filter(d=>d&&Number.isInteger(d.day)&&typeof d.type==="string");
      p.street=p.street.filter(e=>e&&["open","promo","promoEnd","close"].includes(e.kind)&&typeof e.name==="string"&&[e.day,e.rival,e.d,e.price,e.before,e.after].every(Number.isFinite)).slice(-120);
      if(!Number.isInteger(p.rulesFrom)){p.rulesFrom=p.day;if(p.origin)p.origin.rulesFrom=p.day}
      delete p.lab;p.policy=null;
      if(![0,1,2,3,4].includes(p.strategy))p.strategy=0;
      // Older saves have no opening snapshot. Their replay starts from today.
      if(!p.origin||!Number.isInteger(p.origin.day))p.origin=originOf(p);
      if(p.closed)p.running=false;
      businesses.set(p.id,p);
    }
  }catch{}
}
// The review quotes one moment, so the shop under review waits until it closes.
const reviewing=p=>p===venture&&D.open&&!!D.querySelector(".review,.ifCard,.ai-config,.os");
function scheduleTrades(){
  if(businessTimer!==null)clearInterval(businessTimer);
  businessTimer=null;
  if(typeof forecast!=="undefined"&&forecast)return;
  if(document.hidden||![...businesses.values()].some(p=>p.running))return;
  let lastTime=performance.now();
  businessTimer=setInterval(()=>{
    const now=performance.now(),dt=Math.min(1000,now-lastTime);
    lastTime=now;
    if(document.hidden)return;
    let changed=false;
    for(const p of businesses.values()){
      if(!p.running||reviewing(p))continue;
      let elapsed=(dayProgress.get(p.id)||0)+dt*p.speed;
      if(elapsed>=6000){
        elapsed-=6000;
        settleDay(p,byId(p.id));changed=true;tradeQuip(p);publishDay(p);
        if(p===venture){updateTradeBar();updateTradePin();if(p.closed)closeUp();else layout();tradePulse(p.last.net)}
      }
      dayProgress.set(p.id,elapsed);
      if(p===venture)$("#dayFill").style.transform="scaleX("+elapsed/6000+")";
    }
    if(changed){
      saveTrades();
      if(![...businesses.values()].some(p=>p.running))scheduleTrades();
    }
  },150);
}
function tradeFace(s){
  return venture && venture.id===s.id ? venture : null;
}
