// One event, many views. The ledger decides what happened. The map, the chat,
// the danmaku and the review only show events that pass through publish().
//   scope "mine"    the player's shop, numbers copied from its ledger
//   scope "street"  a rival that the ledger counts, with its real effect
//   scope "world"   simulated neighbours, no influence on the player's books
const bulletin=[];
let eventCount=0;
// A stable shop name for each rival slot. Established shops keep their own.
function brandOf(p,r){
  const own=r.name==="街坊老店"&&typeof byId==="function"?byId(r.id)?.h[4]?.name:"";
  if(own)return own;
  if(typeof names==="undefined"||!names[p.k])return (r.name==="连锁新店"?"连锁":"隔壁")+(p.kind||"小铺");
  const first=rivalSlots(p,byId(p.id)).slots[0][0],veteran=first&&byId(first.id).h[4]?.name;
  const list=names[p.k].filter(n=>n!==p.name&&n!==byId(p.id).h[4]?.name&&n!==veteran);
  return list[(r.id*3+(r.name==="连锁新店"?4:0))%list.length];
}
// Sites whose look follows the ledger. Their state depends on the business
// day alone, so the map cannot disagree with the books.
function ledgerSites(p,site){
  const {swaps,slots}=rivalSlots(p,site),map=new Map();
  for(const r of swaps)map.set(r.id,{r,swap:true});
  for(const [r,start,name,,,end] of slots)if(r)map.set(r.id,{r:{...r,name},start,end});
  return map;
}
const reuseGap=16;                                // Business days before a closed rival's unit is let again.
function rivalFace(p,site,id,day=p.day){
  const slot=ledgerSites(p,site).get(id);
  if(!slot||p.lab?.noRivals)return null;
  const s=byId(id),before=s.h[4];
  if(slot.swap)return {name:before.name,k:before.type,state:"open"};
  if(day<slot.start)return before?{name:before.name,k:before.type,state:"open"}:{name:"",k:null,state:"vacant"};
  const live=rivalsAt(p,site,day).find(r=>r.id===id),name=brandOf(p,slot.r),k=p.k;
  if(live)return {name,k,kind:p.kind,state:live.promo?"promo":slot.start>0&&day-slot.start<5?"new":"open",price:live.price,rival:live};
  if(slot.end!=null&&day>=slot.end+reuseGap){
    const next=calmType(p,id);
    return {name:names[next][id%8],k:next,state:day<slot.end+reuseGap+5?"new":"open",old:name};
  }
  return {name,k,state:"lease"};
}
// A follow-up tenant must not add competition that the ledger does not count.
const competes=(k,other)=>k===other||(substitutes[k]||[]).includes(other);
function calmType(p,seed){
  let k=Math.floor(rand(seed*13+5)*(tradeTypes.length-1));
  while(competes(p.k,k))k=(k+5)%(tradeTypes.length-1);
  return k;
}
const quietDays=new Map();
function publishDay(p){
  const site=byId(p.id),here=p===venture&&!M.hidden,last=p.last;
  const out=[],mine=(kind,data={})=>out.push({kind,scope:"mine",site:p.id,mine:p.name,day:p.day,...data});
  if(!last)return;
  // A quip about the nearest rival goes stale when a new one opens.
  if(p.street?.at(-1)?.day===p.day&&p.street.at(-1).kind==="open"&&/最近的对手/.test(p.quip||""))p.quip="";
  for(const c of p.street||[])if(c.day===p.day)
    out.push({...c,scope:"street",site:c.rival,owner:p.id,mine:p.name,shop:brandOf(p,{id:c.rival,name:c.name}),k:p.k,shopKind:p.kind});
  // A closed rival's unit is let again later, to a trade that does not compete.
  for(const [id,slot] of ledgerSites(p,site))if(slot.end!=null&&p.day===slot.end+reuseGap){
    const face=rivalFace(p,site,id);
    out.push({kind:"takeover",scope:"street",site:id,owner:p.id,day:p.day,d:slot.r.d,shop:face.name,old:face.old,k:face.k,shopKind:tradeTypes[face.k][0],before:last.diversion,after:last.diversion});
  }
  for(const e of p.events||[])if(e.day===p.day)mine(e.charge?"loss":"incident",{event:e.event,charge:e.charge,group:e.group});
  const memo=quietDays.get(p.id)||{};
  const once=(key,test,gap)=>{if(test&&!(p.day-(memo[key]??-99)<gap)){memo[key]=p.day;return true}};
  if(p.closed)mine("closed",{days:p.day,reason:p.closeReason});
  else{
    if(once("full",last.demand>last.capacity,12))mine("full",{demand:last.demand,capacity:last.capacity});
    if(once("broke",strapped(p),20))mine("broke",{cash:p.cash});
  }
  quietDays.set(p.id,memo);
  if(here)out.forEach(publish);
  else out.filter(e=>e.scope==="mine"&&["closed","broke"].includes(e.kind)).forEach(e=>publish({...e,away:true}));
}
// Money for less than five days of fixed costs. The lamps dim at this point.
const strapped=p=>!!p&&!p.closed&&!preview&&p.cash<5*shopBudget(p,byId(p.id).rent).fixed/seasonLength;
const energyOf={open:.4,promo:.34,promoEnd:.08,close:.42,takeover:.3,hot:.2,broke:.18,loss:.26,incident:.18,full:.24,closed:.5,opened:.45,adopted:.1};
function publish(e){
  e.id=++eventCount;e.at=Date.now();
  bulletin.push(e);if(bulletin.length>60)bulletin.shift();
  heat.energy=Math.min(1.2,heat.energy+(energyOf[e.kind]||.1)*(e.scope==="world"?.75:1));
  refreshStands(true);
  turnCrowd(e);
  if(e.scope==="street"&&!e.away&&e.before!==e.after)tradePulse("分流 "+e.before+"% → "+e.after+"%",true);
  chatEvent(e);
  danmakuEvent(e);
  return e;
}
// Adopting a forecast may add hundreds of days. The channel gets one digest.
function publishDigest(p,from){
  const rows=(p.street||[]).filter(e=>e.day>from),n=k=>rows.filter(e=>e.kind===k).length;
  const costly=(p.events||[]).filter(e=>e.day>from&&e.charge).sort((a,b)=>b.charge-a.charge)[0];
  // The neighbours lived through the same months, without a message each.
  for(let i=0;i<Math.min(10,(p.day-from)/20);i++)stepNeighbours();
  publish({kind:p.closed?"closed":"adopted",scope:"mine",site:p.id,mine:p.name,day:p.day,days:p.day,from,reason:p.closeReason,
    digest:"第 "+(from+1)+"–"+p.day+" 天：竞品开张 "+n("open")+" 次，促销 "+n("promo")+" 次，关门 "+n("close")+" 次"+(costly?"。最贵的一次意外是"+costly.event+"，¥"+fmt(costly.charge):"")});
}
// ---- Heat ---------------------------------------------------------------
// 0 quiet, 1 lively, 2 fierce. Events add energy, which halves in 14 seconds.
const heat={energy:0,level:0,since:0,rest:0};
function dayPart(now=new Date()){
  const h=now.getHours();
  return h<5?"night":h<10?"morning":h<14?"noon":h<17?"calm":h<21?"evening":"night";
}
function heatBase(){
  let base={night:0,morning:.06,noon:.12,calm:.03,evening:.12}[dayPart()];
  if(venture&&!preview&&!venture.closed){
    const list=rivalsAt(venture,focused,venture.day);
    base+=.05*list.filter(r=>r.direct).length+.12*list.filter(r=>r.promo).length+(strapped(venture)?.1:0);
  }
  base+=.03*standList.filter(s=>["promo","new"].includes(s.face?.state)).length;
  return Math.min(.42,base);
}
function stepHeat(dt,now=performance.now()){
  heat.energy*=Math.pow(.5,dt/14000);
  const v=heat.energy+heatBase();
  let level=nostalgic()||prefs.calm?0:v<.34?0:v<.74?1:2;
  if(level===2&&now<heat.rest)level=1;
  if(level===2&&heat.level===2&&now-heat.since>25000){level=1;heat.rest=now+45000}
  if(level!==heat.level){heat.level=level;heat.since=now}
  return level;
}
// The review lists what rivals did, and what it did to the player's share.
const streetWord={open:"开张",promo:"降到",promoEnd:"恢复原价",close:"关门"};
function streetRecord(p){
  const rows=(p.street||[]).slice(-12).reverse();
  return "<h3>街区竞争记录</h3>"+(rows.length?rows.map(e=>row("第 "+e.day+" 天 · "+e.d+" 米「"+safe(brandOf(p,{id:e.rival,name:e.name}))+"」"+streetWord[e.kind]+(e.kind==="promo"?" ¥"+fmt(e.price):""),
    "<b>分流 "+e.before+"% → "+e.after+"%</b>","bill")).join(""):"<p>还没有竞品开张、降价或关门。</p>");
}
