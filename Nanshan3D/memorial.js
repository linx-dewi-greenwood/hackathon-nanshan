// Cards for shops the player ran. They live under their own key and never
// touch the simulated five-year archive or the player's active shops.
const memorialKey="nanshan.memorial.v1";
let memorials=[];
function loadMemorials(){
  try{
    memorials=(JSON.parse(localStorage.getItem(memorialKey)||"[]")||[]).filter(c=>c&&typeof c.name==="string"&&typeof c.kind==="string"&&
      typeof c.key==="string"&&Number.isInteger(c.site)&&plots[Math.floor(c.site/1000)]?.[c.site%1000]&&Number.isInteger(c.days)&&Number.isInteger(c.color)&&inks[c.color]).slice(0,60);
  }catch{memorials=[]}
}
function storeMemorials(){try{localStorage.setItem(memorialKey,JSON.stringify(memorials))}catch{flash("浏览器存储不可用，纪念卡只保留到关闭页面")}}
const cardKey=p=>p.id+"-"+(p.opened||"")+"-"+(p.past||[]).length;
const hasCard=p=>memorials.some(c=>c.key===cardKey(p));
function makeCard(p){
  const site=byId(p.id),f=finances(p,site),end=ending(p,site);
  const big=[...(p.events||[])].sort((a,b)=>b.charge-a.charge||a.day-b.day).slice(0,3).sort((a,b)=>a.day-b.day);
  const log=p.log||[],n=Math.max(1,Math.ceil(log.length/60));
  return {key:cardKey(p),site:p.id,name:p.name,kind:p.kind,k:p.k,color:p.color,opened:p.opened||"旧版存档",days:p.day,
    ending:end.key,cause:p.closeReason||end.why,why:end.why,events:big.map(e=>"第 "+e.day+" 天 "+e.event),
    net:p.net,final:f.final,orders:p.orders,curve:log.filter((_,i)=>i%n===0||i===log.length-1).map(r=>r[2]),
    quip:p.epitaph||(p.epitaph=remark(shopFacts(p,site),endStage(p),p.id,p.said||=[]))};
}
function saveCard(p){
  if(hasCard(p))return;
  memorials.unshift(makeCard(p));memorials=memorials.slice(0,60);
  storeMemorials();flash("纪念卡已收进纪念册");
}
function curve(values,cls=""){
  if(!values||values.length<2)return "";
  const lo=Math.min(0,...values),hi=Math.max(1,...values),x=i=>(i*300/(values.length-1)).toFixed(1),y=v=>(66-62*(v-lo)/(hi-lo)).toFixed(1);
  return '<svg class="curve '+cls+'" viewBox="0 0 300 70" preserveAspectRatio="none" role="img" aria-label="现金余额曲线"><path class="zero" d="M0 '+y(0)+'H300"/><path d="M'+values.map((v,i)=>x(i)+" "+y(v)).join("L")+'"/></svg>';
}
function cardFace(c){
  return '<article class="keepsake" style="--paint:'+inks[c.color]+'"><header><i>'+(tradeTypes[c.k]?.[2]||"铺")+"</i><div><b>"+safe(c.name)+"</b><small>"+safe(c.kind)+" · "+addr(byId(c.site))+"</small></div><em>"+safe(c.ending)+
    "</em></header><p>"+safe(String(c.opened))+" 开业，营业 "+fmt(c.days)+" 天，接待 "+fmt(c.orders||0)+" 单。</p>"+
    ((c.events||[]).length?"<p>"+c.events.map(safe).join("；")+"。</p>":"")+"<p>"+safe(c.why||c.cause||"")+"</p><blockquote>"+safe(c.quip||"")+"</blockquote></article>";
}
function album(){
  modal("小店纪念册",memorials.length?memorials.map((c,i)=>cardFace(c)+'<div class="cardActs">'+btn("memo:record:"+i,"经营记录")+btn("memo:visit:"+i,"返回原址")+"</div>").join("")+
    '<p class="muted">这里只记录你虚拟经营过的店，与五年街区档案分开保存。</p>':"<p>还没有纪念卡。你的小店闭店后，可以把它收进这里。</p>");
}
function memoAction(a,i){
  const c=memorials[+i];
  if(a==="album")return album();
  if(!c)return;
  if(a==="visit"){D.close();endScouting();return enter(byId(c.site),4)}
  modal("经营记录",cardFace(c)+"<h3>现金余额</h3>"+curve(c.curve)+row("经营净额","<b>"+signed(c.net)+"</b>","bill")+row("最终投资损益","<b>"+signed(c.final)+"</b>","bill")+
    btn("memo:drop:"+i,"移除这张纪念卡","link"),"memo:album");
  if(a==="drop"){memorials.splice(+i,1);storeMemorials();album()}
}
