// v0.7 checks. They run the built page's own code against a stub document.
const fs=require("node:fs"),assert=require("node:assert/strict");
const app=fs.readFileSync("dist/index.html","utf8").split("<script>")[1].split("</script>")[0];
const noop=()=>{},pen=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(t,k)=>t[k]||noop,set:()=>true});
const dom={},listeners={},saves={};
const make=id=>({hidden:["#map","#time","#skip","#story","#scout"].includes(id),getContext:k=>k==="2d"?pen:null,dataset:{},offsetHeight:44,offsetWidth:130,clientWidth:1080,clientHeight:648,offsetTop:0,
  style:{setProperty:noop},addEventListener:(k,f)=>listeners[id+k]=f,classList:{add:noop,remove:noop,toggle:noop},getBoundingClientRect:()=>({left:0,top:0,right:10,bottom:10}),querySelector:()=>make("in"),
  parentElement:{},children:new Proxy([],{get:(t,k)=>t[k]??=make("child")}),replaceChildren:noop,insertAdjacentHTML(_,h){this.innerHTML=(this.innerHTML||"")+h},setAttribute:noop,append:noop,remove:noop,focus:noop,blur:noop,close(){this.open=false},showModal(){this.open=true}});
globalThis.document=Object.assign(make("doc"),{querySelector:k=>dom[k]??=make(k),querySelectorAll:()=>[],createElement:()=>make("new"),body:make("body")});
Object.assign(globalThis,{addEventListener:noop,requestAnimationFrame:f=>{f(performance.now()+9000);return 0},cancelAnimationFrame:noop,innerWidth:1080,devicePixelRatio:1,matchMedia:()=>({matches:true}),confirm:()=>true,
  localStorage:{getItem:k=>saves[k]??null,setItem:(k,v)=>saves[k]=v}});
