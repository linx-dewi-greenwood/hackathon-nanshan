// Street bulletin: one quiet line of moving news under the header. Real events
// of the simulated street come first, invented city notes fill the gaps. The
// notes are scenery and never touch the ledger.
let heroBox=null;                                // Screen box of the enlarged shop, set by layout().
const dmLayer=$("#danmaku"), dmQueue=[], dmLive=[], dmRecent=[];
let dmView=null,dmHeld=false,dmPointer=false,dmStill=0,dmShown="";
// [g:…] gain, [l:…] loss, [r:…] risk. Everything else keeps the text colour.
const cityNews=[
 "南头古城|一家独立咖啡馆今天正式营业","科技园|陈先生投入 36 万元开了一家轻食店","白石洲|一家经营了 847 天的糖水铺宣布[r:歇业]",
 "后海|某烘焙店本月净利润达到 [g:2.3 万元]","西丽|一家火锅店[l:连续三个月亏损]，正在寻求转让","蛇口|有人接手了上周刚刚倒闭的餐厅",
 "大学城|暑假到了，附近奶茶店营业额[l:下降 42%]","南油|一位店主决定再坚持最后一个月","科技园|两家相距不到 50 米的咖啡馆同时推出了 9.9 元套餐",
 "后海|一家咖啡馆开业第三天，老板已经认识了附近所有外卖员","南头古城|新开的面包店今天第一次卖完了所有面包","科技园|一家轻食店宣布暂停营业，老板说想先吃顿好的",
 "蛇口|一家花店接到第一笔婚礼订单，老板关门后又把价格算了三遍","华侨城|开了四年的书店续租成功，房东也买了一本","西丽|面馆老板学会了做短视频，今天有两个人专程来吃",
 "前海|写字楼一楼的茶铺等来了楼上第一家搬进来的公司","南头|卤味摊换了新招牌，熟客绕了一圈才找到","白石洲|一位店主还清了开店借款，请隔壁喝了杯奶茶",
 "后海|周末下雨，甜品店少卖了一半，老板给自己做了一份","科技园|便当店午市首次突破 [g:200 单]，厨师申请坐一会儿","蛇口|海边烧烤店装修延期第三次，桌椅已经先到了",
 "南油|裁缝铺旁边开了咖啡馆，两家共用一把遮阳伞","华侨城|旺季结束，一家冰室把营业时间[r:缩短两小时]","西丽|学生毕业了，奶茶店老板留下了三张没用完的积分卡",
 "南头古城|两位合伙人为店名吵了一周，最后用了房东起的","大学城|开学第一天，打印店隔壁的早餐铺[g:回本]","前海|一家面包店试营业，第一位客人是来问路的",
 "蛇口|经营了三年的小馆今天最后一次拉下卷帘门，街坊送来了花","白石洲|糖水铺原址挂出新招牌，做的还是糖水","科技园|深夜食堂老板决定周日休息，这是开业以来第一次",
];
const newsArea=e=>{const id=e.site??e.owner;return id==null||!byId(id)?"":area(byId(id).r)};
const yuanMark=(n,c="l")=>"["+c+":¥"+fmt(n)+"]";
function danmakuEvent(e){
  if(e.away||nostalgic()&&e.scope!=="mine")return;
  const text={open:(e.d||"几十")+" 米外「"+e.shop+"」开张",promo:"「"+e.shop+"」降到 ¥"+e.price,close:"「"+e.shop+"」[r:关门]了",takeover:"「"+e.old+"」换成「"+e.shop+"」",hot:"「"+e.shop+"」门口排队了",broke:e.scope==="mine"?"我的店「"+e.mine+"」[r:现金偏紧]":"",
    loss:"我的店「"+e.mine+"」"+e.event+(e.charge?"，支出 "+yuanMark(e.charge):""),incident:"我的店「"+e.mine+"」"+e.event,full:"我的店「"+e.mine+"」今天满座",opened:"我的店「"+e.mine+"」开业大吉",closed:"我的店「"+e.mine+"」闭店了，辛苦"}[e.kind];
  if(!text)return;
  dmQueue.push(newsArea(e)+"|"+text);
  if(dmQueue.length>8)dmQueue.shift();
}
function nextNews(){
  if(dmQueue.length)return dmQueue.shift();
  const pool=nostalgic()?quickLines.old.map(t=>area(focused.r)+"|"+t):cityNews;
  const fresh=pool.filter(t=>!dmRecent.includes(t)),list=fresh.length?fresh:pool,text=list[Math.floor(Math.random()*list.length)];
  dmRecent.push(text);if(dmRecent.length>Math.min(22,pool.length-3))dmRecent.shift();
  return text;
}
function newsNode(line){
  const el=document.createElement("span"),cut=line.indexOf("|"),place=line.slice(0,cut);
  el.className="news";
  const add=(text,cls)=>{if(!text)return;const n=document.createElement(cls==="b"?"b":"span");if(cls&&cls!=="b")n.className=cls;n.textContent=text;el.append(n)};
  add(place,"b");
  for(const part of line.slice(cut+1).split(/(\[[glr]:[^\]]+\])/)){
    const m=part.match(/^\[([glr]):(.+)\]$/);
    m?add(m[2],{g:"gain",l:"loss",r:"risk"}[m[1]]):add(part);
  }
  return el;
}
const tickerOn=()=>!(H<=500)&&prefs.danmaku&&!prefs.calm&&!M.hidden&&!scouting&&!filming();
function clearDanmaku(){
  for(const b of dmLive.splice(0)){b.run?.cancel();b.el.remove()}
  dmQueue.length=0;dmStill=0;
}
function holdTicker(){for(const b of dmLive)dmHeld||dmPointer?b.run?.pause():b.run?.play();dmLayer.classList.toggle("held",dmHeld)}
function toggleTicker(on=!prefs.danmaku){
  prefs.danmaku=on;if(on)prefs.calm=false;
  savePrefs();clearDanmaku();if(D.open)D.close();stepDanmaku(0);
  flash(on?"街区动态已开启":"街区动态已隐藏，可在「地图工具 › 群聊、快讯与动态效果」里重新打开");
  if(!M.hidden)layout();
}
function launch(line,ahead=0){
  const el=newsNode(line);dmView.append(el);
  const w=el.offsetWidth,room=dmView.clientWidth,v=tiny()?32:38,duration=(room+w)/v*1000;
  const run=el.animate([{transform:"translate3d("+room+"px,0,0)"},{transform:"translate3d("+-w+"px,0,0)"}],{duration,easing:"linear",fill:"both"});
  const b={el,w,v,room,run};dmLive.push(b);
  if(ahead)run.currentTime=ahead*room/v*1000;
  if(dmHeld||dmPointer)run.pause();
  run.onfinish=()=>{el.remove();dmLive.splice(dmLive.indexOf(b),1)};
}
function stepDanmaku(dt){
  if(!dmView)return;
  const on=tickerOn();
  if(on!==dmShown){dmShown=on;document.body.classList.toggle("ticking",on);clearDanmaku()}
  if(!on||document.hidden)return;
  if(!motionOn()){                               // Reduced motion: one still line, changed now and then.
    if((dmStill-=dt)>0)return;
    dmStill=9000;dmView.replaceChildren(newsNode(nextNews()));return;
  }
  const last=dmLive.at(-1);
  if(!last){dmView.replaceChildren();return launch(nextNews(),.62)}
  if((last.run.currentTime||0)/1000*last.v-last.w>=[90,56,36][prefs.density])launch(nextNews());
}
function startTicker(){
  dmLayer.innerHTML='<span class="newsTag"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 19v-5M12 19V5M19 19v-9"/></svg><b>街区动态</b><small>模拟</small></span><div class="newsRail" title="点按暂停或继续"></div>'+ib("ticker","close","隐藏街区动态");
  dmView=$("#danmaku .newsRail");
  if(!dmView)return;
  dmView.addEventListener("click",()=>{dmHeld=!dmHeld;holdTicker()});
  dmView.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"){dmPointer=true;holdTicker()}});
  dmView.addEventListener("pointerleave",()=>{dmPointer=false;holdTicker()});
}
startTicker();
loadWorld();
startChat();
startWorld();
document.addEventListener("visibilitychange",startWorld);
addEventListener("pagehide",saveWorld);
