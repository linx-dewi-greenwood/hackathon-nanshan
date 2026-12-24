// Fast forecasts. They step the same settleDay as live play, one day at a
// time, on a copy. The save only changes when the player adopts the result.
const horizonCap=3*yearLength;
const policies=[
  {name:"保守经营",note:"人手吃紧才招工，常做检修，亏损见底就止损",hireAt:.25,fireAt:.45,reserve:30,topup:false},
  {name:"正常经营",note:"看需求增减人手，被分流时维护熟客，最多补资一次",hireAt:.15,fireAt:.4,reserve:15,topup:true},
  {name:"激进扩张",note:"提前招人，持续投放，最多补资一次",hireAt:.05,fireAt:.2,reserve:5,topup:true},
  {name:"不信邪，继续坚持",note:"什么都不改，补资一次，撑到现金耗尽",topup:true}
];
function policyStep(p,site){
  const n=p.policy,rule=policies[n];
  if(!rule||p.closed)return;
  if(p.cash<0){
    if(rule.topup&&decide(p,"fund",loanCap,"auto"))return;
    if(!p.closed)decide(p,"retire",rule.topup?"现金耗尽，已无补资额度":"现金耗尽，按保守策略不再补资","auto");
    return;
  }
  if(n===3)return;
  const week=p.log.slice(-7),sum=i=>week.reduce((a,r)=>a+r[i],0);
  const daily=shopBudget(p,site.rent).fixed/26;
  if(n===0&&p.day>=21&&week.length===7&&sum(1)<0&&p.cash<12*daily){
    decide(p,"retire","保守策略主动止损","auto");return;
  }
  if(p.day%7||week.length<7)return;
  const unmet=1-sum(4)/Math.max(1,sum(3)),util=sum(4)/Math.max(1,sum(5)),split=sum(9)/7/100;
  const extra=shopBudget({...p,crew:p.crew+1},site.rent).capacity-shopBudget(p,site.rent).capacity;
  const worth=Math.min(extra,(sum(3)-sum(4))/7)*unitMargin(p)>pay/26;
  if(unmet>rule.hireAt&&p.crew<maxCrew&&p.cash>rule.reserve*daily&&(worth||n===2))decide(p,"crew",p.crew+1,"auto");
  else if(util<rule.fireAt&&p.crew>0)decide(p,"crew",p.crew-1,"auto");
  let next=0;
  if(n===0)next=split>.35?1:p.log.at(-1)[7]>0||week.some(r=>r[7]>1500)?4:0;
  if(n===1)next=split>.3?1:util<.55&&p.cash>30*daily?3:0;
  if(n===2)next=split>.42?2:3;
  decide(p,"strategy",next,"auto");
}
function stepDay(p,site){
  settleDay(p,site);
  policyStep(p,site);
}
function beginRun(p,policy){
  const run=copy(p);
  delete run.lab;
  run.decisions||=[];run.log||=[];run.events||=[];
  if(run.closed)return run;
  run.wasRunning=p.running;
  decide(run,"policy",policy);
  if(run.cash<0)policyStep(run,byId(run.id));
  if(!run.closed)run.running=true;
  return run;
}
function endRun(run){
  if(!run.closed){
    decide(run,"policy",null);
    if(run.wasRunning===false&&run.cash>=0)run.running=false;
  }
  run.policy=null;delete run.wasRunning;
  return run;
}
const horizonOf=(p,days)=>days==="life"?Math.max(p.day,horizonCap):p.day+days;
function forecastNow(p,site,days,policy){
  const run=beginRun(p,policy),until=horizonOf(p,days);
  while(!run.closed&&run.day<until&&run.running)stepDay(run,site);
  return endRun(run);
}
// Yield between slices so cancelling works and the page stays responsive.
async function forecastLater(p,site,days,policy,token){
  const run=beginRun(p,policy),until=horizonOf(p,days);
  while(!run.closed&&run.day<until&&run.running){
    for(let i=0;i<60&&!run.closed&&run.day<until&&run.running;i++)stepDay(run,site);
    await new Promise(r=>setTimeout(r));
    if(token.cancelled)return null;
  }
  return endRun(run);
}
// Rebuild a shop from its opening snapshot. Manual choices are replayed on
// their original day, automatic policies are run again. A change alters one
// decision and leaves the seed, and so the shared shocks, untouched.
function replay(p,change={},until=p.day,keepExit=false){
  const o=copy(p.origin);
  let site=change.site||byId(o.id),run=o;
  if(o.day===0){
    const plan={...o,...(change.plan||{}),id:site.id};
    const issue=planIssue(plan,site.rent);
    if(issue)return {issue};
    run=startTrading(plan,site);
  }else if(change.site||change.plan)return {issue:"这家店开在旧版存档，缺少开业快照"};
  for(const k of ["log","events","decisions","street"])run[k]=[];
  run.lab=change.lab;run.policy=null;
  if(change.strategy!=null)run.strategy=change.strategy;
  const script=(p.decisions||[]).filter(d=>d.by!=="auto");
  const crew=n=>Math.max(0,n+(change.crew||0));
  if(change.crew)run.crew=crew(run.crew);
  let i=0;
  const apply=()=>{
    for(;i<script.length&&script[i].day<=run.day;i++){
      const {type,value}=script[i];
      if(type==="retire"&&!keepExit)continue;
      if(type==="strategy"&&change.strategy!=null)continue;
      if(type==="policy"){if(change.policy==null)run.policy=value;continue}
      decide(run,type,type==="crew"?crew(value):value);
      if(run.closed)return;
    }
  };
  if(change.policy!=null)run.policy=change.policy;
  run.running=run.cash>=0;
  apply();
  while(!run.closed&&run.day<until){
    // Past the recorded history an unattended shop follows the normal plan.
    if(run.cash<0){
      if(keepExit&&run.policy==null)break;
      const held=run.policy;
      if(run.policy==null)run.policy=1;
      policyStep(run,site);run.policy=held;
      if(run.closed)break;
    }
    run.running=true;
    stepDay(run,site);
    apply();
  }
  return run;
}
