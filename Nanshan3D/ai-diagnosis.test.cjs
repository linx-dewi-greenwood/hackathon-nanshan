// AI diagnosis: node:vm harness, no DOM, renderer or real network.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const read=f=>fs.readFileSync(__dirname+"/"+f,"utf8");
const KEY=["sk","fixture","0123456789abcdef"].join("-");
const EMOJI=/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
const KEYS=["locationAndTrade","startupCapital","fitOutAndEquipment","rentAndLabor",
  "simulatedTraffic","breakEven","tradingDays","businessEvents","finalBalance","algorithmicAttribution"];

const saves={},toasts=[],modals=[],elements={},box={innerHTML:""};
const $=sel=>sel==="#dialog .pop #aiVerdict"?box:(elements[sel]??={value:""});
const site={id:2036,r:2,rent:15200,h:[null],p:[0,0]};
const log=[];
for(let d=287;d<=312;d++)log.push([d,-200,128600+(312-d)*200,36,36,54,40,0,2808,10,2,2,1200]);
const p={
  id:2036,k:2,kind:"火锅",name:"围炉小锅",price:78,materials:46,budget:400000,crew:2,color:0,
  deal:0,strategy:0,seed:2036,startDay:0,opened:"2026-03-01",
  cash:128600,net:-84200,orders:11232,regulars:6,day:312,topups:0,
  running:true,closed:false,retired:false,
  capital:{equipment:155000,deposit:30400,entry:0},
  book:{from:0,revenue:2808000,raw:1656000,overhead:327600,loss:12000,franchise:0,outreach:0,interest:0},
  log,
  events:[{day:30,group:"租约",event:"物业补收公摊",charge:5800,span:1},
    {day:60,group:"设备",event:"空调压缩机故障",charge:3500,span:2},
    {day:80,group:"客群",event:"写字楼搬迁",charge:0,span:5}],
  decisions:[{day:10,type:"crew",value:2,by:"me"}],
  journal:[{day:312,event:"平日营业",net:-200,diverted:4}],
  last:{event:"平日营业",demand:36,served:36,revenue:2808,expense:1050,net:-200,capacity:54,
    potential:40,overhead:1050,loss:0,franchise:0,outreach:0,interest:0,diversion:10,diverted:4,
    lostOrders:0,chain:{footfall:1200,target:900,effective:400,contested:360,conversion:.1}},
  origin:{day:0},said:[],past:[],quip:""
};
const ctx={
  venture:p,focused:site,forecast:null,
  siteProfile:()=>({mix:[.1,.4,.1,.2,.1,.1],people:[1200,4200,900,2400,1300,2000],
    total:12000,spend:.62,visibility:.83,road:12,width:8,access:.4,zone:1,also:0,
    changes:2,vacant:1,need:[]}),
  zones:[{name:"办公与科技园",crowd:"上班族"},{name:"居民区",crowd:"居民"}],
  addr:()=>"科技园 · 037 号铺",area:()=>"科技园",
  safe:t=>String(t).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;"),
  fmt:n=>Math.round(n).toLocaleString("zh-CN"),
  btn:(a,t,c)=>`<button data-a="${a}" class="${c||""}">${t}</button>`,
  ic:k=>`<svg data-icon="${k}"></svg>`,
  modal:(t,h,b)=>modals.push({t,h,b}),
  flash:t=>toasts.push(String(t)),
  showReport:()=>modals.push({t:"report"}),
  decisionText:d=>"决策 "+d.type,
  $,
  localStorage:{getItem:k=>saves[k]??null,setItem:(k,v)=>{saves[k]=v},removeItem:k=>{delete saves[k]}},
  fetch:async()=>({ok:true,status:200,json:async()=>({choices:[{message:{content:""}}]})}),
  AbortController,setTimeout,clearTimeout,console
};
const sandbox=vm.createContext(ctx);
vm.runInContext(read("attribution.js")+"\n"+read("business.js")+"\n"+read("ai-diagnosis.js")+"\nthis.api=aiDiagnosis;",sandbox);
// business.js declares `let venture` in the global lexical scope, so a plain
// context property would be shadowed; assign through the same scope.
ctx.__p=p;ctx.__site=site;
vm.runInContext("venture=this.__p;focused=this.__site;",sandbox);
const api=ctx.api,before=JSON.stringify(p),beforeSite=JSON.stringify(site);
const cfg=v=>({baseUrl:"https://api.example.com/v1",model:"deepseek-chat",key:KEY,...v});

