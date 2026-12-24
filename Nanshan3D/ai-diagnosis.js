// Optional AI shop review. Read-only adapter over the trading ledger: the
// module never settles a day, decides, saves a trade or writes to an archive.
// Everything below runs inside one IIFE; DOM access happens only in actions.
const aiDiagnosis=(()=>{
  const aiDiagStoreKey="nanshan.ai.diagnosis.v1";
  const aiDiagDefaultModel="deepseek-chat";
  const aiDiagNotice="全部为演示/模拟数据，非真实经营记录";
  const aiDiagKeys=["locationAndTrade","startupCapital","fitOutAndEquipment","rentAndLabor",
    "simulatedTraffic","breakEven","tradingDays","businessEvents","finalBalance","algorithmicAttribution"];
  const aiDiagSystem="你是南山街虚拟经营模拟的店铺经营顾问。只依据用户消息里的 JSON 上下文分析，不得虚构任何数值、事实或外部数据，不得声称联网或实时推理；全部数字都是演示模拟数据，不是真实经营记录。输出严格 JSON，不要 Markdown 代码围栏、标题或多余文字，形如 {\"headline\":\"\",\"evidence\":\"\",\"options\":[\"\",\"\",\"\"],\"priority\":\"\"}。options 恰好 3 条，中文，总字数不超过 250 字，不用 emoji。";
  const config={storageKey:aiDiagStoreKey,defaultModel:aiDiagDefaultModel,timeout:15000,
    read:()=>aiDiagReadConfig(),write:c=>aiDiagWriteConfig(c),clear:()=>aiDiagClearConfig()};
  const aiDiagMaxKey=300;
  let aiDiagPending=0,aiDiagLastHtml="",aiDiagLastKey="";

  const aiDiagNum=(v,d=0)=>{const n=Number(v);return Number.isFinite(n)?n:d};
  const aiDiagClip=(v,n=90)=>{const s=String(v==null?"":v);return s.length>n?s.slice(0,n)+"…":s};
  const aiDiagTry=(fn,fb)=>{try{const v=fn();return v==null?fb:v}catch(e){return fb}};
  const aiDiagText=v=>v==null||(typeof v==="number"&&!Number.isFinite(v))?"":String(v);
  const aiDiagSafe=v=>{const s=aiDiagText(v);return typeof safe==="function"?safe(s):s};
  const aiDiagRows=p=>Array.isArray(p?.log)?p.log.filter(r=>Array.isArray(r)):[];
  const aiDiagMean=(rows,i)=>rows.length?rows.reduce((a,r)=>a+aiDiagNum(r?.[i]??0),0)/rows.length:0;
  const aiDiagList=v=>Array.isArray(v)?v:[];
  const aiDiagPlain=v=>aiDiagTry(()=>JSON.parse(JSON.stringify(v)),null);
  function aiDiagEmptyContext(reason){
    const o={simulationNotice:aiDiagNotice};
    for(const k of aiDiagKeys)o[k]={available:false};
    if(reason)o.unavailable=reason;
    return o;
  }

  // ---- config -----------------------------------------------------------
  function aiDiagReadConfig(){
    const raw=aiDiagTry(()=>localStorage.getItem(aiDiagStoreKey),null);
    const got=aiDiagTry(()=>JSON.parse(raw||"null"),null);
    return {baseUrl:aiDiagClip(got?.baseUrl,300),model:aiDiagClip(got?.model||aiDiagDefaultModel,80),key:aiDiagClip(got?.key,aiDiagMaxKey)};
  }
  function aiDiagWriteConfig(c){
    const next={baseUrl:aiDiagClip(c?.baseUrl,300).trim(),model:aiDiagClip(c?.model||aiDiagDefaultModel,80).trim(),key:aiDiagClip(c?.key,aiDiagMaxKey).trim()};
    return aiDiagTry(()=>{localStorage.setItem(aiDiagStoreKey,JSON.stringify(next));return true},false);
  }
  function aiDiagClearConfig(){return aiDiagTry(()=>{localStorage.removeItem(aiDiagStoreKey);return true},false)}
  function aiDiagComplete(c){return !!(c&&/^https?:\/\/\S+$/i.test(c.baseUrl||"")&&c.model&&c.key)}

  // ---- context: ten sections, all read-only ------------------------------
  function context(p,site){
    p=p??aiDiagTry(()=>venture,null);
    site=site??aiDiagTry(()=>focused,null);
    if(!p||!site)return aiDiagEmptyContext("当前没有可诊断的模拟店铺，请先开店或载入存档。");
    if(aiDiagTry(()=>typeof forecast!=="undefined"&&!!forecast?.foreign,false))
      return aiDiagEmptyContext("换过运气的推演没有可对照的原始记录，请回到正式经营复盘再诊断。");
    const rows=aiDiagRows(p),win=rows.slice(-26);
    // No ledger rows (or day 0) means "not observed", never "zero customers".
    const hasTraffic=rows.length>0&&aiDiagNum(p.day)>0;
    const budget=aiDiagTry(()=>shopBudget(p,site.rent),{});
    const f=aiDiagTry(()=>finances(p,site),{});
    const profile=aiDiagTry(()=>typeof siteProfile==="function"?siteProfile(site):null,null)||{};
    const zone=aiDiagTry(()=>typeof zones!=="undefined"?zones[profile.zone]:null,null);
    const unit=aiDiagTry(()=>unitMargin(p),0);
    const payEach=aiDiagTry(()=>pay,5500);
    const season=aiDiagTry(()=>seasonLength,26);
    const year=aiDiagTry(()=>yearLength,312);
    const estimate=aiDiagTry(()=>typeof evaluate==="function"?evaluate(site,p):null,null);
    const recentRun=aiDiagTry(()=>recent(p),null);
    const money=n=>aiDiagNum(n);
    const people=field=>Array.isArray(profile[field])?profile[field].map(money):[];

    const locationAndTrade={
      available:true,
      address:aiDiagClip(aiDiagTry(()=>addr(site),"")),
      district:aiDiagClip(aiDiagTry(()=>area(site.r),"")),
      monthlyRent:money(site.rent),
      shopName:aiDiagClip(p.name,40),
      category:aiDiagClip(aiDiagTry(()=>p.kind||tradeTypes[p.k][0],""),40),
      categoryIndex:aiDiagNum(p.k,-1),
      categoryDefault:aiDiagClip(aiDiagTry(()=>tradeTypes[p.k][0],""),40),
      sampleName:aiDiagClip(aiDiagTry(()=>tradeTypes[p.k][1],""),40),
      ticket:money(p.price),materials:money(p.materials),
      contract:aiDiagClip(aiDiagTry(()=>contract(p).name,""),40),
      deal:aiDiagNum(p.deal,0),
      zone:aiDiagClip(zone?.name,40),crowd:aiDiagClip(zone?.crowd,40),
      profile:{total:money(profile.total),spend:money(profile.spend),visibility:money(profile.visibility),
        road:money(profile.road),width:money(profile.width),access:money(profile.access),
        also:aiDiagNum(profile.also),changes:aiDiagNum(profile.changes),vacant:aiDiagNum(profile.vacant),
        mix:people("mix"),people:people("people")}
    };
    const startupCapital={
      available:true,budget:money(p.budget),initialCash:money(budget.initial),
      topups:money(p.topups),loanCap:aiDiagTry(()=>loanCap,null)
    };
    const fitOutAndEquipment={
      available:true,equipment:money(f.equipment),deposit:money(f.deposit),entry:money(f.entry),
      invested:money(f.invested),utilities:money(budget.utilities),
      depositBack:money(f.depositBack),resale:money(f.resale),recover:money(f.recover)
    };
    const rentAndLabor={
      available:true,monthlyRent:money(site.rent),utilities:money(budget.utilities),
      crew:aiDiagNum(p.crew),payPerCrew:money(payEach),wages:money(payEach)*aiDiagNum(p.crew),
      fixed:money(budget.fixed),dailyFixed:money(budget.fixed)/season,
      overhead:money(f.overhead),interest:money(f.interest),loanRate:aiDiagTry(()=>loanRate,null)
    };
    const simulatedTraffic={
      available:hasTraffic,noObservation:!hasTraffic,
      kind:hasTraffic?"模拟值（结算链 settleDay 产出，非实测客流）":"尚无营业日结算记录，以下 0 值仅表示无观测，不是实测客流",
      window:!hasTraffic?"尚无营业日观测":rows.length>26?"近 26 个营业日":"全周期 "+rows.length+" 个营业日",
      days:hasTraffic?win.length:0,totalDays:rows.length,
      footfall:hasTraffic?aiDiagMean(win,12):0,demand:hasTraffic?aiDiagMean(win,3):0,
      served:hasTraffic?aiDiagMean(win,4):0,potential:hasTraffic?aiDiagMean(win,6):0,
      capacity:hasTraffic?aiDiagMean(win,5):0,diversion:hasTraffic?aiDiagMean(win,9)/100:0,
      avgNet:hasTraffic?aiDiagMean(win,1):0,
      unmet:hasTraffic&&aiDiagMean(win,3)?1-aiDiagMean(win,4)/aiDiagMean(win,3):0,
      util:hasTraffic&&aiDiagMean(win,5)?aiDiagMean(win,4)/aiDiagMean(win,5):0,
      lastChain:hasTraffic?aiDiagPlain(p.last?.chain)||null:null,
      lastEvent:hasTraffic?aiDiagClip(p.last?.event,120):"",
      recent:hasTraffic?aiDiagPlain(recentRun):null,
      profileTotal:hasTraffic?money(profile.total):null,
      daytimeEstimate:hasTraffic&&estimate?{kind:"平日估值，不能与实绩混用",demand:money(estimate.demand),
        footfall:money(estimate.footfall),coverage:money(estimate.coverage),capacity:money(estimate.capacity),
        target:money(estimate.target),share:money(estimate.share),net:money(estimate.net)}:null,
      note:hasTraffic?"siteProfile.total 是六类客群人数和（shopFacts().footfall 取它），不是 log 的当日路过人次；evaluate() 为平日估值。":
        "log 为空或 p.day===0：所有 0 值都是「无观测」占位，不得据此计算客流缺口或盈亏平衡差距；平日估值也不得当作实绩。"
    };
    const breakEven={
      available:true,target:money(budget.target),unitMargin:money(unit),
      fixed:money(budget.fixed),dailyFixed:money(budget.fixed)/season,
      capacity:money(budget.capacity),seasonLength:season,
      formula:"target = ceil(fixed / seasonLength / unitMargin(p))",
      coverage:estimate?money(estimate.coverage):null,
      note:"不使用旧版试算 calc().threshold；unitMargin 含加盟抽成与采购溢价，fixed 含 p.crew 人工。target 不含突发事件、推广维护、打折和利息；每日实际盈亏以 simulatedTraffic.avgNet 为准，两者不一致时须说明口径。"
    };
    const tradingDays={
      available:true,day:aiDiagNum(p.day),opened:aiDiagClip(p.opened,40),
      logDays:rows.length,yearLength:year,seasonLength:season,
      simulatedMonths:aiDiagNum(p.day)/season,simulatedYears:aiDiagNum(p.day)/year,
      calendar:aiDiagNum(p.day)>0?aiDiagPlain(aiDiagTry(()=>calendar(p,p.day),null)):null,
      closed:!!p.closed,running:!!p.running
    };
    const events=aiDiagList(p.events);
    const businessEvents={
      available:true,
      topCharges:[...events].sort((a,b)=>aiDiagNum(b?.charge)-aiDiagNum(a?.charge)).slice(0,5)
        .map(e=>({day:aiDiagNum(e?.day),group:aiDiagClip(e?.group,30),event:aiDiagClip(e?.event,80),
          charge:money(e?.charge),span:aiDiagNum(e?.span)})),
      eventCount:events.length,eventTotal:events.reduce((a,e)=>a+money(e?.charge),0),
      decisions:aiDiagList(p.decisions).slice(-6).map(d=>({day:aiDiagNum(d?.day),type:aiDiagClip(d?.type,30),
        value:d?.value==null?null:aiDiagNum(d?.value,0),by:aiDiagClip(d?.by,20),
        text:aiDiagClip(aiDiagTry(()=>typeof decisionText==="function"?decisionText(d):"",80),80)})),
      journal:aiDiagList(p.journal).slice(0,5).map(j=>({day:aiDiagNum(j?.day),event:aiDiagClip(j?.event,80),
        net:money(j?.net),diverted:money(j?.diverted)})),
      lastEvent:aiDiagClip(p.last?.event,120),closeReason:aiDiagClip(p.closeReason,80)
    };
    const finalBalance={
      available:true,cash:money(p.cash),net:money(p.net),final:money(f.final),roi:money(f.roi),
      recover:money(f.recover),revenue:money(f.revenue),gross:money(f.gross),loss:money(f.loss),
      franchise:money(f.franchise),outreach:money(f.outreach),orders:aiDiagNum(p.orders),
      regulars:aiDiagNum(p.regulars),closed:!!p.closed
    };
    const algorithmicAttribution={
      available:true,kind:"算法归因（本地规则引擎输出，非在线模型推理）",
      ending:aiDiagPlain(aiDiagTry(()=>ending(p,site),null)),
      biggestRisk:aiDiagTry(()=>biggestRisk(p,site),null),
      pressures:aiDiagTry(()=>pressures(p,site).map(x=>({name:String(x.name),gain:money(x.gain)})),[]),
      comparisons:aiDiagTry(()=>comparisons(p).slice(0,4).map(c=>({label:aiDiagClip(c.label,50),
        note:aiDiagClip(c.note,80),change:c.change?aiDiagPlain(c.change):null,
        days:aiDiagNum(c.days),alive:!!c.alive,day:aiDiagNum(c.day),cash:money(c.cash),
        profit:money(c.profit),risk:c.risk==null?null:String(c.risk),why:aiDiagClip(c.why,120),
        issue:c.issue?aiDiagClip(c.issue,80):undefined})),[]),
      rivals:aiDiagTry(()=>rivalsAt(p,site,p.day).sort((a,b)=>b.weight-a.weight).slice(0,3)
        .map(r=>({name:aiDiagClip(r.name,50),d:money(r.d),price:money(r.price),
          weight:money(r.weight),direct:!!r.direct})),[]),
      recent:aiDiagPlain(recentRun)
    };
    const out={locationAndTrade,startupCapital,fitOutAndEquipment,rentAndLabor,
      simulatedTraffic,breakEven,tradingDays,businessEvents,finalBalance,algorithmicAttribution,
      simulationNotice:aiDiagNotice};
    return aiDiagPlain(out)||aiDiagEmptyContext("上下文序列化失败，请改用本地规则诊断。");
  }

  // ---- offline rules ----------------------------------------------------
  function localAnalysis(ctx){
    const c=ctx||{},be=c.breakEven||{},tr=c.simulatedTraffic||{},bal=c.finalBalance||{},
      days=c.tradingDays||{},cost=c.rentAndLabor||{},attr=c.algorithmicAttribution||{},
      loc=c.locationAndTrade||{},ev=c.businessEvents||{};
    const noObservation=tr.available===false||tr.noObservation===true||aiDiagNum(tr.days)<=0;
    const target=Math.max(0,Math.round(aiDiagNum(be.target)));
    const served=Math.max(0,Math.round(aiDiagNum(tr.served,aiDiagNum(tr.demand))));
    const gap=target>0?Math.round((target-served)/target*100):0;
    const day=aiDiagNum(days.day),year=aiDiagNum(days.yearLength,312);
    const cash=aiDiagNum(bal.cash),net=aiDiagNum(bal.net);
    // Two different measures. The daily flow is what the ledger recorded, with
    // incidents and promotion. The break-even line only covers fixed costs.
    const avg=Math.round(aiDiagNum(tr.avgNet)),span="近 "+aiDiagNum(tr.days,aiDiagNum(tr.totalDays))+" 天平均每天",
      yen=n=>"¥"+Math.abs(Math.round(n)).toLocaleString("zh-CN");
    const alive=day>=year&&year>0?"你的店撑过了第一年":"你的店还在营业";
    let headline;
    if(noObservation)headline="尚无营业日结算记录，先经营几天再看诊断。";
    else if(bal.closed)headline="你的店在第 "+day+" 天停止营业"+(cash<0?"，现金已经撑不住了。":"。");
    else if(avg<0)headline=alive+"，但"+(gap<=0?"客流过了保本线仍在亏钱，":"")+span+"净流出 "+yen(avg)+"，持续消耗现金。";
    else if(net<0)headline=alive+"，"+span+"净流入 "+yen(avg)+"，还没补回之前的累计亏损。";
    else headline=alive+"，"+span+"净流入 "+yen(avg)+(gap>0?"，客流缺口仍是关键变量。":"，固定支出仍需盯住。");
    const gapText=gap>0?"，存在约 "+gap+"% 的客流缺口":gap<0?"，比保本线高约 "+(-gap)+"%":"，刚好达到保本线";
    const evidence=noObservation?
      "尚无营业日结算记录，客流与盈亏平衡差距暂不计算；上下文里的 0 值只表示无观测，不是实测客流。"+
      "先经营几天，让结算链产生模拟客流后再看诊断，当前只展示开业投入与固定支出等计划口径。":
      "只算房租、人工和杂费，每天需要接待 "+target+" 位顾客才能保本，"+(gap>0?"而常态客流只有 ":"常态客流有 ")+served+" 人"+gapText+"。"+
      (avg<0&&gap<=0?"这条线不含突发事件、推广和打折的花费，算上这些才是实际的每日净流出。":"")+
      "近 "+aiDiagNum(tr.days,aiDiagNum(tr.totalDays))+" 个营业日的客流为模拟结算结果；"+
      "当前现金 ¥"+Math.round(cash).toLocaleString("zh-CN")+"，累计经营净额 ¥"+Math.round(net).toLocaleString("zh-CN")+
      "，每月固定支出 ¥"+Math.round(aiDiagNum(be.fixed,aiDiagNum(cost.fixed))).toLocaleString("zh-CN")+"。";
    const rent=aiDiagNum(cost.monthlyRent,aiDiagNum(loc.monthlyRent)),fixed=aiDiagNum(be.fixed,aiDiagNum(cost.fixed));
    const crew=aiDiagNum(cost.crew),wage=aiDiagNum(cost.payPerCrew);
    const diverted=Math.round(100*aiDiagNum(tr.diversion));
    const rivals=aiDiagList(attr.rivals).length;
    const risk=attr.biggestRisk==null?"":String(attr.biggestRisk);
    const pressure=aiDiagList(attr.pressures)[0];
    const pool=[
      {key:"rent",score:(risk==="固定成本"?3:0)+(fixed>0&&rent>0&&rent/fixed>=.4?1:0)+
        (pressure&&String(pressure.name).includes("竞品")?0:1),
       text:"重新评估租金，降低每月固定支出（当前租金 ¥"+Math.round(rent).toLocaleString("zh-CN")+
        "，固定支出 ¥"+Math.round(fixed).toLocaleString("zh-CN")+"）。"},
      {key:"crew",score:(risk==="接不住订单"?3:0)+(crew>0?1:0),
       text:crew>0?"调整人员配置（当前 "+crew+" 人，每人每月 ¥"+Math.round(wage).toLocaleString("zh-CN")+
        "），观察服务能力与人工费用的变化。":"评估增加人手对接单能力的影响，再观察人工费用与现金流的变化。"},
      {key:"traffic",score:(risk==="竞品分流"?3:0)+(rivals>0?1:0)+(diverted>=10?1:0),
       text:"验证周边午餐和晚餐时段是否存在额外客流"+(diverted>0?"（模拟客流中被分走约 "+diverted+"%）":"")+"。"},
      {key:"events",score:(risk==="突发事件"?3:0)+(aiDiagNum(ev.eventTotal)>0?1:0),
       text:"复盘花费最高的经营事件，预留一笔周转金应对同类冲击。"}
    ];
    pool.sort((a,b)=>b.score-a.score||["rent","crew","traffic","events"].indexOf(a.key)-["rent","crew","traffic","events"].indexOf(b.key));
    const options=pool.slice(0,3).map(x=>x.text);
    while(options.length<3)options.push("先用推演面板只改一件事，观察现金流变化。");
    const first=pool[0]?.key;
    const priority=noObservation?"建议先经营几天产生营业日记录，再用推演面板观察现金流变化。":
      first==="rent"?"建议优先模拟降低租金后的经营结果，观察现金流变化。":
      first==="crew"?"建议优先模拟调整人手后的经营结果，观察接单能力与现金流变化。":
      first==="events"?"建议优先模拟没有突发事件时的经营结果，观察现金流变化。":
      "建议优先验证午晚时段的额外客流，再观察现金流变化。";
    return {headline,evidence,options,priority};
  }

  // ---- online call ------------------------------------------------------
  function aiDiagParse(text){
    const raw=String(text||"").trim().replace(/^```(?:json)?/i,"").replace(/```$/,"").trim();
    let parsed=aiDiagTry(()=>JSON.parse(raw),null);
    if(!parsed&&/\{[\s\S]*\}/.test(raw))parsed=aiDiagTry(()=>JSON.parse(raw.slice(raw.indexOf("{"),raw.lastIndexOf("}")+1)),null);
    if(parsed&&typeof parsed==="object"){
      const opts=aiDiagList(parsed.options).map(x=>String(x)).filter(Boolean);
      if(parsed.headline&&parsed.evidence&&opts.length>=3)
        return {headline:aiDiagClip(parsed.headline,200),evidence:aiDiagClip(parsed.evidence,400),
          options:opts.slice(0,3).map(x=>aiDiagClip(x,200)),priority:aiDiagClip(parsed.priority||"建议先模拟其中一步，观察现金流变化。",200)};
    }
    // Loose text fallback: headline / evidence / numbered options / priority.
    const lines=raw.split(/\r?\n/).map(s=>s.replace(/^#+\s*/,"").trim()).filter(Boolean);
    const numbered=lines.filter(s=>/^(?:[1-3](?:[\.、)]|\s)|[-•])\s*/.test(s)),
      advice=lines.find(s=>/^建议/.test(s))||"",
      headline=lines.find(s=>!/^(?:[1-3](?:[\.、)]|\s)|[-•])\s*/.test(s)&&s!==advice)||"",
      evidence=lines.find(s=>/客流|现金|盈亏|成本|人|¥/.test(s)&&s!==headline&&s!==advice&&!numbered.includes(s))||headline;
    if(numbered.length>=3&&headline)
      return {headline:aiDiagClip(headline,200),evidence:aiDiagClip(evidence,400),
        options:numbered.slice(0,3).map(s=>aiDiagClip(s.replace(/^(?:[1-3](?:[\.、)]|\s)|[-•])\s*/,""),200)),
        priority:aiDiagClip(advice||"建议先模拟其中一步，观察现金流变化。",200)};
    throw new Error("接口返回格式不可读：无法解析出结论与三条方案，已改用本地规则诊断。");
  }
  function aiDiagSeconds(){return Math.max(1,Math.round(aiDiagNum(config.timeout,15000)/1000))}
  async function call(cfg,ctx){
    const base=String(cfg?.baseUrl||"").trim().replace(/\/+$/,"");
    const url=/\/chat\/completions$/.test(base)?base:base+"/chat/completions";
    const controller=new AbortController(),timeout=aiDiagNum(config.timeout,15000);
    const timer=setTimeout(()=>controller.abort(),timeout);
    try{
      let res;
      try{
        res=await fetch(url,{method:"POST",
          headers:{"Content-Type":"application/json","Authorization":"Bearer "+String(cfg?.key||"")},
          body:JSON.stringify({model:String(cfg?.model||aiDiagDefaultModel),
            messages:[{role:"system",content:aiDiagSystem},{role:"user",content:JSON.stringify(ctx||{})}],
            temperature:0.4,max_tokens:600}),signal:controller.signal});
      }catch(err){
        if(err?.name==="AbortError")throw err;
        throw new Error("无法连接接口：请检查地址、浏览器直连的跨域（CORS）限制或网络。以 file:// 打开时 origin 为 null，端点需允许跨域。");
      }
      if(res.status===401||res.status===403)throw new Error("接口返回 401/403：密钥无效或没有权限，请在接口设置中核对。");
      if(res.status===429)throw new Error("接口返回 429：请求被限流，请稍后重试或改用本地规则诊断。");
      if(!res.ok)throw new Error("接口返回 "+aiDiagNum(res.status,0)+"：请求未完成，可先用本地规则诊断。");
      let data;
      try{data=await res.json()}
      catch(err){
        if(err?.name==="AbortError")throw err;
        throw new Error("接口返回内容不是可读 JSON，无法解析。");
      }
      const text=data?.choices?.[0]?.message?.content;
      if(typeof text!=="string"||!text.trim())throw new Error("接口返回格式不可读：缺少 choices[0].message.content。");
      return aiDiagParse(text);
    }catch(err){
      if(err?.name==="AbortError")throw new Error("请求超时（约 "+aiDiagSeconds()+" 秒），已停止等待。可留空接口改用本地规则诊断。");
      throw err;
    }finally{
      clearTimeout(timer);
    }
  }

  // ---- rendering --------------------------------------------------------
  function render(result,source){
    const r=result&&typeof result==="object"?result:{};
    const label=source==="在线模型"?"在线模型":"本地规则";
    const opts=aiDiagList(r.options).map(aiDiagText);
    while(opts.length<3)opts.push("先用推演面板只改一件事，观察现金流变化。");
    return '<section class="ai-verdict"><h2>AI店铺经营顾问</h2>'+
      '<p class="ai-headline"><b>'+aiDiagSafe(r.headline)+"</b></p>"+
      '<p class="ai-evidence">'+aiDiagSafe(r.evidence)+"</p>"+
      '<p class="ai-lead">你可以优先尝试以下三种方案。</p>'+
      '<ol class="ai-options">'+opts.slice(0,3).map(o=>"<li>"+aiDiagSafe(o)+"</li>").join("")+"</ol>"+
      '<p class="ai-priority">'+aiDiagSafe(r.priority)+"</p>"+
      '<p class="muted ai-disclaimer">以上为（'+label+'）基于演示数据生成的建议，非真实选址或经营决策依据。</p></section>';
  }
  function aiDiagBox(){return aiDiagTry(()=>typeof $==="function"?$("#dialog .pop #aiVerdict"):null,null)}
  // A verdict belongs to one shop at one moment. Reopening the report for a
  // different shop (or after the ledger moved on) must not replay stale text.
  const aiDiagNumField=fn=>{const v=aiDiagTry(fn,null);return v==null?"-":String(aiDiagNum(v,0))};
  const aiDiagFlag=fn=>String(!!aiDiagTry(fn,false));
  function aiDiagIdentity(){
    const p=aiDiagTry(()=>venture,null),site=aiDiagTry(()=>focused,null);
    return [aiDiagNumField(()=>p?.id),aiDiagNumField(()=>p?.day),
      aiDiagNumField(()=>aiDiagRows(p).length),aiDiagNumField(()=>site?.id),
      aiDiagNumField(()=>p?.k),aiDiagNumField(()=>p?.budget),
      aiDiagFlag(()=>p?.closed),
      aiDiagFlag(()=>typeof forecast!=="undefined"&&!!forecast?.foreign)].join("|");
  }
  function aiDiagWrite(html,remember,key){
    if(remember&&key&&key!==aiDiagIdentity())return false;
    if(remember){aiDiagLastHtml=html;aiDiagLastKey=key||aiDiagIdentity()}
    const box=aiDiagBox();
    if(box){box.innerHTML=html;return true}
    if(!remember)aiDiagTry(()=>flash("复盘弹窗已关闭，请重新打开经营复盘。"),null);
    return false;
  }
  const aiDiagNote=text=>'<p class="ai-note">'+aiDiagSafe(text)+"</p>";

  function entry(from){
    if(aiDiagTry(()=>typeof forecast!=="undefined"&&!!forecast?.foreign,false))
      return '<p class="muted ai-entry-note">换过运气的推演没有可对照的原始记录，回到正式经营复盘即可使用 AI 经营诊断。</p>';
    const identity=aiDiagIdentity(),cached=aiDiagLastKey===identity&&aiDiagLastHtml?aiDiagLastHtml:"";
    if(!cached){aiDiagLastHtml="";aiDiagLastKey=""}
    return '<div class="ai-entry">'+
      btn("ai:open:"+(from||"report"),ic("chart")+"让AI分析我的经营经历","primary")+
      '<div id="aiVerdict" aria-live="polite">'+cached+"</div>"+
      '<p class="muted ai-entry-note">未配置接口或断网时使用本地规则诊断 · '+btn("ai:config","接口设置","ai-config-link")+"</p></div>";
  }
  function aiDiagForm(){
    const c=aiDiagReadConfig();
    return '<div class="ai-config">'+
      '<p>可选接入 OpenAI 兼容的 <b>/chat/completions</b> 端点。留空接口地址或不填密钥时，诊断完全离线运行。'+
      '模型名默认值仅作占位提示，不代表已配置任何服务。</p>'+
      '<label for="aiBase">接口地址（Base URL）<input id="aiBase" type="url" autocomplete="off" spellcheck="false" placeholder="https://example.com/v1" value="'+aiDiagSafe(c.baseUrl)+'"></label>'+
      '<label for="aiModel">模型名<input id="aiModel" autocomplete="off" spellcheck="false" value="'+aiDiagSafe(c.model)+'"></label>'+
      '<label for="aiKey">密钥'+(c.key?"（已保存，留空表示不修改）":"（未配置）")+'<input id="aiKey" type="password" autocomplete="new-password" spellcheck="false" placeholder="只保存在本机浏览器" value=""></label>'+
      '<p>密钥仅存本机浏览器 localStorage，不写入源码、日志、提示或构建产物。浏览器直连要求端点允许跨域（CORS）；'+
      '以本地文件打开时 origin 为 null，某些端点会拒绝请求。请求约 '+aiDiagSeconds()+" 秒超时。</p>"+
      '<p>使用 http:// 的非本机地址时，密钥会以明文经过网络；建议只用本机端点或 https:// 地址。</p>'+
      btn("ai:save","保存设置","primary")+btn("ai:clear","清除配置","outline")+btn("ai:back","返回复盘","link")+
      "</div>";
  }
  function aiDiagBack(){return aiDiagTry(()=>{if(typeof showReport==="function")showReport();return true},false)}

  async function action(a,b){
    if(a==="config"){
      aiDiagPending++; // cancel an in-flight write before the modal is rebuilt
      return aiDiagTry(()=>modal("AI 接口设置",aiDiagForm(),"business:report"),null);
    }
    if(a==="back"){aiDiagPending++;return aiDiagBack()}
    if(a==="clear"){
      aiDiagClearConfig();
      aiDiagTry(()=>flash("已清除接口设置，之后使用本地规则诊断。"),null);
      return action("config");
    }
    if(a==="save"){
      const get=id=>aiDiagTry(()=>$("#"+id)?.value??"","");
      const old=aiDiagReadConfig();
      const base=String(get("aiBase")).trim(),model=String(get("aiModel")).trim()||aiDiagDefaultModel,
        key=String(get("aiKey")).trim()||old.key;
      if(base&&!/^https?:\/\/\S+$/i.test(base)){
        aiDiagTry(()=>flash("接口地址须以 http:// 或 https:// 开头。"),null);return;
      }
      if(key.length>aiDiagMaxKey){
        aiDiagTry(()=>flash("密钥超过 "+aiDiagMaxKey+" 个字符，未保存，请核对后重新填写。"),null);return;
      }
      aiDiagPending++;
      if(!aiDiagWriteConfig({baseUrl:base,model,key})){
        aiDiagTry(()=>flash("浏览器存储不可用，设置未保存。"),null);return;
      }
      aiDiagTry(()=>flash("已保存设置，密钥仅存本机浏览器。"),null);
      return aiDiagBack();
    }
    if(a!=="open"&&a!=="retry")return;
    const token=++aiDiagPending,key=aiDiagIdentity();
    const ctx=context();
    if(ctx.unavailable){aiDiagWrite(aiDiagNote(ctx.unavailable));return}
    // No observation is not a diagnosis: keep it offline and say so plainly.
    const traffic=ctx.simulatedTraffic||{};
    if(traffic.available===false||traffic.noObservation===true||aiDiagNum(traffic.days)<=0){
      if(token===aiDiagPending)aiDiagWrite(render(localAnalysis(ctx),"本地规则"),true,key);
      return;
    }
    aiDiagWrite('<p class="muted">正在生成…</p>');
    const cfg=aiDiagReadConfig();
    if(!aiDiagComplete(cfg)){
      if(token===aiDiagPending)aiDiagWrite(render(localAnalysis(ctx),"本地规则"),true,key);
      return;
    }
    try{
      const result=await call(cfg,ctx);
      if(token===aiDiagPending)aiDiagWrite(render(result,"在线模型"),true,key);
    }catch(err){
      const message=aiDiagClip(err?.message||"在线接口不可用",300);
      if(token===aiDiagPending&&key===aiDiagIdentity()){
        aiDiagTry(()=>flash(String(message)),null);
        aiDiagWrite(aiDiagNote(String(message)+" 以下为本机离线规则的诊断结果。")+render(localAnalysis(ctx),"本地规则")+
          btn("ai:retry:"+(b||"report"),"重试在线诊断","outline"),true,key);
      }
    }
  }
  return {entry,action,context,localAnalysis,call,render,parse:aiDiagParse,config,
    readConfig:aiDiagReadConfig,writeConfig:aiDiagWriteConfig,clearConfig:aiDiagClearConfig};
})();
