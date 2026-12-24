// Spatial model. Every number here is a simulation derived from the names,
// positions and roads in the offline OSM snapshot. None of it was measured.
const zones=[
  {name:"办公与科技园",crowd:"上班族",color:[104,137,178]},
  {name:"居民区",crowd:"居民",color:[124,162,116]},
  {name:"学校与大学",crowd:"学生",color:[214,181,84]},
  {name:"商业中心",crowd:"逛街客",color:[197,112,98]},
  {name:"旅游与娱乐",crowd:"游客",color:[153,127,178]},
  {name:"交通枢纽",crowd:"通勤客",color:[218,148,84]},
  {name:"信息不足或低活跃",crowd:"",color:[150,151,145]}
];
const QUIET=6;
const numberedBlock=/^(.{0,6}期)?.{0,4}?[\dA-Z一二三四五六七八九十-]+(栋|座|号楼|幢)[A-Z]?座?$/;
function placeKind(n){
  if(!n)return -1;
  if(kindsOfPlace[3].match(n))return 5;
  if(kindsOfPlace[0].match(n)||/幼儿园|书院|实验楼|研究生院/.test(n))return 2;
  if(/世界之窗|欢乐谷|民俗|锦绣中华|美术馆|博物馆|剧院|剧场|影城|影院|海上世界|艺术|乐园|度假|体育|球馆|游泳|酒店|宾馆|文化中心/.test(n))return 4;
  if(kindsOfPlace[2].match(n)||/市场|超市|百货|家居|食街|酒楼|天虹|沃尔玛|B&Q/.test(n))return 3;
  if(kindsOfPlace[1].match(n)||/[苑阁轩居村府]\d*[栋座]?$|公馆|组团|名邸|豪庭/.test(n))return 1;
  if(/大厦|科技|产业|创业|创新|研发|办公|软件|集团|银行|总部|孵化|写字楼|生态园|工业|厂房/.test(n))return 0;
  return -1;
}
const CELL=100, GX=-8400, GY=-9800, GW=170, GH=208;
const cellOf=(x,y)=>Math.max(0,Math.min(GH-1,Math.floor((y-GY)/CELL)))*GW+Math.max(0,Math.min(GW-1,Math.floor((x-GX)/CELL)));
let atlasCache=null;
// Kernel density on a 100 m grid. Influence is damped across a major road,
// so the road network shapes the edges between neighbouring functions.
function atlas(){
  if(atlasCache)return atlasCache;
  if(!source)source=indexCity();
  const facilities=[],numbered=[];
  roofs.forEach((p,i)=>{
    const kind=placeKind(landmarks[i]);
    if(kind>=0)facilities.push({name:landmarks[i],kind,p,sure:true});
    else if(numberedBlock.test(landmarks[i]))numbered.push({name:landmarks[i],p});
  });
  const known=facilities.length,near=new Map();
  for(let i=0;i<known;i++){
    const f=facilities[i],k=Math.floor(f.p[0]/250)+":"+Math.floor(f.p[1]/250);
    if(!near.has(k))near.set(k,[]);near.get(k).push(f);
  }
  // "3栋" says nothing about use. Borrow the nearest named complex.
  for(const f of numbered){
    const a=Math.floor(f.p[0]/250),b=Math.floor(f.p[1]/250),vote=[0,0,0];
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of near.get(a+i+":"+(b+j))||[])
      if(o.kind<3)vote[o.kind]+=Math.exp(-Math.hypot(o.p[0]-f.p[0],o.p[1]-f.p[1])/90);
    const best=vote.indexOf(Math.max(...vote));
    facilities.push({...f,kind:vote[best]>.03?best:1,sure:false});
  }
  const major=new Uint8Array(GW*GH),lanes=new Float32Array(GW*GH),built=new Float32Array(GW*GH);
  const widths=roads.map(r=>r[4]).sort((a,b)=>a-b),wide=widths[Math.floor(widths.length*.9)]||1e9;
  for(const [a,b,c,d,w] of roads){
    const L=Math.hypot(c-a,d-b),n=Math.max(1,Math.ceil(L/50));
    for(let i=0;i<n;i++){
      const q=cellOf(a+(c-a)*(i+.5)/n,b+(d-b)*(i+.5)/n);
      lanes[q]+=L/n*Math.min(2,w/12);
      if(w>=wide)major[q]=1;
    }
  }
  const field=Array.from({length:6},()=>new Float32Array(GW*GH));
  const splat=(target,x,y,v,R,sigma,barrier)=>{
    const a=Math.floor((x-GX)/CELL),b=Math.floor((y-GY)/CELL),from=cellOf(x,y);
    for(let j=Math.max(0,b-R);j<=Math.min(GH-1,b+R);j++)for(let i=Math.max(0,a-R);i<=Math.min(GW-1,a+R);i++){
      const d=Math.hypot(GX+(i+.5)*CELL-x,GY+(j+.5)*CELL-y);
      let w=v*Math.exp(-d*d/(2*sigma*sigma));
      if(barrier&&d>CELL){
        const mid=((b+j)>>1)*GW+((a+i)>>1),q=j*GW+i;
        if(major[mid]&&mid!==from&&mid!==q)w*=.55;
      }
      target[j*GW+i]+=w;
    }
  };
  for(const f of facilities)splat(field[f.kind],f.p[0],f.p[1],f.sure?1:.3,5,190,true);
  for(const p of roofs)splat(built,p[0],p[1],1,2,110,false);
  const quantile=(a,q)=>{const v=[...a].sort((x,y)=>x-y);return v[Math.floor((v.length-1)*q)]||1e-6};
  const here=all.map(s=>cellOf(s.p[0],s.p[1]));
  const scale=field.map(f=>quantile(here.map(q=>f[q]).filter(v=>v>.02),.6));
  const label=new Int8Array(GW*GH).fill(-1),second=new Int8Array(GW*GH).fill(-1);
  for(let q=0;q<GW*GH;q++){
    if(built[q]<.35)continue;
    const v=field.map((f,k)=>f[q]/scale[k]),order=[0,1,2,3,4,5].sort((a,b)=>v[b]-v[a]);
    label[q]=v[order[0]]<.42?QUIET:order[0];
    if(label[q]!==QUIET&&v[order[1]]>.55&&v[order[1]]>v[order[0]]*.72)second[q]=order[1];
  }
  const roadCells=new Map();
  for(const r of roads)for(let i=Math.floor((Math.min(r[0],r[2])-160)/200);i<=Math.floor((Math.max(r[0],r[2])+160)/200);i++)
    for(let j=Math.floor((Math.min(r[1],r[3])-160)/200);j<=Math.floor((Math.max(r[1],r[3])+160)/200);j++){
      const k=i+":"+j;if(!roadCells.has(k))roadCells.set(k,[]);roadCells.get(k).push(r);
    }
  const laneScale=quantile(here.map(q=>lanes[q]).filter(Boolean),.6);
  return atlasCache={facilities,field,scale,label,second,lanes,laneScale,built,roadCells};
}
// Share of a group's day spent outdoors in the morning, noon, afternoon, night.
const dayParts=["早","午","下午","晚"];
const presence=[[.2,.42,.18,.2],[.24,.16,.2,.4],[.2,.3,.3,.2],[.04,.22,.3,.44],[.06,.26,.36,.32],[.36,.12,.14,.38]];
const weekendCrowd=[.32,1.12,.35,1.5,1.7,.7], crowdSize=[5200,4200,3400,5200,3200,4300];
const crowdPower=[1.15,.95,.65,1.12,1.1,.85];
// Category x crowd, then category x part of the day. Design assumptions.
const taste=[[.8,.5,1.1,1.1,.9,.5],[1.3,.35,.6,.8,.7,.6],[.6,.8,.6,1.1,.6,.2],[.4,.6,1.1,1.1,.9,.3],
  [1.1,.8,.8,.6,.5,.7],[.8,1,.7,.8,.4,.9],[.4,1.2,.2,.9,.9,.2],[.6,.9,.8,.8,.6,.2],[1.4,.4,.5,.6,.3,.3],
  [.5,1.2,.5,.6,.3,.9],[.6,.9,.4,1,.6,.5],[.5,.6,1.1,.9,.7,.2],[.7,.7,.7,.7,.7,.7]];