async function main(){
  // 1. ten context sections, hand-checked hotpot numbers, legacy saves
  const c=api.context();
  for(const k of KEYS)assert.ok(c[k]&&c[k].available!==false,"缺少上下文项 "+k);
  assert.equal(Object.keys(c).length,11);
  assert.equal(c.simulationNotice,"全部为演示/模拟数据，非真实经营记录");
  assert.equal(c.locationAndTrade.category,"火锅");
  assert.equal(c.locationAndTrade.address,"科技园 · 037 号铺");
  assert.equal(c.locationAndTrade.monthlyRent,15200);
  assert.equal(c.startupCapital.budget,400000);
  assert.equal(c.startupCapital.initialCash,214600);
  assert.equal(c.fitOutAndEquipment.equipment,155000);
  assert.equal(c.fitOutAndEquipment.invested,185400);
  assert.equal(c.rentAndLabor.fixed,32800);
  assert.equal(c.rentAndLabor.wages,11000);
  assert.equal(c.breakEven.target,40);                 // ceil(32800/26/32)
  assert.equal(c.breakEven.unitMargin,32);
  assert.equal(c.breakEven.capacity,54);
  assert.equal(c.simulatedTraffic.served,36);
  assert.equal(c.simulatedTraffic.footfall,1200);
  assert.equal(c.simulatedTraffic.diversion,.1);
  assert.ok(c.simulatedTraffic.kind.includes("模拟"));
  assert.equal(c.tradingDays.day,312);
  assert.equal(c.tradingDays.yearLength,312);
  assert.equal(c.tradingDays.simulatedYears,1);
  assert.equal(c.finalBalance.cash,128600);
  assert.equal(c.finalBalance.final,128600+30400+38750-400000);
  assert.equal(c.businessEvents.topCharges[0].charge,5800);
  assert.ok(c.algorithmicAttribution.ending&&c.algorithmicAttribution.biggestRisk);
  assert.equal(typeof JSON.stringify(c),"string");
  const user=JSON.parse(JSON.stringify(c));assert.equal(user.breakEven.target,40);
  const legacy={...p,log:p.log.map(r=>r.slice(0,11))};
  const oldCtx=api.context(legacy,site);
  assert.equal(oldCtx.simulatedTraffic.footfall,0);
  assert.equal(oldCtx.simulatedTraffic.served,36);
  assert.equal(oldCtx.rentAndLabor.fixed,32800);
  vm.runInContext("venture=null;focused=null;",sandbox);
  assert.ok(api.context().unavailable);
  vm.runInContext("venture=this.__p;focused=this.__site;",sandbox);
  ctx.forecast={foreign:true};assert.ok(api.context().unavailable);ctx.forecast=null;
  console.log("PASS 10 context sections, hotpot numbers and legacy saves");

  // 2. offline rules
  const a=api.localAnalysis(c);
  assert.deepEqual(Object.keys(a),["headline","evidence","options","priority"]);
  assert.equal(a.options.length,3);
  assert.match(a.headline,/撑过了第一年.*持续消耗现金/);
  assert.match(a.evidence,/需要接待 40 位顾客/);
  assert.match(a.evidence,/常态客流只有 36 人/);
  assert.match(a.evidence,/存在约 10% 的客流缺口/);
  assert.match(a.priority,/建议优先模拟/);
  assert.ok(a.options.join("").includes("重新评估租金")||a.options.join("").includes("固定支出"));
  const shifted=api.localAnalysis({...c,breakEven:{...c.breakEven,target:60},simulatedTraffic:{...c.simulatedTraffic,served:30}});
  assert.match(shifted.evidence,/需要接待 60 位顾客/);
  assert.match(shifted.evidence,/存在约 50% 的客流缺口/);
  assert.match(shifted.evidence,/常态客流只有 30 人/);
  assert.equal(api.localAnalysis({}).options.length,3);
  // The daily flow and the break-even line are different measures and must not contradict each other.
  const say=(avgNet,served,net,more={})=>api.localAnalysis({...c,breakEven:{...c.breakEven,target:40},simulatedTraffic:{...c.simulatedTraffic,avgNet,served},
    finalBalance:{...c.finalBalance,net,closed:false},tradingDays:{...c.tradingDays,day:60},...more});
  const mixed=say(-300,44,-5000);
  assert.match(mixed.headline,/客流过了保本线仍在亏钱，近 26 天平均每天净流出 ¥300/);
  assert.match(mixed.evidence,/比保本线高约 10%。这条线不含突发事件/);
  assert.match(say(-300,30,-5000).headline,/净流出 ¥300/);assert.ok(!say(-300,30,-5000).headline.includes("过了保本线"));
  assert.match(say(200,44,-5000).headline,/净流入 ¥200，还没补回之前的累计亏损/);
  assert.ok(!say(200,44,5000).headline.includes("客流缺口"));
  assert.match(say(-300,44,-5000,{tradingDays:{...c.tradingDays,day:400},finalBalance:{...c.finalBalance,closed:true,cash:-10}}).headline,/第 400 天停止营业/);
  console.log("PASS offline rules: 4 keys, 3 options, gap from context");

  // 3. escaping
  const evil={headline:'<img src=x onerror="alert(1)">',evidence:"<script>bad</script> & \"quoted\"",
    options:['<svg onload="x">',"第二条","第三条"],priority:"<b>优</b>"};
  const html=api.render(evil,"在线模型");
  assert.match(html,/<h2>AI店铺经营顾问<\/h2>/);
  assert.ok(html.includes("&lt;img")&&!html.includes("<img"));
  assert.ok(html.includes("&lt;script")&&!html.includes("<script"));
  assert.ok(html.includes("&lt;svg")&&!html.includes("<svg onload"));
  assert.ok(html.includes("以上为（在线模型）基于演示数据生成的建议"));
  assert.match(api.render(a,"本地规则"),/以上为（本地规则）/);
  assert.match(api.render(a,"本地规则"),/你可以优先尝试以下三种方案/);
  const entry=api.entry("report");
  assert.match(entry,/ai:open:report/);
  assert.match(entry,/让AI分析我的经营经历/);
  assert.match(entry,/id="aiVerdict" aria-live="polite"/);
  assert.match(entry,/ai:config/);
  assert.match(entry,/未配置接口或断网时使用本地规则诊断/);
  assert.ok(!EMOJI.test(entry)&&!EMOJI.test(html));
  assert.ok(!EMOJI.test(read("ai-diagnosis.js"))&&!EMOJI.test(read("ai-diagnosis.css")));
  console.log("PASS escaping, markup and no emoji icons");

  // 4. call: URL, headers, body and every failure branch
  const good={headline:"结论",evidence:"依据",options:["一","二","三"],priority:"建议"};
  let last;
  ctx.fetch=async(url,opt)=>{last={url,opt};return {ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify(good)}}]})}};
  assert.equal(JSON.stringify(await api.call(cfg({baseUrl:"https://api.example.com/v1/"}),c)),JSON.stringify(good));
  assert.equal(last.url,"https://api.example.com/v1/chat/completions");
  assert.equal(last.opt.method,"POST");
  assert.equal(last.opt.headers["Content-Type"],"application/json");
  assert.equal(last.opt.headers.Authorization,"Bearer "+KEY);
  const body=JSON.parse(last.opt.body);
  assert.equal(body.model,"deepseek-chat");assert.equal(body.temperature,.4);assert.equal(body.max_tokens,600);
  assert.equal(body.messages[0].role,"system");assert.equal(body.messages[1].role,"user");
  assert.ok(body.messages[0].content.includes("严格 JSON")&&!body.messages[0].content.includes(KEY));
  assert.equal(JSON.parse(body.messages[1].content).breakEven.target,40);
  assert.ok(!last.opt.body.includes(KEY),"key must stay in the header only");
  assert.ok(last.opt.signal);
  await api.call(cfg({baseUrl:"https://api.example.com/v1/chat/completions"}),c);
  assert.equal(last.url,"https://api.example.com/v1/chat/completions");
  const fail=async(stub,re)=>{ctx.fetch=stub;await assert.rejects(()=>api.call(cfg(),c),e=>{
    assert.match(e.message,re);assert.ok(!e.message.includes(KEY),"密钥不得出现在错误提示");return true})};
  await fail(async()=>({ok:false,status:401,json:async()=>({})}),/密钥无效|没有权限/);
  await fail(async()=>({ok:false,status:403,json:async()=>({})}),/密钥无效|没有权限/);
  await fail(async()=>({ok:false,status:429,json:async()=>({})}),/限流/);
  await fail(async()=>({ok:false,status:500,json:async()=>({})}),/接口返回 500/);
  await fail(async()=>({ok:true,status:200,json:async()=>{throw new Error("bad json")}}),/不是可读 JSON/);
  await fail(async()=>({ok:true,status:200,json:async()=>({choices:[{}]})}),/格式不可读/);
  await fail(async()=>({ok:true,status:200,json:async()=>({choices:[{message:{content:"随便一句话"}}]})}),/格式不可读/);
  await fail(async()=>{throw new Error("Failed to fetch")},/无法连接接口|CORS/);
  api.config.timeout=15;
  await fail((u,o)=>new Promise((_,rej)=>o.signal.addEventListener("abort",
    ()=>rej(Object.assign(new Error("aborted"),{name:"AbortError"})))),/超时/);
  api.config.timeout=15000;
  const loose=api.parse("客流缺口明显\n目前每天需要接待 40 位顾客，常态客流 36 人。\n1 重新评估租金\n2 调整人员配置\n3 验证午晚时段\n建议优先模拟降低租金后的经营结果。");
  assert.equal(loose.options.length,3);
  assert.match(loose.priority,/建议优先模拟/);
  console.log("PASS call contract, 401/403/429/timeout/network/JSON errors, loose text parse");

  // 5/6. actions, config storage and read-only ledger
  ctx.fetch=async()=>({ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify(good)}}]})});
  await api.action("open","report");
  assert.match(box.innerHTML,/AI店铺经营顾问/);
  assert.match(box.innerHTML,/以上为（本地规则）/,"未配置时走本地规则");
  await api.action("config");
  const lastModal=modals.at(-1);
  assert.equal(lastModal.t,"AI 接口设置");assert.equal(lastModal.b,"business:report");
  assert.ok(lastModal.h.includes('id="aiBase"')&&lastModal.h.includes('id="aiModel"')&&lastModal.h.includes('id="aiKey"'));
  assert.ok(lastModal.h.includes("CORS")&&lastModal.h.includes("不写入源码"));
  assert.ok(!lastModal.h.includes(KEY),"密钥不得回显到配置面板");
  $("#aiBase").value="https://api.example.com/v1";$("#aiModel").value="deepseek-chat";$("#aiKey").value=KEY;
  await api.action("save");
  assert.equal(JSON.parse(saves["nanshan.ai.diagnosis.v1"]).key,KEY);
  assert.equal(modals.at(-1).t,"report");
  assert.ok(!toasts.join("").includes(KEY));
  await api.action("open","report");
  assert.match(box.innerHTML,/以上为（在线模型）/);
  assert.ok(!box.innerHTML.includes(KEY));
  ctx.fetch=async()=>({ok:false,status:401,json:async()=>({})});
  await api.action("retry","report");
  assert.match(box.innerHTML,/密钥无效|没有权限/);
  assert.match(box.innerHTML,/以下为本机离线规则的诊断结果/);
  assert.match(box.innerHTML,/以上为（本地规则）/);
  assert.match(box.innerHTML,/ai:retry:report/);
  assert.ok(!box.innerHTML.includes(KEY)&&!toasts.join("").includes(KEY));
  $("#aiBase").value="not-a-url";await api.action("save");
  assert.match(toasts.at(-1),/http/);
  await api.action("clear");
  assert.equal(saves["nanshan.ai.diagnosis.v1"],undefined);
  assert.equal(api.readConfig().model,"deepseek-chat");
  assert.ok(api.writeConfig(cfg()));assert.equal(api.readConfig().key,KEY);
  api.clearConfig();assert.equal(api.readConfig().key,"");
  assert.equal(JSON.stringify(p),before);
  assert.equal(JSON.stringify(site),beforeSite);
  console.log("PASS actions, config panel, key secrecy and read-only venture/focused");

  // 6b. regressions: stalled body timeout, no-observation day 0, foreign entry,
  //     long key, cached verdict, CSS touch targets and long-text wrapping
  api.config.timeout=1200;
  ctx.fetch=async(u,o)=>({ok:true,status:200,json:()=>new Promise((_,rej)=>
    o.signal.addEventListener("abort",()=>rej(Object.assign(new Error("aborted"),{name:"AbortError"}))))});
  const raced=await Promise.race([
    api.call(cfg(),c).then(()=>"resolved",e=>"rejected:"+e.message),
    new Promise(r=>{const t=setTimeout(()=>r("HANG"),3000);t.unref?.()})
  ]);
  assert.notEqual(raced,"HANG","响应体挂住时必须在超时内结束，不能停在「正在生成…」");
  assert.match(raced,/^rejected:.*超时/);
  assert.ok(raced.includes("约 1 秒"),"超时秒数须由 config.timeout 生成");
  assert.ok(!raced.includes(KEY));
  api.config.timeout=15000;
  console.log("PASS stalled response body is aborted by the configured timeout");

  const day0={...p,day:0,log:[],cash:214600,net:0,orders:0,regulars:0,
    closed:false,last:null,events:[],decisions:[],journal:[]};
  ctx.__p=day0;vm.runInContext("venture=this.__p;focused=this.__site;",sandbox);
  const c0=api.context();
  assert.equal(c0.simulatedTraffic.available,false);
  assert.equal(c0.simulatedTraffic.noObservation,true);
  assert.equal(c0.simulatedTraffic.days,0);
  assert.equal(c0.simulatedTraffic.served,0);
  assert.equal(c0.simulatedTraffic.footfall,0);
  assert.match(c0.simulatedTraffic.kind,/尚无营业日结算记录/);
  assert.match(c0.simulatedTraffic.note,/无观测/);
  assert.equal(c0.tradingDays.calendar,null);
  const a0=api.localAnalysis(c0);
  assert.match(a0.headline,/尚无营业日结算记录/);
  assert.ok(!a0.headline.includes("持续消耗现金"));
  assert.match(a0.evidence,/尚无营业日结算记录/);
  assert.ok(!a0.evidence.includes("客流缺口")&&!a0.evidence.includes("100%")&&!a0.evidence.includes("需要接待"));
  assert.equal(a0.options.length,3);
  assert.match(a0.priority,/先经营几天/);
  const h0=api.render(a0,"本地规则");
  assert.ok(!/undefined|NaN|Infinity/.test(h0));
  assert.ok(!/undefined|NaN|Infinity/.test(api.render({headline:undefined,evidence:NaN,
    options:[Infinity,undefined,null],priority:""},"本地规则")));
  assert.ok(api.writeConfig(cfg()),"online config complete, so action must still stay offline");
  let fetchHit=0;ctx.fetch=async()=>{fetchHit++;throw new Error("unexpected fetch")};
  await api.action("open","report");
  assert.equal(fetchHit,0,"无观测时不得把空上下文发给在线模型");
  assert.match(box.innerHTML,/尚无营业日结算记录/);
  assert.ok(!box.innerHTML.includes("客流缺口")&&!box.innerHTML.includes("100%"));
  api.clearConfig();
  ctx.forecast={foreign:true};
  const foreignEntry=api.entry("report");
  assert.ok(!foreignEntry.includes("ai:open:report")&&!foreignEntry.includes("aiVerdict"));
  assert.match(foreignEntry,/<p class="muted/);
  ctx.forecast=null;
  $("#aiBase").value="";$("#aiModel").value="";$("#aiKey").value="x".repeat(320);
  await api.action("save");
  assert.match(toasts.at(-1),/超过 300/);
  assert.equal(saves["nanshan.ai.diagnosis.v1"],undefined,"超长密钥不得截断保存");
  $("#aiKey").value="";
  const reopened=api.entry("report");
  assert.match(reopened,/<div id="aiVerdict" aria-live="polite">[\s\S]*AI店铺经营顾问/,"重开复盘应回填最近一次结论");
  ctx.__p=p;vm.runInContext("venture=this.__p;focused=this.__site;",sandbox);
  const normal=api.context(),an=api.localAnalysis(normal);
  assert.equal(normal.simulatedTraffic.available,true);
  assert.equal(normal.breakEven.target,40);
  assert.match(an.evidence,/需要接待 40 位顾客/);
  assert.match(an.evidence,/存在约 10% 的客流缺口/);
  assert.equal(an.options.length,3);
  api.writeConfig(cfg());
  ctx.fetch=async()=>{await new Promise(r=>setTimeout(r,25));
    return {ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify(good)}}]})}};
  const inFlight=api.action("open","report");
  await api.action("config");
  await inFlight;
  assert.ok(!box.innerHTML.includes("以上为（在线模型）"),"过期响应不得写入");
  assert.ok(!toasts.at(-1).includes("复盘弹窗已关闭"),"不得出现误导性提示");
  api.clearConfig();
  const css=read("ai-diagnosis.css");
  assert.ok(css.includes(".ai-config .link{min-height:44px}"));
  assert.match(css,/\.ai-config \.link\{[^}]*min-height:44px\}/);
  assert.ok((css.match(/overflow-wrap:anywhere/g)||[]).length>=5);
  const inputRule=(css.match(/\.ai-config input\{[^}]*\}/)||[""])[0];
  assert.match(inputRule,/min-height:44px/);assert.match(inputRule,/font-size:16px/);
  const narrow=css.slice(css.indexOf("@media(max-width:759px)"));
  assert.match(narrow,/min-height:44px/);
  assert.match(narrow,/\.ai-config \.link\{min-height:44px\}/);
  assert.ok(css.includes("#aiVerdict:empty{display:none}"));
  console.log("PASS day-0 no-observation, foreign entry, long key, cached verdict, CSS gates");

  // 6c. cache identity: no cross-shop / stale-day replay, no stale in-flight write
  api.clearConfig();
  ctx.fetch=async()=>{throw new Error("unexpected fetch")};
  await api.action("open","report");
  assert.match(box.innerHTML,/需要接待 40 位顾客/);
  const sameCtx=api.entry("report");
  assert.match(sameCtx,/<div id="aiVerdict" aria-live="polite">[\s\S]*AI店铺经营顾问/,"同一上下文重开仍回填");
  assert.match(sameCtx,/需要接待 40 位顾客/);
  const other={...p,id:9001,cash:999999,day:100,crew:0},otherSite={...site,id:9001,rent:30000};
  ctx.__p=other;ctx.__site=otherSite;vm.runInContext("venture=this.__p;focused=this.__site;",sandbox);
  assert.notEqual(api.context().breakEven.target,40);
  const switched=api.entry("report");
  assert.ok(!switched.includes("AI店铺经营顾问"),"换店后不得回填旧结论");
  assert.ok(!switched.includes("需要接待 40 位顾客")&&!switched.includes("128,600"));
  assert.match(switched,/<div id="aiVerdict" aria-live="polite"><\/div>/);
  ctx.__p=day0;ctx.__site=site;vm.runInContext("venture=this.__p;focused=this.__site;",sandbox);
  await api.action("open","report");
  assert.match(box.innerHTML,/尚无营业日结算记录/);
  assert.match(api.entry("report"),/尚无营业日结算记录/);
  const advanced={...day0,day:30,log:p.log.slice(0,26)};
  ctx.__p=advanced;vm.runInContext("venture=this.__p;focused=this.__site;",sandbox);
  assert.equal(api.context().simulatedTraffic.days,26);
  const moved=api.entry("report");
  assert.ok(!moved.includes("尚无营业日结算记录"),"时间推进后不得回填过期结论");
  assert.ok(!moved.includes("AI店铺经营顾问"));
  assert.match(moved,/<div id="aiVerdict" aria-live="polite"><\/div>/);
  ctx.__p=p;ctx.__site=site;vm.runInContext("venture=this.__p;focused=this.__site;",sandbox);
  api.writeConfig(cfg());
  let release;
  ctx.fetch=async()=>{await new Promise(r=>{release=r});
    return {ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify(good)}}]})}};
  box.innerHTML="";toasts.length=0;
  const slowOpen=api.action("open","report");
  for(let i=0;i<5&&!release;i++)await Promise.resolve();
  assert.ok(release,"fetch 桩应已挂住请求");
  ctx.__p={...p,day:p.day+1};vm.runInContext("venture=this.__p;focused=this.__site;",sandbox);
  release();
  await slowOpen;
  assert.ok(!box.innerHTML.includes("AI店铺经营顾问"),"身份变化后不得写入在途旧结论");
  assert.ok(!box.innerHTML.includes("以上为（在线模型）"));
  assert.equal(toasts.join(""),"","不得出现误导性 flash");
  const after=api.entry("report");
  assert.ok(!after.includes("AI店铺经营顾问")&&!after.includes(good.headline),"缓存不得被在途旧结论污染");
  // in-flight ONLINE ERROR + identity change must not flash the old shop's error
  let rejectRelease;
  ctx.fetch=async()=>{await new Promise(r=>{rejectRelease=r});return {ok:false,status:401,json:async()=>({})}};
  box.innerHTML="";toasts.length=0;
  const errOpen=api.action("open","report");
  for(let i=0;i<5&&!rejectRelease;i++)await Promise.resolve();
  assert.ok(rejectRelease,"错误桩应已挂住请求");
  ctx.__p={...p,day:p.day+2};vm.runInContext("venture=this.__p;focused=this.__site;",sandbox);
  rejectRelease();
  await errOpen;
  assert.equal(toasts.join(""),"","身份变化后不得弹出上一家店的失败提示");
  assert.ok(!box.innerHTML.includes("AI店铺经营顾问"),"错误降级也不得写入过期结论");
  assert.ok(!api.entry("report").includes("AI店铺经营顾问"),"错误降级不得污染缓存");
  api.clearConfig();
  ctx.__p=p;vm.runInContext("venture=this.__p;focused=this.__site;",sandbox);
  console.log("PASS cache identity: cross-shop, day advance, same-context refill, in-flight guard");

  // 7/8. mount points and built artifacts
  assert.ok(read("forecast.js").includes("aiDiagnosis.entry("));
  assert.ok(read("main.js").includes('case "ai"'));
  assert.ok(read("build.cjs").includes("ai-diagnosis.js"));
  assert.ok(read("build.cjs").includes("ai-diagnosis.css"));
  for(const file of ["dist/index.html","../Start.html"]){
    const out=fs.readFileSync(__dirname+"/"+file,"utf8");
    assert.ok(!out.includes(KEY));
    assert.ok(!/sk-[a-z0-9]{20,}/i.test(out));
    assert.ok(!/api[_-]?key\s*[:=]\s*["'][^"']{12,}/i.test(out));
    assert.ok(out.includes("aiDiagnosis.entry("));
    assert.ok(out.includes(".ai-verdict")&&out.includes("AI店铺经营顾问"));
    // The support centre uses the text marks ✓ and ☑, so only pictographs are ruled out here.
    assert.ok(!/[\u{1F300}-\u{1F9FF}]/u.test(out));
    assert.ok(!out.includes("</"+"script><script"),"no broken script boundary");
  }
  console.log("PASS mount points and both HTML artifacts contain no key");
}
main().then(()=>console.log("PASS AI diagnosis: context, rules, render, call, actions, build")).catch(e=>{console.error(e);process.exit(1)});
