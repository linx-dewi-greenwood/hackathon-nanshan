const assert=require('node:assert/strict');
const pf=require('./product-flow.js');
const p={initialBudget:200000,setupCost:60000,deposit:30000,monthlyRent:15000,laborCost:18000,
 otherCost:3000,averageOrderValue:30,grossMargin:.6,dailyOrders:100,operatingDays:26,category:'轻食店'};
const a=pf.simulate(p);
assert.equal(a.openingCash,110000);
assert.equal(a.breakEven,77);
assert.equal(a.rows.length,13);
assert.equal(a.rows[1].revenue,50700);
assert.equal(a.rows[1].net,-5580);
assert.equal(a.rows[1].balance,104420);
assert.equal(a.rows[6].orders,75);
const b=pf.simulate(pf.alternative(p,'setup'));
for(let i=0;i<13;i++){
 assert.equal(b.rows[i].net,a.rows[i].net);
 assert.equal(b.rows[i].balance-a.rows[i].balance,12000);
}
const rent=pf.alternative(p,'rent');
assert.equal(rent.deposit,p.deposit);
assert.equal(pf.simulate(rent).endingCash-a.endingCash,18000);
assert.equal(pf.simulate(pf.alternative(p,'orders')).rows[0].balance,a.rows[0].balance);
assert.equal(pf.simulate({...p,initialBudget:0}).firstDeficit,0);
assert.equal(pf.simulate({...p,initialBudget:90000,dailyOrders:0}).firstDeficit,1);
assert.equal(pf.simulate({...p,initialBudget:90000,monthlyRent:0,laborCost:0,otherCost:0,dailyOrders:0}).firstDeficit,null);
assert(pf.analyze({...p,dailyOrders:1}).signals.some(s=>s.id==='orders'));
for(const change of [{grossMargin:0},{grossMargin:1.2},{dailyOrders:-1},{dailyOrders:3.5},{operatingDays:0},{deposit:undefined},{initialBudget:NaN},{monthlyRent:'15000'}]) assert.throws(()=>pf.simulate({...p,...change}),RangeError);
const {monthlyRent,laborCost,otherCost,averageOrderValue,grossMargin,dailyOrders}=p;
const li={monthlyRent,laborCost,otherCost,averageOrderValue,grossMargin,dailyOrders};
assert.throws(()=>pf.fromBusinessParams(li,{}),RangeError);
assert.equal(pf.simulate(pf.fromBusinessParams(li,{initialBudget:200000,setupCost:60000,deposit:30000,operatingDays:30})).breakEven,67);
console.log('PASS: model, 26/30-day adapter, negative balance, validation and counterfactual invariants');
// Simulated modal/event integration (does not replace browser rendering test).
const vm=require('node:vm'),fs=require('node:fs');
let html='',title='',backCount=0,events={};
const doc={addEventListener:(name,fn)=>events[name]=fn,querySelector:()=>null};
const ctx=vm.createContext({document:doc,calc:()=>({k:1,b:1,a:0,threshold:49}),
 kinds:['茶饮','咖啡'],units:['杯','杯'],budgets:[80000,150000],setup:[50000,85000],
 store:{rent:12000},addr:()=> '科技园037',wages:[0],over:[2200,2800],sale:[16,24],cost:[6,9],days:26,
 modal:(t,b)=>{title=t;html=b},btn:(a,t)=>a+' '+t,row:(a,b)=>a+b,notice:(a,b)=>a+b,mainbtn:(a,t)=>a+t,result:()=>backCount++});
vm.runInContext(fs.readFileSync(__dirname+'/product-flow.js','utf8')+'\n;globalThis.pf=ProductFlow;',ctx);
ctx.pf.handle('pfStart','');
assert.equal(title,'经营一年 · 情景推演');
assert(html.includes('科技园037'));
events.change({target:{matches:()=>true,value:'12'}});
assert(html.includes('第 12 月末'));
ctx.pf.handle('pfCompare','setup');assert(html.includes('第12月现金差额'));
ctx.pf.handle('pfService','0');assert(html.includes('铺面平面图'));
ctx.pf.handle('pfResume','');assert(html.includes('第 12 月末'));
ctx.pf.handle('pfBack','');assert.equal(backCount,1);
ctx.pf.openPlan({...p,category:'<img src=x onerror=alert(1)>'},{context:{source:'<script>',notices:[{title:'<img>'}]}});
assert(html.includes('&lt;img'));assert(!html.includes('<img'));assert(html.includes('&lt;script&gt;'));
ctx.pf.handle('pfEdit','');assert.equal(title,'核对经营参数');
ctx.pf.handle('pfResume','');assert.equal(title,'经营一年 · 情景推演');
console.log('PASS: legacy adapter, modal actions, slider, context escaping');
const tea={...p,initialBudget:250000,setupCost:50000,deposit:30400,monthlyRent:15200,laborCost:5500,otherCost:2200,averageOrderValue:16,grossMargin:.625,dailyOrders:80};
assert.equal(pf.simulate(tea).endingCash,118400);
assert.equal(pf.simulate(pf.alternative(tea,'setup')).endingCash,128400);
assert.equal(pf.simulate(pf.alternative(tea,'rent')).endingCash,136640);
assert.equal(pf.alternative(p,'orders').dailyOrders,110);
console.log('PASS: V3 shop 037 and order rounding');