const hours=[[.15,.8,1.3,1],[1.3,1.1,1,.3],[0,.5,.2,1.6],[.05,.5,1.2,1.2],[.7,1.5,.4,1],[1.4,.6,1,1],[1.6,1.1,.3,.2],
  [0,.1,.2,1.9],[.3,1.7,.4,.8],[.1,.5,.7,1.5],[.3,.6,1,1],[.1,.6,1.3,1.1],[.6,1,.8,1]];
const priceTier=[.3,.5,.8,.4,.35,.45,.72,.75,.62,.5,.78,.5,.5];
const siteCache=new Map();
function siteProfile(s){
  let o=siteCache.get(s.id);
  if(o)return o;
  const A=atlas(),q=cellOf(s.p[0],s.p[1]);
  const mix=A.field.map((f,k)=>f[q]/(f[q]+A.scale[k]));
  const lane=A.lanes[q]/(A.lanes[q]+A.laneScale);
  let road=1e9,width=0;
  for(const [a,b,c,d,w] of A.roadCells.get(Math.floor(s.p[0]/200)+":"+Math.floor(s.p[1]/200))||[]){
    const dx=c-a,dy=d-b,L=dx*dx+dy*dy;
    const t=L?Math.max(0,Math.min(1,((s.p[0]-a)*dx+(s.p[1]-b)*dy)/L)):0;
    const n=Math.hypot(a+t*dx-s.p[0],b+t*dy-s.p[1]);
    if(n<road){road=n;width=w}
  }
  const people=crowdSize.map((n,g)=>n*mix[g]);
  people[5]=crowdSize[5]*(.62*mix[5]+.38*lane);
  people[1]+=260;                                    // Background residents, unknown is not empty.
  const total=people.reduce((a,b)=>a+b,0);
  const wealth=Math.pow(districts[s.r][4]/13000,.35);
  const spend=people.reduce((a,n,g)=>a+n*crowdPower[g],0)/total*wealth;
  // Frontage: distance to the nearest mapped road and how wide that road is.
  const visibility=Math.min(1.18,.68+.34*Math.exp(-road/45)+.16*Math.min(1,width/16));
  let changes=0,vacant=0;
  for(let t=0;t<5;t++){if(s.h[t-1]&&s.h[t]!==s.h[t-1])changes++;if(!s.h[t])vacant++}
  o={mix,people,total,spend,visibility,road,width,access:.55*mix[5]+.45*lane,zone:Math.max(0,A.label[q]<0?QUIET:A.label[q]),
    also:A.second[q],changes,vacant,need:[]};
  siteCache.set(s.id,o);return o;
}
const afford=(k,spend)=>1/(1+Math.exp((priceTier[k]-.62*spend)*4.5));
// People with a plausible reason to buy, per crowd, on an ordinary weekday.
function siteNeed(s,k){
  const o=siteProfile(s);
  return o.need[k]||(o.need[k]=o.people.map((n,g)=>n*taste[k][g]*presence[g].reduce((a,v,t)=>a+v*hours[k][t],0)));
}
const crowdDay=(g,weekend,holiday)=>(weekend?weekendCrowd[g]:1)*(g===2&&holiday?.45:1);
const calibration=[];
// One constant per category. The median address reproduces the category's
// baseline demand, every other address differs only through the chain above.
function conversionBase(k){
  if(calibration[k])return calibration[k];
  const v=all.map(s=>{
    const o=siteProfile(s),n=siteNeed(s,k);
    return n.reduce((a,x,g)=>a+x*(5+2*weekendCrowd[g])/7,0)*afford(k,o.spend)*o.visibility;
  }).sort((a,b)=>a-b);
  return calibration[k]=tradeTypes[k][8]*1.12/v[Math.floor(v.length/2)];
}
function placeDemand(p,s,{weekend,holiday}){
  const o=siteProfile(s),need=siteNeed(s,p.k);
  let footfall=0,target=0;
  for(let g=0;g<6;g++){const c=crowdDay(g,weekend,holiday);footfall+=o.people[g]*c;target+=need[g]*c}
  return {footfall,target,effective:target*afford(p.k,o.spend),
    conversion:conversionBase(p.k)*o.visibility,sensitivity:1.45*Math.max(.7,1.5-.5*o.spend)};
}
const strongest=s=>{const o=siteProfile(s);return o.people.indexOf(Math.max(...o.people))};
function nearFacilities(s,r=500){
  const seen=new Set();
  return atlas().facilities.map(f=>({...f,d:Math.round(Math.hypot(f.p[0]-s.p[0],f.p[1]-s.p[1]))}))
    .filter(f=>f.sure&&f.d<=r).sort((a,b)=>a.d-b.d).filter(f=>!seen.has(f.name)&&seen.add(f.name));
}
// Average-day estimate for planning. It uses the same chain as settleDay but
// leaves out weather, luck and incidents, and says so in the interface.
function evaluate(s,plan){
  const p={...plan,id:s.id};
  const rivals=rivalsAt(p,s,40),{share}=competition(1,rivals);
  let demand=0,footfall=0,effective=0;
  for(const [weekend,n] of [[false,5],[true,2]]){
    const c=placeDemand(p,s,{weekend});
    const price=Math.exp(c.sensitivity*(1-p.price/tradeTypes[p.k][3]));
    demand+=n/7*c.effective*share*c.conversion*Math.min(1.65,price)*contract(p).lift;
    footfall+=n/7*c.footfall;effective+=n/7*c.effective;
  }
  // Quote the crew size that this level of demand can support.
  const quote=crew=>{const b=shopBudget({...p,crew},s.rent);return {...b,crew,day:Math.min(demand*.9,b.capacity)*unitMargin(p)-b.fixed/26}};
  const {fixed,initial,capacity,target,equipment,crew}=[0,1,2,3].map(quote).sort((a,b)=>b.day-a.day)[0];
  const o=siteProfile(s),margin=unitMargin(p),daily=fixed/26;
  const net=Math.min(demand*.9,capacity)*margin-daily-210;
  const stress=Math.min(demand*.62,capacity)*margin-daily-210;
  const safety=initial<0?0:stress>=0?999:Math.floor(initial/-stress);
  const fit=siteNeed(s,p.k).reduce((a,b)=>a+b,0)/o.total;
  const risk=Math.max(0,Math.min(1,.42*Math.min(1,target/Math.max(1,demand)/1.6)+.24*(1-share)/.6+
    .2*Math.min(1,daily/900)+.14*(1-Math.min(1,safety/150))));
  return {s,demand,footfall,effective,share,rivals,fixed,initial,capacity,target,equipment,net,safety,fit,risk,crew,
    coverage:Math.min(demand,capacity)/target};
}
function newVacancies(center,range){
  return all.filter(s=>!s.h[4]&&!businesses.has(s.id)&&Math.hypot(s.p[0]-center[0],s.p[1]-center[1])<range);
}
// Three deliberately different briefs over the same estimates.
function recommend(plan,center){
  let pool=newVacancies(center,2600);
  if(pool.length<12)pool=newVacancies(center,20000);
  const list=pool.map(s=>evaluate(s,plan)).filter(o=>o.initial>=0);
  if(!list.length)return [];
  const rank=f=>{const v=list.map(f).sort((a,b)=>a-b);return o=>{
    let a=0,b=v.length,x=f(o);while(a<b){const m=(a+b)>>1;v[m]<x?a=m+1:b=m}return a/v.length}};
  const rent=rank(o=>o.fixed),flow=rank(o=>o.footfall),safe=rank(o=>o.safety),cover=rank(o=>o.coverage),
    gain=rank(o=>o.net),churn=rank(o=>siteProfile(o.s).changes),fight=rank(o=>1-o.share);
  const briefs=[
    ["稳健经营","固定成本低，现金撑得久",o=>1.3*cover(o)+safe(o)+.9*(1-rent(o))],
    ["富贵险中求","人多，租金也高",o=>1.2*flow(o)+rent(o)+1.1*gain(o)],
    ["逆天改命","换店频繁，竞争激烈",o=>1.3*churn(o)+fight(o)+.6*(1-cover(o))]
  ];
  const chosen=[];
  for(const [title,why,score] of briefs){
    const next=list.filter(o=>chosen.every(c=>Math.hypot(c.s.p[0]-o.s.p[0],c.s.p[1]-o.s.p[1])>160))
      .sort((a,b)=>score(b)-score(a)||a.s.id-b.s.id)[0];
    if(next)chosen.push({...next,title,why});
  }
  return chosen;
}
