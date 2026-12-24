// v0.8 checks. They run the built page's own code against a stub document.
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
  clearInterval(beat);
  const pass=name=>console.log("ok  "+name),archive=JSON.stringify(all.map(s=>[s.id,s.rent,s.h]));
  const open=(site,k=1,extra={})=>{const p=startTrading({...newPlan(site,k,400000),...extra},site,new Date(2026,2,1));p.origin=originOf(p);return p};
  const sample=all.filter((s,i)=>i%89===0);

  {const own=talks.flatMap(t=>t.lines.map(l=>l.line));
    assert.ok(talkCount()>=500&&new Set(own).size>=500);assert.ok(talks.filter(t=>t.lines.length>1).length>150);
    const calm=talks.filter(t=>["life","morning","noon","night","weather","buyer","old"].includes(t.topic)).length;
    console.log("    "+talkCount()+" 条台词，"+talks.length+" 组对话，其中日常 "+calm+" 组");
    for(const t of talks)for(const l of t.lines)assert.ok(l.role==="y"||seats[l.role],l.role);
    for(const group of [eventTalk,ledgerTalk])for(const row of Object.values(group).flat())assert.ok(parseTalk(row).every(l=>seats[l.role]&&l.line));}
  pass("dialogue: size, uniqueness and speaker roles");

  {assert.ok(agents.length>=60);assert.equal(new Set(agents.map(a=>a.id)).size,agents.length);assert.equal(new Set(agents.map(a=>a.nick)).size,agents.length);
    for(const a of agents){assert.ok(a.nick&&roleName[a.role]&&districts[a.area]&&a.temper&&a.style&&a.tone&&cashWord[a.state]&&Array.isArray(a.history));assert.ok(agentById.has(a.ties.friend)&&a.ties.friend!==a.id)}
    assert.ok(new Set(agents.map(a=>a.role)).size>=13);}
  pass("agents: 60+ persistent identities with state, history and ties");

  {// Two thousand turns of talk and life. Nobody speaks out of character.
    click("visit:1097:4");let n=0,everydayTalk=0;const last=[];
    for(let i=0;i<2000;i++){
      if(i%5===0)stepLife();
      const topic=[...everyday,...shopTalk][i%20],hit=pickTalk(topic);
      if(!hit){if(i%20===0)chatState.used.splice(0,60);continue}
      for(const l of hit.t.lines){const a=hit.roles[l.who];if(l.role!=="y")assert.ok(present(a)&&seats[l.role](a),topic+l.role+a.state)}
      assert.ok(!last.slice(-60).includes(hit.t.id));last.push(hit.t.id);n++;
      const roles=hit.roles;for(const l of hit.t.lines){const text=fillLine(l.line,fillFor(roles,roles[l.who],{}));assert.ok(!/[{}]|undefined/.test(text),text)}
    }
    assert.ok(n>800);for(const s of ["shut","plan","hot"])assert.ok(agents.some(a=>a.state===s),s);
    assert.ok(agents.every(a=>a.history.length<=12));}
  pass("a closed owner never speaks as an open one, topics do not repeat soon");

  {// What the map shows for a rival is what the ledger counts, on every day.
    let seen=new Set();
    for(const s of sample.slice(0,24)){const p=open(s,s.id%12);
      for(let day=0;day<260;day+=3){const list=rivalsAt(p,s,day);
        for(const id of ledgerSites(p,s).keys()){const f=rivalFace(p,s,id,day),r=list.find(x=>x.id===id);seen.add(f.state);
          if(r?.direct){assert.ok(trades(f));assert.equal(f.k,p.k);assert.equal(f.price,r.price);assert.equal(f.state==="promo",r.promo)}
          else if(!r)assert.ok(!trades(f)||f.k!==p.k&&!competes(p.k,f.k)||day<ledgerSites(p,s).get(id).start)}}}
    for(const s of ["open","new","promo","lease"])assert.ok(seen.has(s),s);}
  pass("rival kiosks match the ledger in state, category and price");

  {let promos=0;
    for(const s of sample.slice(0,20)){const p=open(s,s.id%12),a=forecastNow(p,s,120,1),b=forecastNow(p,s,120,1);assert.deepEqual(a.street,b.street);
      for(const e of a.street){const row=a.log.find(r=>r[0]===e.day);assert.equal(row[9],e.after);assert.ok(e.kind!=="promo"||e.after>=e.before)}
      promos+=a.street.filter(e=>e.kind==="promo").length;
      const again=replay(a,{},a.day,true);assert.deepEqual([again.cash,again.street.length],[a.cash,a.street.length]);
      const old=copy(p);delete old.rulesFrom;assert.ok(rivalsAt(old,s,60).every(r=>!r.promo));}
    assert.ok(promos>20)}
  pass("sales are deterministic, move diversion and replay exactly");

  {// Live days publish the ledger's own events. Forecasts publish nothing.
    click("visit:1097:4");click("trade");tradeAction("open");const p=venture;bulletin.length=0;
    for(let i=0;i<30&&!p.closed&&p.cash>=0;i++){settleDay(p,focused);publishDay(p)}
    const shown=bulletin.filter(e=>e.scope==="street"&&e.kind!=="takeover");assert.deepEqual(shown.map(e=>[e.day,e.kind,e.before,e.after]),p.street.map(e=>[e.day,e.kind,e.before,e.after]));
    for(const e of bulletin.filter(e=>e.kind==="loss"))assert.ok(p.events.some(x=>x.day===e.day&&x.event===e.event&&x.charge===e.charge));
    assert.equal(bulletin.filter(e=>e.kind==="loss").length,p.events.filter(e=>e.charge).length);
    assert.ok(chatState.queue.length<=3);
    const events=eventCount,logged=chatLog.length;p.running=true;click("business:forecast");click("business:policy:1");await startForecast(365);
    assert.equal(eventCount,events);assert.equal(chatLog.length,logged);
    click("business:adopt");assert.equal(eventCount,events+1);assert.ok(chatLog.length-logged<=2);assert.ok(chatState.queue.length<=3);
    assert.ok(chatLog.some(m=>/第 \d+–\d+ 天/.test(m.text)));}
  pass("one event feeds every view, 365 forecast days add one digest");

  {const p=venture,before=JSON.stringify(p),locked=[...ledgerSites(p,focused).keys()];const kinds0=new Set();
    for(let i=0;i<1500;i++)for(const e of stepNeighbours()){kinds0.add(e.kind);assert.equal(e.scope,"world");assert.ok(!locked.includes(e.site)&&e.site!==p.id);assert.ok(!competes(p.k,e.k)||e.kind!=="open"&&e.kind!=="takeover")}
    assert.equal(JSON.stringify(p),before);assert.equal(JSON.stringify(all.map(s=>[s.id,s.rent,s.h])),archive);
    for(const k of ["promo","close","takeover","broke"])assert.ok(kinds0.has(k),k);assert.ok(tenancy.size<=121);}
  pass("neighbours live on their own and touch neither ledger nor archive");

  {click("business:back");click("timeline");click("year:1");assert.ok(historic()&&nostalgic());refreshStands();
    assert.ok(standList.length>2);for(const o of standList)assert.deepEqual(faceOf(o.s),{...archiveFace(o.s,1),past:true});
    assert.equal(stepHeat(100),0);click("year:4");click("timeline");assert.ok(!historic())}
  pass("older years show the archive only");

  for(const id of [2036,1097,5492,7087]){
    enter(byId(id),4);prepareMesh();prefs.motion=true;const real=globalThis.matchMedia;globalThis.matchMedia=()=>({matches:false});
    resetCrowd();gridWait=0;const last=new Map();let far=0,seen=0;
    for(let i=0;i<2500;i++){stepCrowd(.04);
      for(const g of people){const q=last.get(g);if(q)far=Math.max(far,Math.hypot(g.x-q[0],g.y-q[1]));last.set(g,[g.x,g.y]);seen++;
        if(g.state==="walk")assert.ok(grid.cost[gridCell(g.x,g.y)]>0,"inside a building")}}
    assert.ok(seen>1000&&far<.25&&people.length<=crowdMax());globalThis.matchMedia=real;resetCrowd();
  }pass("people stay outside buildings and never jump");

  {const say=t=>{chatState.replies=[];assert.ok(sendMine(t));return chatState.replies.map(r=>r.text)};
    assert.equal(sendMine("   "),false);
    assert.ok(say("你们是真人吗")[0].includes("没有真人在线"));assert.equal(say("不想活了")[0],crisisReply);assert.equal(chatState.ctx,null);
    say("房租太高了");assert.equal(chatState.ctx.topic,"rent");say("嗯嗯那怎么办");assert.equal(chatState.ctx.topic,"rent");assert.equal(chatState.ctx.turn,1);
    say("x".repeat(500));assert.equal(chatLog.at(-1).text.length,120);
    for(let i=0;i<400;i++)post({text:"测试 "+i,ch:"near",kind:"talk",who:"a1",nick:"n",tone:"#112233",role:"own"});assert.equal(chatLog.length,logCap);}
  pass("replies keep the topic, admit being simulated, and the log is capped");

  {const s=agents[3];setState(s,"shut");saveWorld();const kept=saves[worldKey];assert.ok(kept.length<60000);
    s.state="ok";tenancy.clear();chatLog.length=0;loadWorld();assert.equal(s.state,"shut");assert.ok(tenancy.size>0&&chatLog.length===60);
    for(const bad of ["","{","null","[]",'{"v":1,"people":[["a1","bogus",1,2]],"shops":[[1]],"chat":[{"text":5}]}','{"v":1,"people":5,"shops":"x","chat":{}}']){saves[worldKey]=bad;saves[prefsKey]=bad;loadWorld()}
    // A v0.7 save has no street rules. Its past must not change.
    const site=byId(4003),p=open(site,1);delete p.rulesFrom;delete p.street;delete p.origin.rulesFrom;delete p.origin.street;for(let i=0;i<25;i++)settleDay(p,site);delete p.street;
    saves[tradeKey]=JSON.stringify([p]);businesses.clear();loadTrades();const q=businesses.get(4003);
    assert.equal(q.rulesFrom,25);assert.equal(replay(q,{},25,true).cash,p.cash);}
  pass("world and older saves load, damaged data is ignored");
  console.log("    渲染 "+backend);
}
const body=app.slice(0,app.lastIndexOf("})();")).replace("(()=>{","return (()=>{");
new Function("assert","click","saves",body+"\nreturn ("+tests.toString()+")()})();")(assert,click,saves)
  .then(()=>{console.log("v0.8 checks passed");process.exit(0)},e=>{console.error(e);process.exit(1)});
