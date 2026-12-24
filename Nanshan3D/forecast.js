// Forecast controls, the time-lapse, endings and post-mortems. A forecast
// never touches the save until the player adopts it.
let forecast=null, lastPolicy=1;
const undoKey="nanshan.forecast.undo.v1", undos=new Map();
function readUndos(){
  if(readUndos.done)return;readUndos.done=true;
  try{for(const p of JSON.parse(localStorage.getItem(undoKey)||"[]"))if(Number.isInteger(p?.id)&&Number.isInteger(p.day)&&businesses.has(p.id))undos.set(p.id,p)}catch{}
}
const undoOf=id=>{readUndos();return undos.get(id)};
function writeUndos(){try{localStorage.setItem(undoKey,JSON.stringify([...undos.values()].slice(-3)))}catch{}}
function dropUndo(id){readUndos();if(undos.delete(id))writeUndos()}
const spans=[[30,"推演 30 天"],[90,"推演 90 天"],[365,"推演 365 天"],["life","看看我能活多久"]];
function forecastAction(action,x){
  const f=forecast;
  if(!f){
    if(preview||venture.closed||venture.cash<0)return flash("现金不足时先补资，再推演");
    staffMenu=false;rivalFocus=null;
    forecast={p:venture,policy:lastPolicy,seed:venture.seed??venture.id,phase:"setup",token:{}};
    // The live clock is parked for as long as a forecast is on screen.
    scheduleTrades();
    return showForecast();
  }
  if(action==="back"){leaveForecast();return returnToStreet()}
  if(action==="look"||action==="rival")return inspectRival(+x);
  if(action==="policy"&&f.phase==="setup"){f.policy=lastPolicy=+x;return showForecast()}
  if(action==="luck"&&f.phase==="setup"){f.seed=(f.seed*7+1013)%99991;return showForecast()}
  if(action==="span"&&f.phase==="setup")return startForecast(spans[+x][0]);
  if(action==="skip"&&f.phase==="film")return showResult();
  if(action==="again"){venture=f.p;f.phase="setup";f.token={};f.run=null;shutter=1;paintYear=-1;return showForecast()}
  if(action==="adopt"&&f.phase==="result"&&!f.foreign)return adoptForecast();
  if(action==="dismiss")leaveForecast();
}
function leaveForecast(){
  const f=forecast;if(!f)return;
  f.token.cancelled=true;forecast=null;filmOff();shutter=1;
  venture=f.p;
  settleView(renderLedger);scheduleTrades();
}
function settleView(fill){
  fill();updateTradePin();prepare();Object.assign(view,tradeCamera());paintYear=-1;draw();
}
function showForecast(){
  const f=forecast,own=f.p.seed??f.p.id,crew=policies[f.policy];
  settleView(()=>{$("#tradeBar").innerHTML='<div class="tradeNews"><span>实时经营已暂停 · 从第 '+f.p.day+' 天往后推</span>'+tradeButton("dismiss","返回","plain")+'</div>'+
    '<div class="forecastSetup"><div class="policyRow" role="group" aria-label="自动经营策略">'+policies.map((q,i)=>tradeButton("policy:"+i,q.name,i===f.policy?"on":"",'aria-pressed="'+(i===f.policy)+'"')).join("")+
    '</div><p class="hint">'+crew.note+'。</p><div class="spanRow">'+spans.map(([,t],i)=>tradeButton("span:"+i,t,i===3?"accent":"")).join("")+
    '</div><p class="hint">'+(f.seed===own?"沿用这家店原本的运气，结果可以采用。":"平行世界的运气 #"+f.seed+"，只能看，不能采用。")+tradeButton("luck","换一批运气","link")+"</p></div>"});
}
async function startForecast(days){
  const f=forecast,token=f.token={},base=copy({...f.p,origin:undefined});
  base.origin=f.p.origin;f.foreign=f.seed!==(f.p.seed??f.p.id);
  if(f.foreign)base.seed=f.seed;
  f.phase="running";f.days=days;
  const run=await forecastLater(base,focused,days,f.policy,token);
  if(!run||forecast!==f||token.cancelled)return;
  // Policy bookkeeping aside, the run is the same day-by-day settlement.
  f.run=run;
  run.quip=run.closed?"":remark(shopFacts(run,focused),endStage(run),run.id,run.said);
  if(reducedMotion()||document.hidden||run.day===f.p.day)showResult();
  else startFilm();
}
// ---- Time-lapse ---------------------------------------------------------
const seasonTint={春:[196,222,170],夏:[255,226,150],秋:[238,180,112],冬:[176,200,220]};
function filmOff(){
  cancelAnimationFrame(filmOff.frame);
  $("#filmSky").hidden=true;$("#tradePin").style.filter="";M.classList.remove("filming");
}
function startFilm(){
  const f=forecast,run=f.run,rows=run.log.filter(r=>r[0]>f.p.day),n=rows.length;
  const length=Math.min(6000,3000+3000*Math.sqrt(n/horizonCap)),sky=$("#filmSky");
  // Surface the costliest moments, spaced so each can be read.
  const events=run.events.filter(e=>e.day>f.p.day),openings=[];
  for(const r of rivalsAt({...run,strategy:0},focused,horizonCap*2).concat(rivalsAt({...run,strategy:0},focused,20)))
    if(r.start>f.p.day&&!openings.some(o=>o.day===r.start))openings.push({day:r.start,text:r.d+" 米外"+r.name+"开张"});
  const choices=run.decisions.filter(d=>d.day>f.p.day&&d.by==="auto"&&["crew","fund","retire"].includes(d.type)).map(d=>({day:d.day,text:decisionText(d)}));
  const shown=[...events.sort((a,b)=>b.charge-a.charge).slice(0,5).map(e=>({day:e.day,text:e.event+(e.charge?" −¥"+fmt(e.charge):""),bad:true})),...openings,...choices.slice(0,4)].sort((a,b)=>a.day-b.day);
  f.phase="film";M.classList.add("filming");sky.hidden=false;
  const peak=Math.max(f.p.cash,1);
  settleView(()=>{$("#tradeBar").innerHTML='<div class="filmBar"><div><b id="filmDay"></b><span id="filmSeason"></span></div><div id="filmLine">'+curve([f.p.cash,...rows.map(r=>r[2])])+
    '</div><div><b id="filmCash"></b><span>可用现金</span></div>'+tradeButton("skip","跳过","accent")+tradeButton("dismiss","取消")+'</div><p id="filmEvent" aria-live="polite">时间开始加速</p>'});
  const start=performance.now();let past=-1,crew=run.crew,drawn=0,quiet=0;
  const cycles=Math.min(7,Math.max(3,n/20));
  function next(t){
    if(forecast!==f||f.phase!=="film")return;
    const k=Math.min(1,Math.max(0,(t-start)/length)),i=Math.min(n-1,Math.floor(n*Math.pow(k,1.45))),row=rows[i];
    const time=calendar(run,row[0]);
    // A handful of soft day and night swells stand in for the days that pass.
    const dark=.5-.5*Math.cos(2*Math.PI*cycles*Math.pow(k,1.25)),night=Math.max(0,dark-.45)/.55;
    const [a,b,c]=seasonTint[time.season];
    sky.style.background="rgb("+[a,b,c].map((v,j)=>Math.round(v+([52,64,96][j]-v)*night))+")";
    sky.style.opacity=(.26+.24*night).toFixed(2);
    const health=Math.max(0,Math.min(1,row[2]/peak));
    $("#tradePin").style.filter="brightness("+(.55+.5*health).toFixed(2)+") saturate("+(.4+.6*health).toFixed(2)+")";
    if(i!==past){
      past=i;
      venture={...run,closed:false,running:true,day:row[0],cash:row[2],crew:row[11],last:{demand:row[3],served:row[4],net:row[1],capacity:row[5]}};
      $("#filmDay").textContent="第 "+row[0]+" 天";$("#filmSeason").textContent=time.season+"季 · "+(row[1]<0?"当日亏 ¥":"当日赚 ¥")+fmt(Math.abs(row[1]));
      $("#filmCash").textContent=yuan(row[2]);$("#filmCash").className=row[2]<peak*.2?"loss":"";
      const now=shown.filter(e=>e.day<=row[0]).at(-1);
      if(now&&now!==quiet&&t-drawn>380){quiet=now;drawn=t;$("#filmEvent").textContent="第 "+now.day+" 天 · "+now.text;$("#filmEvent").className=now.bad?"bad":""}
      updateTradePin();
      layout();
    }
    $("#filmLine").style.clipPath="inset(0 "+(100-100*(i+1)/n).toFixed(1)+"% 0 0)";
    guestTime+=60+320*k;
    if(gl){moveGuests(guestTime);renderer.render(scene,cam)}
    if(k<1)filmOff.frame=requestAnimationFrame(next);
    else showResult();
  }
  filmOff.frame=requestAnimationFrame(next);
}
// ---- Result -------------------------------------------------------------
function showResult(){
  const f=forecast,run=f.run;
  filmOff();f.phase="result";venture=run;
  const end=ending(run,focused),fin=finances(run,focused),win=["社区老店","区域热门店","稳定盈利"].includes(end.key);
  if(run.closed)makeCard(run);
  const cell=(a,b,c="")=>"<div><small>"+a+'</small><b class="'+c+'">'+b+"</b></div>";
  settleView(()=>{$("#tradeBar").innerHTML='<div class="verdict '+(run.closed?"down":win?"up":"")+'"><span class="stampMark">'+end.key+'</span><div><b>'+(run.closed?"营业 "+run.day+" 天，关门":"第 "+run.day+" 天，仍在营业")+
    "</b><small>"+end.why+"</small></div></div>"+'<p class="quip">'+safe(run.epitaph||run.quip)+'</p><div class="pickStats">'+
    cell("剩余现金",yuan(run.cash),run.cash<0?"loss":"")+cell("累计经营利润",signed(run.net),run.net<0?"loss":"gain")+cell("退出总盈亏",signed(fin.final),fin.final<0?"loss":"gain")+cell("借款","¥"+fmt(run.topups))+
    '</div><div class="pickActs">'+tradeButton("report",run.closed?"商业尸检":"经营复盘")+(f.foreign?"":tradeButton("whatif","如果当初…"))+tradeButton("again","再推一次")+
    (f.foreign?"":tradeButton("adopt","采用这段结果","accent"))+tradeButton("dismiss","放弃","plain")+'</div><p class="hint">假设推演，存档还停在第 '+f.p.day+" 天。"+(f.foreign?"换过运气的结果只供参考。":"")+"</p>"});
  if(run.closed)closeUp();
  else if(win)celebrate();
}
function adoptForecast(){
  const f=forecast,id=f.p.id;
  undoOf(id);undos.delete(id);undos.set(id,copy(f.p));writeUndos();
  businesses.set(id,f.run);dayProgress.delete(id);
  forecast=null;filmOff();venture=f.run;
  saveTrades();header();settleView(renderLedger);scheduleTrades();
  publishDigest(venture,f.p.day);
  flash("已采用推演结果，账本里可以恢复到推演前");
}
function undoForecast(){
  const p=undoOf(venture.id);
  if(!p||!confirm("恢复到第 "+p.day+" 天？推演以及之后的经营都会撤销。"))return;
  undos.delete(p.id);writeUndos();
  businesses.set(p.id,p);dayProgress.delete(p.id);venture=p;D.close();shutter=1;
  saveTrades();header();settleView(renderLedger);scheduleTrades();
}
// The shutter drops in a few steps. Only the small shop part changes.
function closeUp(){
  const p=venture;
  if(!p?.closed||M.hidden||reducedMotion()){shutter=1;paintYear=-1;if(!M.hidden)draw();return}
  const start=performance.now();let step=-1;
  shutter=0;
  function next(t){
    if(venture!==p){shutter=1;return}
    const k=Math.min(1,Math.max(0,(t-start)/850)),now=Math.floor(k*12);
    if(now!==step){step=now;shutter=k*k;paintYear=-1;draw(k<1)}
    if(k<1)requestAnimationFrame(next);
  }
  requestAnimationFrame(next);
}
// ---- Review -------------------------------------------------------------
const decisionText=d=>d.type==="crew"?"雇员调整为 "+d.value+" 人":d.type==="strategy"?"策略改为「"+["照常经营","维护熟客","全场九折","投放推广","日常检修"][d.value]+"」":
  d.type==="fund"?"借入 ¥10,000 周转":d.type==="retire"?"关门："+(d.value||"主动止损"):d.value==null?"结束自动经营":"交给「"+policies[d.value].name+"」";
