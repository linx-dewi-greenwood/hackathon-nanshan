const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
let html,back;
const p={cash:-300,budget:100000,day:30,net:-500,topups:0,capital:{equipment:30000,deposit:10000,entry:0},events:[],name:'测试',kind:'火锅'};
const ctx={yearLength:312,venture:p,focused:{},modal:(t,h,b)=>{html=h;back=b},btn:(a,b)=>a+b,mainbtn:(a,b)=>a+b};
vm.runInNewContext(read('attribution.js')+'\n'+read('shop-support.js')+'\nthis.api=shopSupport;',ctx);
const api=ctx.api,act=api.action,before=JSON.stringify(p);
act('open','report');assert.equal(back,'business:report');assert.match(html,/现金缺口/);
act('tick','0');act('pick','1');act('pick','0');assert.match(html,/1 \/ 3/);
act('interest');act('price','2');assert.match(api.documentText(true),/¥99/);
act('return');act('pick','2');assert.doesNotMatch(api.documentText(true),/¥99/);
assert.equal(JSON.stringify(p),before);
p.cash=10000;act('open','whatif');assert.equal(back,'business:whatif');assert.match(html,/<h2>空间布局初评/);
p.net=1000;act('open','report');assert.match(html,/<h2>材料与供应商/);
p.capital.equipment=60000;act('open','report');assert.match(html,/70%/);
delete p.capital;ctx.tradeTypes=[[0,0,0,0,0,12000]];ctx.contract=()=>({entry:0});p.k=0;ctx.focused.rent=2000;
act('open','report');assert.match(html,/<h2>材料与供应商/);
assert.equal(read('forecast.js').split('shopSupport.entry(').length,2);// one entry, on the review page
assert(read('main.js').includes('shopSupport.action(x,y)'));
for(const ext of ['js','css'])assert(read('build.cjs').includes('shop-support.'+ext));
console.log('PASS V7 support: entry, return, routing, checklists, budget, legacy save, read-only');
assert.match(api.analyze(0,[100000,60000,30000,20000])[0],/10,000/);
assert.match(api.analyze(1,[14,6,4,80,12,2])[0],/96 座 · 余 16/);
assert.match(api.analyze(1,[14,6,4,80,12,2])[1],/12.0 人/);
assert.match(api.analyze(2,[4,.6,900,500,1500,800])[0],/甲低 ¥300/);
assert.match(api.analyze(2,[4,.6,900,900,1500,800])[0],/乙低 ¥100/);
assert.match(api.analyze(2,[4,'',900,900,1500,800])[0],/请补全/);
act('pick','0');assert.match(html,/<h2>装修预算核对/);
act('pick','2');assert.match(api.documentText(true),/甲低 ¥300/);
console.log('PASS V7.1 calculators and export');
act('interest');assert(html.includes('studio@example.com')&&html.includes('水吧台概念渲染'));
for(let j=0;j<4;j++){
 act('slide',String(j));assert(html.includes('概念效果图　'+(j+1)+' / 4'));
 assert.equal((html.match(/data:image\/jpeg;base64,/g)||[]).length,1);
}
act('price','3');assert(html.includes('隔断与视线概念渲染'));
assert(api.documentText(true).includes('示例邮箱'));assert(api.documentText(true).includes('¥199'));
console.log('PASS V7.2 gallery and demo contact');