const click=a=>listeners.docclick({target:{closest:()=>({dataset:{a},closest:()=>false})}});
async function tests(){
  const pass=name=>console.log("ok  "+name),strip=p=>{const o=copy(p);for(const k of ["origin","quip","said","epitaph"])delete o[k];return o};
  const open=(site,k=1,extra={})=>{const p=startTrading({...newPlan(site,k,400000),...extra},site,new Date(2026,2,1));p.origin=originOf(p);return p};
  const sample=all.filter((s,i)=>i%89===0);
  const history=JSON.stringify(all.map(s=>[s.id,s.rent,s.h]));

  for(const s of sample.slice(0,12)){
    const p=open(s,s.id%12),a=forecastNow(p,s,365,1),b=forecastNow(p,s,365,1);
    assert.deepEqual(a,b);assert.equal(p.day,0);
  }pass("same seed and input, same result; a forecast leaves the save untouched");

  for(const [i,s] of sample.slice(0,16).entries()){
    const p=open(s,i%12),fast=forecastNow(p,s,120,i%4);
    const slow=beginRun(p,i%4);
    while(!slow.closed&&slow.day<120&&slow.running){settleDay(slow,s);policyStep(slow,s)}
    assert.deepEqual(strip(fast),strip(endRun(slow)));
    const later=await forecastLater(p,s,120,i%4,{});assert.deepEqual(strip(later),strip(fast));
  }
  assert.equal(await forecastLater(open(sample[0]),sample[0],"life",1,{cancelled:true}),null);
  pass("fast forecast equals day-by-day settlement, and can be cancelled");

  let entered=0,entrants=0;
  for(const s of sample){
    const k=s.id%12,p=open(s,k);
    for(let day=1;day<400;day+=13){
      const list=rivalsAt(p,s,day),{share,demand}=competition(100,list);
      assert.ok(share>0&&share<=1&&demand>=0&&demand<=100);
    }
    const early=rivalsAt(p,s,0),late=rivalsAt(p,s,40);
    if(late.length>early.length){entrants++;if(competition(1000,late).demand<competition(1000,early).demand)entered++}
    const free=replay(p,{lab:{noRivals:true}},30);assert.ok(free.log.every(r=>r[9]===0));
  }
  assert.ok(entrants>20);assert.equal(entered,entrants);pass("rivals entering lower demand, diversion stays within 0–100%");

  for(const s of sample){
    const p=open(s,s.id%12,{deal:s.id%3}),run=forecastNow(p,s,"life",s.id%4),f=finances(run,s),b=run.book;
    if(planIssue({...newPlan(s,s.id%12,400000),deal:s.id%3},s.rent))continue;
    assert.equal(run.cash,p.cash+run.net+run.topups);
    assert.equal(run.net,b.revenue-b.raw-b.overhead-b.loss-b.franchise-b.outreach-b.interest);
    assert.equal(run.log.reduce((a,r)=>a+r[1],0),run.net);assert.equal(run.log.length,run.day);
    assert.equal(p.cash+f.invested,run.budget);
    assert.equal(f.final,run.cash+f.depositBack+f.resale-run.budget-run.topups);
    assert.ok(run.topups<=loanCap);assert.ok(run.day<=horizonCap);
    assert.equal(run.events.reduce((a,e)=>a+e.charge,0),b.loss);
    assert.equal(new Set(run.events.map(e=>e.day+e.event)).size,run.events.length);
    for(let i=1;i<run.log.length;i++)assert.equal(run.log[i][0],run.log[i-1][0]+1);
    if(run.closed){const was=JSON.stringify(run);settleDay(run,s);assert.equal(decide(run,"crew",1),false);assert.equal(JSON.stringify(run),was)}
    const e=ending(run,s);assert.equal(e.failed,run.closed);
  }pass("cash, deposit and equipment reconcile; events charge once; closed shops stop trading");

  {const s=sample[3],p=open(s),q=copy(p);
    for(let i=0;i<60&&p.running;i++){settleDay(p,s);if(i===20){p.running=false;const c=p.cash;settleDay(p,s);settleDay(p,s);assert.equal(p.cash,c);p.running=true}}
    for(let i=0;i<60&&q.running;i++)settleDay(q,s);
    assert.deepEqual(p,q)}pass("pausing and resuming never settles a day twice");

  {const alive=[0,0,0,0],fund=[0,0,0,0],spend=[0,0,0,0],hire=[0,0,0,0];
    for(const s of sample)for(let n=0;n<4;n++){
      const run=forecastNow(open(s,s.id%12),s,"life",n);
      alive[n]+=run.day;fund[n]+=run.topups;spend[n]+=run.book.outreach/run.day;hire[n]+=run.log.reduce((a,r)=>a+r[11],0)/run.day;
    }
    assert.equal(fund[0],0);assert.ok(fund[1]>0&&fund[3]>0);assert.ok(spend[2]>spend[1]&&spend[3]===0);
    assert.ok(hire[2]>hire[1]&&hire[1]>=hire[0]&&hire[3]===0);assert.equal(new Set(alive).size,4);
    console.log("    平均寿命",policies.map((q,n)=>q.name+" "+Math.round(alive[n]/sample.length)).join("，"))}
  pass("policies change hiring, marketing, funding and survival");

  {const s=sample[5];let p=open(s,4,{crew:1});
    for(let i=0;i<30;i++)settleDay(p,s);decide(p,"strategy",1);decide(p,"crew",2);
    for(let i=0;i<20&&p.running;i++)settleDay(p,s);
    p=forecastNow(p,s,60,1);
    const same=replay(p,{},p.day,true);
    assert.deepEqual([same.day,same.cash,same.net,same.orders,same.crew],[p.day,p.cash,p.net,p.orders,p.crew]);
    const list=compareRuns(p,s);assert.ok(list.length>=6);
    for(const c of list.filter(c=>!c.issue&&!c.change.site&&!c.change.plan?.k)){
      const mine=new Set(p.events.filter(e=>e.group==="天气").map(e=>e.day+e.event)),end=Math.min(p.day,c.run.day);
      for(const e of c.run.events)if(e.group==="天气"&&e.day<=end)assert.ok(mine.has(e.day+e.event));
    }}pass("counterfactuals replay the original exactly and share the same shocks");

  {assert.ok(remarks.length>=150);assert.equal(new Set([...remarks.filter(r=>r.stage!=="event").map(r=>r.text.toString()),...Object.values(eventLines)]).size,remarks.length);
    let seen=0;const used=new Set(),names=Object.keys(eventLines),known=new Set([...shocks.map(x=>x.event),"总部要求更换指定设备"]);
    assert.ok(names.every(n=>known.has(n)));
    for(const s of sample)for(const n of [0,1,2,3]){
      const p=open(s,(s.id+n)%12,{deal:planIssue({...newPlan(s,(s.id+n)%12,400000),deal:n%3},s.rent)?0:n%3}),run=forecastNow(p,s,[30,90,365,"life"][n],n),f=shopFacts(run,s),heard=[];
      for(const stage of ["run","rival",endStage(run)])for(let j=0;j<4;j++){
        const text=remark(f,stage,s.id+j,heard);assert.ok(text&&!/undefined|NaN|Infinity/.test(text),text);
        seen++;used.add(text.replace(/[\d,.]+/g,"#"));
      }
      const last=run.events.at(-1);
      if(last){const text=remark({...f,latest:last.event},"event",1);
        if(text)assert.equal(text,eventLines[last.event]);
        else assert.ok(!eventLines[last.event])}
      if(run.events.length)assert.equal(remark({...f,latest:"没有发生的事"},"event",1),"");
      assert.ok(!run.closed||!remarks.some(r=>r.stage==="end"&&r.test(f)&&/加盟|总部/.test(r.text(f))&&!run.deal));
    }
    for(const s of sample)for(const k of [0,1,2,8]){const e={...evaluate(s,newPlan(s,k,250000)),k},t=remark(siteFacts(e),"site",s.id);assert.ok(t&&!/undefined|NaN/.test(t),t)}
    console.log("    "+remarks.length+" 条锐评，抽样 "+seen+" 次出现 "+used.size+" 种")}
  pass("remarks follow real facts and events");

  {const list=recommend(newPlan(demo,1,250000),demo.p);assert.equal(list.length,3);
    assert.equal(new Set(list.map(o=>o.s.id)).size,3);assert.ok(list.every(o=>!o.s.h[4]&&o.initial>=0));
    assert.ok(list[0].fixed<list[1].fixed);assert.ok(list[1].footfall>list[0].footfall);
    assert.ok(siteProfile(list[2].s).changes>=siteProfile(list[0].s).changes);
    // Categories read the same street differently.
    const order=k=>sample.map(s=>[evaluate(s,newPlan(s,k,400000)).demand/tradeTypes[k][8],s.id]).sort((a,b)=>b[0]-a[0]).slice(0,10).map(x=>x[1]).join();
    assert.notEqual(order(1),order(7));assert.equal(layerList.length,13);
    for(const L of layerList.slice(1)){assert.ok(["参与结算","仅供参考","由结算参数推算"].includes(L.use));
      const v=sample.map(s=>L.get({...evaluate(s,newPlan(s,1,250000)),k:1}));assert.ok(v.every(Number.isFinite));assert.ok(new Set(v).size>1,L.name)}
    assert.equal(zones.length,7);assert.ok(all.some(s=>siteProfile(s).zone===QUIET&&siteProfile(s).total>0))}
  pass("three distinct candidates, twelve layers, unknown areas keep a base crowd");

  // The interface itself, with reduced motion so that nothing waits.
  click("visit:2036:4");click("scout:start");assert.ok(scouting?.flat);click("scout:find");assert.equal(scouting.list.length,3);
  $("#deal").value=0;
  const target=scouting.list[0].s;click("scout:pick:"+target.id);click("scout:compare");click("scout:pick:"+scouting.list[1].s.id);click("scout:compare");
  assert.equal(scouting.compare.length,2);click("scout:pick:"+target.id);click("scout:history");click("scout:open");
  assert.equal(scouting,null);assert.equal(focused,target);assert.ok(preview);
  tradeAction("open");const p=businesses.get(target.id);assert.ok(p&&p.origin);
  const before=JSON.stringify(strip(p));
  click("business:forecast");assert.ok(forecast);assert.equal(businessTimer,null);
  click("business:policy:1");await startForecast(90);assert.equal(forecast.phase,"result");assert.equal(businessTimer,null);
  assert.equal(JSON.stringify(strip(businesses.get(target.id))),before);
  click("business:report");for(const part of ["经营利润","剩余现金","退出总盈亏","完整账目与记录"])assert.ok(D.innerHTML.includes(part));assert.equal((D.innerHTML.match(/class="primary/g)||[]).length,1,"复盘页只有一个主按钮");click("business:whatif");click("close");
  click("business:dismiss");assert.equal(forecast,null);assert.equal(JSON.stringify(strip(venture)),before);assert.notEqual(businessTimer,null);
  click("business:forecast");click("business:luck");await startForecast(30);assert.ok(forecast.foreign);click("business:adopt");assert.ok(forecast);click("business:dismiss");
  click("business:forecast");await startForecast(90);const day=forecast.run.day;click("business:adopt");
  assert.equal(venture.day,day);assert.equal(businesses.get(target.id).day,day);
  click("business:undo");assert.equal(JSON.stringify(strip(venture)),before);
  pass("scout, open, forecast, discard, adopt and restore");

  venture.crew=0;while(!venture.closed&&venture.day<30)settleDay(venture,focused);
  if(!venture.closed)click("business:retire");assert.ok(venture.closed);
  click("business:keep");assert.equal(memorials.length,1);click("business:keep");assert.equal(memorials.length,1);
  assert.equal(memorials[0].name,venture.name);assert.ok(memorials[0].quip);
  saves["nanshan.memorial.v1"]=JSON.stringify([...memorials,{name:"坏卡"},null]);loadMemorials();assert.equal(memorials.length,1);
  click("business:elsewhere");assert.ok(scouting);click("scout:back");assert.equal(scouting,null);
  assert.equal(JSON.stringify(all.map(s=>[s.id,s.rent,s.h])),history);pass("memorial cards are separate and the street archive is unchanged");

  // A v0.6 save has none of the new fields.
  const s=byId(3010),old={...newPlan(s,0,250000),cash:91234,net:-3200,orders:812,day:19,running:false,speed:3,regulars:4,last:null,topups:0,strategy:1,journal:[]};
  saves["nanshan.virtual.shops.v1"]=JSON.stringify([old]);businesses.clear();loadTrades();
  const q=businesses.get(3010);assert.deepEqual([q.cash,q.day,q.orders,q.speed],[91234,19,812,3]);
  const run=forecastNow({...q},s,30,1);assert.ok(run.day>19);assert.equal(finances(run,s).partial,true);
  assert.equal(whatIfs(run,s).some(c=>c.change.plan||c.change.site),false);clearInterval(businessTimer);
  pass("v0.6 saves load, forecast and explain what cannot be replayed");
}
const body=app.slice(0,app.lastIndexOf("})();")).replace("(()=>{","return (()=>{");
new Function("assert","click","saves",body+"\nreturn ("+tests.toString()+")()})();")(assert,click,saves)
  .then(()=>{console.log("v0.7 checks passed");process.exit(0)},e=>{console.error(e);process.exit(1)});