const compared0=new WeakMap();
function comparisons(p){
  const site=byId(p.id),old=compared0.get(p);
  if(old?.day===p.day&&old.n===(p.decisions||[]).length)return old.list;
  const list=compareRuns(p,site);
  compared0.set(p,{day:p.day,n:(p.decisions||[]).length,list});return list;
}
function showReport(){
  const p=venture,site=focused,f=finances(p,site),end=ending(p,site),log=p.log||[];
  const money=(a,n,c="")=>row(a,'<b class="'+c+'">'+(typeof n==="string"?n:"¥"+fmt(n))+"</b>","bill");
  const foreign=forecast?.foreign;
  const tests=foreign?[]:comparisons(p).filter(c=>!c.issue),worst=[...tests].sort((a,b)=>b.profit-a.profit)[0];
  const rivals=rivalsAt(p,site,p.day).sort((a,b)=>b.weight-a.weight).slice(0,3);
  const press=foreign?[]:pressures(p,site);
  const moves=(p.decisions||[]).slice(-14);
  const n=Math.max(1,Math.ceil(log.length/160));
  const spent=(a,v)=>v?money(a,v):"";
  const cell=(a,v,c)=>"<div><small>"+a+'</small><b class="'+c+'">'+v+"</b></div>";
  modal((p.closed?"商业尸检":"经营复盘")+(forecast?" · 推演":""),'<div class="review"><div class="verdict '+(p.closed?"down":"")+'"><span class="stampMark">'+end.key+"</span><div><b>"+safe(p.name)+"</b><small>"+safe(p.kind)+" · "+addr(site)+"<br>"+end.why+"</small></div></div>"+
    '<div class="reviewStats">'+cell("经营利润",signed(p.net),p.net<0?"loss":"gain")+cell("剩余现金",yuan(p.cash),p.cash<0?"loss":"")+cell("退出总盈亏",signed(f.final),f.final<0?"loss":"gain")+"</div>"+
    curve(log.filter((_,i)=>i%n===0||i===log.length-1).map(r=>r[2]))+'<p class="reviewAxis"><span>第 '+(log[0]?.[0]||0)+" 天</span><span>每日现金余额</span><span>第 "+p.day+" 天</span></p>"+
    '<section class="reviewTip"><h3>'+(p.closed?"最大经营失误":"目前最值得改的一步")+"</h3>"+(foreign?"<p>换过运气的推演没有可对照的原始记录。</p>":worst&&worst.profit>1500?"<b>"+worst.label+"</b><p>同一份运气下重算，到第 "+worst.day+" 天会多出 ¥"+fmt(worst.profit)+"。</p>":
      "<p>逐项改动后重算，没有哪一步能明显改善结果。"+(p.closed?"这次主要输给了环境。":"目前的打法站得住。")+"</p>")+"</section>"+
    (foreign?"":aiDiagnosis.entry("report"))+
    '<details class="reviewMore"><summary>完整账目与记录</summary>'+
    "<h3>账目</h3>"+money("初始预算",p.budget)+money("开业投入",f.invested)+money("累计营业额",f.revenue)+money("累计毛利",f.gross)+money("固定成本（房租、人工、杂费）",f.overhead)+
    spent("风险事件损失",f.loss)+spent("加盟抽成与采购溢价",f.franchise)+spent("推广、维护与检修",f.outreach)+spent("现金补充（借款）",p.topups)+spent("借款利息",f.interest)+money("可收回押金和设备",f.depositBack+f.resale)+
    '<p class="muted">退出总盈亏 = 剩余现金 + 可收回押金和设备 − 初始预算 − 借款。押金按未满一年扣一个月、设备按 25% 折价估算。'+(f.partial?"这家店开在旧版本，营业额等分项从第 "+(f.from+1)+" 天开始记录。":"")+"</p>"+
    "<h3>竞争与环境</h3>"+(rivals.length?rivals.map(r=>row((r.direct?"「"+safe(brandOf(p,r))+"」":"")+r.name+" · "+r.d+" 米","<b>分流约 "+Math.round(100*r.weight)+"%</b>","bill")).join(""):"<p>附近没有竞品。</p>")+
    (press.length?'<p class="muted">单独拿掉一项重算：'+press.map(x=>"没有"+x.name+"时"+(x.gain>=0?"多出":"少了")+" ¥"+fmt(Math.abs(x.gain))).join("；")+"。两项互相影响，不能相加。</p>":"")+
    (p.events.length?"<h3>花钱最多的事件</h3>"+[...p.events].sort((a,b)=>b.charge-a.charge).slice(0,3).map(e=>row("第 "+e.day+" 天 · "+safe(e.event),"<b>¥"+fmt(e.charge)+"</b>","bill")).join(""):"")+
    (moves.length?'<h3>关键决策</h3><ol class="replayList">'+moves.map(d=>"<li><small>第 "+d.day+" 天"+(d.by==="auto"?" · 自动":"")+"</small>"+safe(decisionText(d))+"</li>").join("")+"</ol>":"")+
    "</details>"+
    '<nav class="reviewLinks">'+(foreign?"":tradeButton("whatif","如果当初…","link"))+shopSupport.entry("report")+"</nav>"+
    '<p class="reviewFoot">全部为虚拟经营数据'+(p.running&&!forecast?"，查看期间营业暂停":"")+'</p></div>');
}
function showWhatIf(){
  const p=venture;
  modal("如果当初我没有这么干呢？",'<p class="muted">每次只改一件事，其余决定照旧，用同一份运气从开业那天重算。天气和行业性突发事件保持相同；换地址时，门前施工这类只属于某条街的事件会换成当地的。</p>','business:report');
  const list=comparisons(p),sign=(n,unit="")=>(n>0?"+":n<0?"−":"±")+unit+fmt(Math.abs(n)),tone=n=>n>0?"gain":n<0?"loss":"";
  const mine=biggestRisk(p,focused);
  $("#dialog .pop").insertAdjacentHTML("beforeend",list.map(c=>'<section class="ifCard"><h3>'+safe(c.label)+"</h3>"+(c.issue?"<p>没法开："+safe(c.issue)+"</p>":
    "<small>"+safe(c.note)+'</small><div class="pickStats"><div><small>寿命</small><b class="'+(p.closed?tone(c.days-p.day):c.alive?"":"loss")+'">'+(p.closed?(c.alive?"三年仍开着":c.days+" 天（"+sign(c.days-p.day)+"）"):c.alive?"同样在营业":"第 "+c.days+" 天关门")+
    '</b></div><div><small>现金变化</small><b class="'+tone(c.cash)+'">'+sign(c.cash,"¥")+'</b></div><div><small>盈亏变化</small><b class="'+tone(c.profit)+'">'+sign(c.profit,"¥")+'</b></div><div><small>最大风险</small><b>'+(c.risk===mine?"仍是"+mine:mine+" → "+c.risk)+"</b></div></div><p>"+c.why+
    (c.day!==p.day?"（金额比到第 "+c.day+" 天）":"")+"。</p>")+"</section>").join("")+
    (p.origin?.day?'<p class="muted">这家店开在旧版本，没有开业快照，只能从第 '+p.origin.day+" 天开始重算，因此不能更换品类、售价和地址。</p>":""));
}
function reviewAction(action){
  const p=venture;
  if(preview)return;
  if(action==="report")return showReport();
  if(action==="whatif")return forecast?.foreign?undefined:showWhatIf();
  if(!p.closed||forecast)return;
  if(action==="keep"){if(hasCard(p))return album();saveCard(p);saveTrades();return updateTradeBar()}
  if(action==="elsewhere"){
    scoutPrefs={...scoutPrefs,k:p.k<customType?p.k:1,b:Math.max(0,budgets.indexOf(p.budget)),used:true};
    startScouting(false);searchSites();
  }
}
function chainText(r){
  const c=r?.chain;
  return c?'<p class="chain">路过 '+fmt(c.footfall)+" 人次 → 目标客群 "+fmt(c.target)+" → 有效需求 "+fmt(c.effective)+" → 竞品分流后 "+fmt(c.contested)+" → 进店 "+fmt(r.demand)+" → 接单 "+fmt(r.served)+"</p>":"";
}
