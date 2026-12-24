// Run from Nanshan3D with node business-tests.cjs. No DOM, renderer or network.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const source = fs.readFileSync("business.js", "utf8");
const api = new Function("rand", "fmt", source+
  "\nreturn {tradeTypes,customType,newPlan,shopBudget,planIssue,startTrading,settleDay,maxCrew};");
const {tradeTypes,customType,newPlan,shopBudget,planIssue,startTrading,settleDay,maxCrew} =
  api(seed => ((seed*17) % 997)/997, String);
const site=Object.freeze({id:2036,r:2,rent:15200,h:Object.freeze([null])});
assert.equal(shopBudget(newPlan(site,1),site.rent).target,47);
assert.equal(shopBudget(newPlan(site,1,150000,1),site.rent).target,61);
assert.ok(planIssue(newPlan(site,2,80000),site.rent));
const custom=newPlan(site,customType);
assert.ok(planIssue(custom,site.rent));
custom.kind="面包房";
assert.equal(planIssue(custom,site.rent),"");
assert.ok(planIssue({...custom,name:"    "},site.rent));
for(const price of [0,NaN,custom.materials,20.5,10000]){
  assert.ok(planIssue({...custom,price},site.rent));
}
let cases=0;
for(const k of tradeTypes.keys()){
  let prevCapacity=0;
  for(let crew=0;crew<=maxCrew;crew++){
    const plan=newPlan(site,k,400000,crew);
    if(k===customType)plan.kind="小吃";
    const budget=shopBudget(plan,site.rent);
    assert.ok(budget.capacity>prevCapacity);
    prevCapacity=budget.capacity;
    assert.equal(planIssue(plan,site.rent),"");
    const shop=startTrading(plan,site);
    let fees=0;
    for(let i=0;i<26;i++){
      settleDay(shop,site);
      const {net,demand,served,revenue,expense}=shop.last;
      fees+=shop.last.overhead;
      assert.equal(expense,shop.last.overhead+shop.last.loss+shop.last.franchise+shop.last.outreach);
      assert.equal(served,Math.min(budget.capacity,demand));
      assert.equal(revenue,served*plan.price);
      assert.equal(net,revenue-served*plan.materials-expense);
      assert.equal(shop.cash,budget.initial+shop.net);
      cases++;
    }
    assert.equal(fees,budget.fixed);
    shop.running=false;
    const prev=JSON.stringify(shop);
    settleDay(shop,site);
    assert.equal(JSON.stringify(shop),prev);
  }
}
const loss=startTrading({...custom,price:13},site);
loss.cash=0;
settleDay(loss,site);
assert.ok(loss.cash<0&&!loss.running);
assert.equal(site.h[0],null);
console.log(cases+" simulated days verified. Pricing, cash, staffing, pausing and insolvency passed.");

const risk=new Function("rand","fmt",source+
  "\nreturn {shocks,incident,marketCache,rivalsAt,competition,settleDay};")(seed=>((seed*17)%997)/997,String);
assert.equal(new Set(risk.shocks.map(x=>x.event)).size,136);
const franchise={...newPlan(site,1,250000),deal:2};
const touched=new Set();
for(let i=0;i<136;i++){
 const base=5+9*i, x=risk.incident(franchise,base),day=base-x.age;
 touched.add(x.event);
 const p=startTrading(franchise,site);
 p.day=day-1;
 risk.settleDay(p,site);
 assert.equal(p.last.loss,x.charge);
 assert.ok(p.last.event.includes(x.event));
 assert.ok(x.factor<1);
 assert.equal(p.cash,shopBudget(p,site.rent).initial+p.last.net);
 risk.settleDay(p,site);
 assert.equal(p.last.loss,0);
}
assert.equal(touched.size,136);
risk.marketCache.set(site.id,[{id:1,d:45,type:1},{id:2,d:67,type:2},{id:3,d:120,type:2}]);
const orderCount=day=>risk.competition(100,risk.rivalsAt(franchise,site,day)).demand;
assert.ok(orderCount(3)<orderCount(2));
assert.ok(orderCount(21)<orderCount(8));
const fail=startTrading(franchise,site);
fail.day=1;fail.cash=100;fail.topups=10000;
risk.settleDay(fail,site);
assert.equal(fail.last.loss,18000);
assert.ok(fail.closed&&!fail.running);
console.log("136 incidents, one-off charges, diversion, franchise shock and closure verified");
