// Accounting, endings and explanations. Everything is read from the ledger
// or measured by a replay that changes one thing.
function finances(p,site){
  const b=p.book||{from:0,revenue:0,raw:0,overhead:0,loss:0,franchise:0,outreach:0,interest:0};
  const c=p.capital||{equipment:tradeTypes[p.k][5],deposit:2*site.rent,entry:contract(p).entry};
  const invested=c.equipment+c.deposit+c.entry;
  // Assumptions: leaving within a year forfeits one month of deposit, and
  // used equipment sells for 25% of its cost.
  const deposit=p.day<yearLength?c.deposit/2:c.deposit,resale=Math.round(c.equipment*.25);
  const recover=deposit+resale;
  // Cash already contains the trading result, so nothing is added twice.
  const final=p.cash+recover-p.budget-p.topups;
  return {...b,...c,invested,gross:b.revenue-b.raw,trading:p.net,depositBack:deposit,resale,recover,final,
    roi:final/invested,partial:b.from>0};
}
function recent(p,n=26){
  const v=(p.log||[]).slice(-n),mean=i=>v.length?v.reduce((a,r)=>a+r[i],0)/v.length:0;
  return {n:v.length,net:mean(1),demand:mean(3),served:mean(4),capacity:mean(5),diversion:mean(9)/100,
    unmet:mean(3)?1-mean(4)/mean(3):0,util:mean(5)?mean(4)/mean(5):0};
}
function ending(p,site){
  const f=finances(p,site),r=recent(p),o=siteProfile(site);
  const rentPaid=p.day/26*site.rent,log=p.log||[];
  const avg=(a,b)=>{const v=log.slice(a,b);return v.reduce((x,y)=>x+y[8],0)/Math.max(1,v.length)};
  const say=(key,why)=>({key,why,failed:p.closed});
  // Rivals only count as the cause when the undivided demand could have paid the bills.
  const undivided=r.demand/Math.max(.05,1-r.diversion),needed=shopBudget(p,site.rent).fixed/26/Math.max(1,unitMargin(p));
  if(p.closed){
    if(p.day<=14)return say("光速闭店","第 "+p.day+" 天就关门了");
    const extra=f.franchise+f.entry+(p.deal===2?18000:0);
    if(p.deal>0&&extra>.3*(extra+f.loss+f.overhead))return say("加盟踩坑","加盟相关支出共 ¥"+fmt(extra));
    if(r.diversion>=.36&&undivided>=needed)return say("被竞品挤出市场","最后 "+r.n+" 天平均被分走 "+Math.round(100*r.diversion)+"% 的需求");
    if(log.length>28&&avg(0,7)>1.5*avg(-14))return say("开业即巅峰","最后两周的日均营业额只有开业首周的 "+Math.round(100*avg(-14)/avg(0,7))+"%");
    if(f.gross>0&&rentPaid>.5*f.gross)return say("给房东打工","房租约占累计毛利的 "+Math.round(100*rentPaid/f.gross)+"%");
    return say("现金流断裂","营业现金撑到第 "+p.day+" 天");
  }
  if(p.day<26)return say("还在营业","营业 "+p.day+" 天，现在下结论还早");
  const month=26*r.net;
  if(r.net>0&&p.net>0){
    if(p.day>=yearLength&&p.regulars>=10&&(o.zone===1||o.also===1))return say("社区老店","开满一年，熟客撑起了日常生意");
    if(r.util>=.9&&r.demand>r.served*1.05)return say("区域热门店","近 "+r.n+" 天平均接单率 "+Math.round(100*r.util)+"%，还有客人没接住");
    return say("稳定盈利","近 "+r.n+" 天平均每天净流入 ¥"+fmt(r.net));
  }
  if(r.net<0&&f.gross>0&&rentPaid>.5*f.gross)return say("给房东打工","仍在营业，房租约占累计毛利的 "+Math.round(100*rentPaid/f.gross)+"%");
  return say("勉强维持","仍在营业，近 "+r.n+" 天折合每月"+(month<0?"流出":"流入")+" ¥"+fmt(Math.abs(month)));
}
const bestVacancyNear=(p,site)=>{
  const list=newVacancies(site.p,1500).filter(s=>s!==site).map(s=>evaluate(s,p.origin)).filter(o=>o.initial>=0);
  return list.sort((a,b)=>b.net-a.net||a.s.id-b.s.id)[0]?.s;
};
// One decision per line. The remaining inputs, including the seed, stay put.
function whatIfs(p,site){
  const o=p.origin,items=[];
  const add=(label,change,note="")=>items.push({label,change,note});
  if(o.day===0){
    if(p.deal>0)add("不加盟",{plan:{deal:0}},"同一间铺，自营");
    const move=bestVacancyNear(p,site);
    if(move)add("换到"+addr(move),{site:move},"1.5 公里内估算最好的空铺");
    const other=tradeTypes.slice(0,customType).map((t,k)=>({k,e:evaluate(site,{...newPlan(site,k,p.budget),deal:p.deal})}))
      .filter(x=>x.k!==p.k&&x.e.initial>=0).sort((a,b)=>b.e.net-a.e.net)[0];
    if(other)add("改开"+tradeTypes[other.k][0],{plan:{k:other.k,kind:tradeTypes[other.k][0],price:tradeTypes[other.k][3],materials:tradeTypes[other.k][4]}},"按该品类默认价格和成本");
    add("售价提高一成",{plan:{price:Math.max(p.materials+1,Math.round(o.price*1.1))}});
    const low=Math.round(o.price*.9);
    if(low>p.materials)add("售价降低一成",{plan:{price:low}});
  }
  if((p.log||[]).some(r=>r[11]>0)||o.crew>0)add("少雇一个人",{crew:-1},"每个时段都少一名雇员");
  const used=(p.decisions||[]).filter(d=>d.type==="policy"&&d.value!=null).at(-1)?.value;
  for(const k of [0,1])if(k!==used)add("全程"+policies[k].name,{policy:k},"从开业起自动执行");
  return items;
}
function compareRuns(p,site){
  const until=p.closed?horizonCap:p.day,baseEnd=finances(p,site).final;
  return whatIfs(p,site).map(item=>{
    const place=item.change.site||site,run=replay(p,item.change,until);
    if(run.issue)return {...item,issue:run.issue};
    const same=run.day>p.day?replay(p,item.change,p.day):run;
    const f=finances(same,place),r=recent(run),was=recent(p);
    const mine=finances(p,site),reasons=[];
    const diff=(name,a,b,good)=>{if(Math.abs(a-b)>400)reasons.push([Math.abs(a-b),name+(a>b?"多":"少")+" ¥"+fmt(Math.abs(a-b))])};
    diff("毛利",f.gross,mine.gross);diff("固定成本",f.overhead,mine.overhead);diff("加盟支出",f.franchise+f.entry,mine.franchise+mine.entry);
    diff("事件损失",f.loss,mine.loss);diff("开店设备",f.equipment,mine.equipment);diff("推广与维护",f.outreach,mine.outreach);
    reasons.sort((a,b)=>b[0]-a[0]);
    return {...item,run,days:run.day,capped:!run.closed&&run.day>=until,alive:!run.closed,day:same.day,
      cash:same.cash-p.cash,profit:f.final-baseEnd,risk:biggestRisk(run,place),
      why:reasons.slice(0,2).map(x=>x[1]).join("，")||"主要账目几乎没有变化"};
  });
}
function biggestRisk(p,site){
  const r=recent(p),f=finances(p,site);
  const share=[["竞品分流",r.diversion],["固定成本",f.gross>0?f.overhead/f.gross*.45:.9],
    ["突发事件",f.gross>0?f.loss/f.gross:.5],["接不住订单",r.unmet]];
  return share.sort((a,b)=>b[1]-a[1])[0][0];
}
// Remove one outside pressure and replay. Effects overlap, so they are shown
// as separate measurements and never forced to add up to 100%.
function pressures(p,site){
  if(!p.origin)return [];
  const base=finances(p,site).final;
  return [["附近竞品",{noRivals:true}],["突发事件",{noEvents:true}]].map(([name,lab])=>{
    const run=replay(p,{lab},p.day);
    return {name,gain:finances(run,site).final-base};
  }).sort((a,b)=>b.gain-a.gain);
}
