// 南山创业互助群. A local, scripted channel. Nothing typed here leaves the
// device, and every view says so. Lines come from dialogue.js, speakers from
// agents.js, news from competition.js.
const chatTabs=[["all","南山全区"],["near","附近街区"],["food","餐饮同行"],["sys","系统消息"]];
const chatLog=[], logCap=160, domCap=80;
const chatState={tab:"all",open:false,settings:false,unread:0,stick:true,wait:2600,queue:[],now:null,topics:[],used:[],replies:[],ctx:null,placed:"",serial:0};
const topicRoom={open:"food",price:"food",tease:"food",hire:"food",staff:"food",gear:"food",good:"food",join:"food",flow:"near",gossip:"near",buyer:"near",lease:"near"};
const everyday=["life","life","life","life","buyer","weather"], shopTalk=["price","tease","hire","staff","join","rent","flow","gear","lease","back","good","gossip","bye","open"];
const chatRoot=$("#chat");
const inTab=(m,tab)=>tab==="all"?m.ch!=="sys":m.ch===tab;
const clock=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
function post(m){
  const msg={id:++chatState.serial,at:Date.now(),ch:"all",kind:"talk",...m};
  chatLog.push(msg);if(chatLog.length>logCap)chatLog.shift();
  if(msg.who&&msg.who!=="me"){lately.push(msg.who);if(lately.length>5)lately.shift()}
  worldDirty=true;
  showLine(msg);
  if(msg.kind==="talk")danmakuLine(msg);
  return msg;
}
const speak=(a,text,ch)=>post({who:a.id,nick:a.nick,first:Array.from(a.first||a.nick)[0],tone:a.tone,role:a.role,text,ch,kind:a===channelAgent?"note":"talk"});
const note=(text,ch="sys")=>post({text,ch,kind:"note"});
// ---- Choosing what to talk about ------------------------------------------
function fillFor(roles,agent,extra){
  const lead=agent?.shop?agent:Object.values(roles).find(a=>a?.shop);
  return {shop:lead?.shop||"街角小铺",kind:kinds[lead?.k]||"小吃",area:area(focused?.r??2),name:agent?.nick||"",...extra};
}
function enqueue(lines,{ch="all",given={},data={},front=false}={}){
  const roles=castTalk(lines,given);
  if(!roles)return false;
  const item={ch,lines:lines.map(l=>({a:roles[l.who],text:fillLine(l.line,fillFor(roles,roles[l.who],data))}))};
  if(front)chatState.queue.unshift(item);else chatState.queue.push(item);
  // Fast days and long forecasts must not pile up talk nobody can read.
  if(chatState.queue.length>3)chatState.queue.length=3;
  return true;
}
function pickTalk(topic,given={}){
  const need=Object.keys(given);
  const pool=talks.filter(t=>t.topic===topic&&!chatState.used.includes(t.id)&&need.every(n=>t.lines.some(l=>l.who===n)));
  while(pool.length){
    const t=pool.splice(Math.floor(Math.random()*pool.length),1)[0],roles=castTalk(t.lines,given);
    if(!roles)continue;
    // A shop opens or closes once. Its owner does not announce it again.
    const lead=roles.x||roles.n;
    if(["bye","open"].includes(topic)&&lead){if(lead.told?.includes(topic))continue;(lead.told||=[]).push(topic)}
    chatState.used.push(t.id);if(chatState.used.length>130)chatState.used.shift();
    return {t,roles};
  }
  return null;
}
function ambient(){
  const part={morning:"morning",noon:"noon",evening:"night",night:"night",calm:"life"}[dayPart()];
  for(let i=0;i<6;i++){
    const topic=nostalgic()?(Math.random()<.75?"old":"life"):Math.random()<.62?[...everyday,part,part][Math.floor(Math.random()*8)]:shopTalk[Math.floor(Math.random()*shopTalk.length)];
    if(topic!=="life"&&chatState.topics.includes(topic))continue;
    const hit=pickTalk(topic);
    if(!hit)continue;
    chatState.topics.push(topic);if(chatState.topics.length>3)chatState.topics.shift();
    return enqueue(hit.t.lines,{ch:topicRoom[topic]||"all",given:hit.roles});
  }
  chatState.used.splice(0,30);
}
function chatLife({a,from,to,renamed}){
  if(renamed)note(renamed+" 把昵称改成了 "+a.nick,"all");
  if(to==="away")return note(a.nick+" 退出了群聊","all");
  if(from==="away")note(a.nick+" 重新加入了群聊","all");
  const plan={new:["open",{n:a}],shut:["bye",{x:a}],hot:["good",{g:a}],plan:["back",{p:a}],broke:["tease",{t:a}]}[to];
  if(!plan)return;
  const hit=pickTalk(...plan);
  if(hit)enqueue(hit.t.lines,{ch:"food",given:hit.roles});
}
// ---- News from the street -------------------------------------------------
const kindName=e=>e.shopKind||kinds[e.k]||"小店";
function newsLine(e){
  const who="「"+e.shop+"」",at=(e.d?e.d+" 米外":"附近")+who,diff=e.scope==="street"&&e.before!==e.after?"，你的分流 "+e.before+"% → "+e.after+"%":"";
  const mark=e.scope==="mine"?"【我的店 第 "+e.day+" 天】":e.scope==="street"?"【竞品 第 "+e.day+" 天】":"【街坊】";
  return mark+({open:at+"开张，做"+kindName(e),promo:at+"促销，"+(e.price?"¥"+e.price+" 一份":"降价中"),promoEnd:at+"恢复原价",close:at+"关门，铺位转让",takeover:"「"+e.old+"」的铺位换成"+who+"，做"+kindName(e),
    hot:at+"门口排起了队",broke:e.scope==="mine"?"「"+e.mine+"」现金偏紧，剩 ¥"+fmt(e.cash):at+"周转吃紧，招牌灯时亮时暗",loss:"「"+e.mine+"」"+e.event+"，支出 ¥"+fmt(e.charge||0),incident:"「"+e.mine+"」遇到"+e.event,
    full:"「"+e.mine+"」需求 "+e.demand+" 单，接单上限 "+e.capacity,opened:"「"+e.mine+"」挂牌开业",closed:"「"+e.mine+"」闭店，营业 "+e.days+" 天",adopted:"「"+e.mine+"」采用推演，来到第 "+e.days+" 天"})[e.kind]+(e.digest?"。"+e.digest:"")+diff;
}
function chatEvent(e){
  const line=newsLine(e);
  note(line);
  if(e.away||!onStreet())return;
  const ledger={full:"full",loss:"loss",incident:"incident",opened:"opened",closed:"closed",adopted:"adopted"}[e.kind];
  let rows=e.scope==="mine"?ledgerTalk[ledger]:eventTalk[e.kind];
  // When the ledger shows a clear shift, regulars talk about that instead.
  if(e.scope==="street"&&e.after-e.before>=4&&Math.random()<.45)rows=ledgerTalk.diverted;
  if(e.scope==="street"&&e.before-e.after>=4&&Math.random()<.6)rows=ledgerTalk.eased;
  if(!rows)return;
  const fresh=rows.filter(r=>!chatState.used.includes(r)),raw=(fresh.length?fresh:rows)[Math.floor(Math.random()*(fresh.length||rows.length))];
  chatState.used.push(raw);if(chatState.used.length>130)chatState.used.shift();
  const lines=parseTalk(raw),given={};
  if(e.scope!=="mine"&&e.shop&&rows!==ledgerTalk.diverted&&rows!==ledgerTalk.eased){
    const owner=ownerFor(e.site,e.shop,e.k),seat={open:"n",takeover:"n",hot:"g",close:"x"}[e.kind];
    if(seat&&lines.some(l=>l.who===seat))given[seat]=owner;
    if(e.scope==="street"&&e.kind==="close"&&owner.state!=="shut")setState(owner,"shut");
  }
  enqueue(lines,{ch:"near",given,front:true,data:{shop:e.shop,old:e.old||"",kind:kindName(e),d:e.d||"几十",price:e.price?fmt(e.price):"",mine:e.mine||"",split:e.after,event:e.event||"",charge:fmt(e.charge||0),days:e.days||e.day||0}});
}
// ---- Talking back ----------------------------------------------------------
const ledgerWord={
  loss:p=>p.last&&"账上写着：「"+p.name+"」今天接了 "+p.last.served+" 单，净 "+signed(p.last.net)+"，现金还有 "+yuan(p.cash),
  win:p=>p.last&&(p.last.net>0?"看到了，「"+p.name+"」今天净赚 ¥"+fmt(p.last.net):"「"+p.name+"」今天净 "+signed(p.last.net)+"，先别急着庆祝"),
  flow:p=>p.last&&"「"+p.name+"」今天想进店的 "+p.last.demand+" 单，接下了 "+p.last.served+" 单",
  rival:p=>{const r=rivalsAt(p,byId(p.id),p.day).filter(r=>r.direct).sort((a,b)=>b.weight-a.weight)[0];return r&&"离你最近最凶的是「"+brandOf(p,r)+"」，"+r.d+" 米，"+(r.promo?"正在卖 ¥"+r.price+"，":"")+"大约分走 "+Math.round(r.weight*100)+"%"},
  staff:p=>"「"+p.name+"」现在 "+p.crew+" 个雇员，"+(p.last?"上限 "+p.last.capacity+" 单，今天来了 "+p.last.demand+" 单":"还没开张，先看两天"),
  price:p=>"你现在卖 ¥"+p.price+(p.strategy===2?" 打九折":"")+"，单均成本 ¥"+p.materials
};
function sendMine(raw){
  const text=String(raw).replace(/\s+/g," ").trim().slice(0,120);
  if(!text)return false;
  const ch=chatState.tab==="sys"?"all":chatState.tab;
  post({who:"me",nick:"我",first:"我",tone:"#a9492f",role:"",text,ch,kind:"mine"});
  chatState.stick=true;scrollChat();
  chatState.replies=answer(text,ch);
  return true;
}
function answer(text,ch){
  const now=Date.now(),old=chatState.ctx&&now-chatState.ctx.at<120000?chatState.ctx:null;
  if(crisis.test(text)){chatState.ctx=null;chatState.queue.length=0;return [{a:channelAgent,text:crisisReply,ch,wait:500}]}
  const rule=replyRules.find(r=>r.test(text)),follow=!rule||rule.topic===old?.topic;
  const use=rule||(old&&replyRules.find(r=>r.topic===old.topic))||anyReply,topic=use.topic||"any";
  if(use.who==="y")return [{a:channelAgent,text:use.say[0],ch,wait:600}];
  const turn=old&&old.topic===topic?old.turn+1:0,said=old?.said||[];
  const seat=()=>{const who=use.who||"ocw",list=agents.filter(a=>present(a)&&[...who].some(r=>seats[r](a))&&!lately.slice(-1).includes(a.id));return list[Math.floor(Math.random()*list.length)]};
  // The same person carries on when the player answers them.
  const first=follow&&old?.a&&present(old.a)&&Math.random()<.75?old.a:seat()||agents[0];
  const pick=list=>{const left=list.filter(t=>!said.includes(t)),t=(left.length?left:list)[Math.floor(Math.random()*(left.length||list.length))];said.push(t);return t};
  const p=venture&&!preview&&!venture.closed?venture:null,fact=turn===0&&p&&ledgerWord[topic]?.(p);
  const out=[{a:first,text:fact||pick(turn>0&&use.then?use.then:use.say),ch,wait:1100+Math.random()*900}];
  if(Math.random()<(fact?.length?.85:.55)){
    const b=seat();
    if(b&&b!==first)out.push({a:b,text:pick(fact?use.say:turn>0?use.say:use.then||use.say),ch,wait:1700+Math.random()*1300});
  }
  chatState.ctx={topic,turn,a:first,at:now,said:said.slice(-8)};
  return out;
}
// ---- Pace -------------------------------------------------------------------
const chatLive=()=>onStreet()&&!forecast&&!D.open;
function stepChat(dt){
  chatRoot.hidden=M.hidden||!!scouting||filming();
  if(!chatRoot.hidden)placeChat();
  if(!chatLive())return;
  const s=chatState,r=s.replies[0];
  if(r){
    if((r.wait-=dt)<=0){s.replies.shift();speak(r.a,r.text,r.ch);s.wait=Math.max(s.wait,3200)}
    return;
  }
  if((s.wait-=dt)>0)return;
  if(!s.now&&s.queue.length)s.now=s.queue.shift();
  if(s.now){
    const l=s.now.lines.shift();
    speak(l.a,l.text,s.now.ch);
    const next=s.now.lines[0];
    if(next)s.wait=Math.min(3600,1100+next.text.length*70)*[1.15,.9,.72][heat.level];
    else{
      // Real groups go quiet between topics.
      s.now=null;
      const [a,b]=[[9000,21000],[5000,11000],[2600,6000]][heat.level];
      s.wait=s.queue.length?1800:(a+(b-a)*Math.random())*(prefs.calm?2.6:1);
    }
    return;
  }
  ambient();s.wait=300;
}
// ---- Window -----------------------------------------------------------------
function lineNode(m){
  const el=document.createElement("div");el.className="line "+m.kind;
  if(m.kind==="note"){el.textContent=m.text;return el}
  const face=document.createElement(m.kind==="mine"?"i":"button"),body=document.createElement("div"),head=document.createElement("small"),text=document.createElement("p");
  face.className="face";face.textContent=m.first||"客";face.style.background=m.tone;
  if(m.kind!=="mine"){face.dataset.a="chat:who:"+encodeURIComponent(m.who);face.title="查看这个模拟角色";face.setAttribute("aria-label",m.nick+"，查看模拟角色")}
  head.textContent=m.kind==="mine"?clock(m.at):m.nick+(roleName[m.role]?" · "+roleName[m.role]:"")+"　"+clock(m.at);
  text.textContent=m.text;                         // Typed text is never parsed as markup.
  body.append(head,text);el.append(face,body);return el;
}
const chatBox=()=>$("#chatLines"), atEnd=()=>{const b=chatBox();return !(b.scrollHeight-b.scrollTop-b.clientHeight>=28)};
function showLine(m){
  const s=chatState,mine=m.kind==="mine";
  if(s.open)s.stick=atEnd();                      // Someone reading older lines is left alone.
  if(!s.open||!inTab(m,s.tab)||!s.stick&&!mine){
    if(!mine&&(m.kind==="talk"||m.ch!=="sys"))s.unread=Math.min(99,s.unread+1);
    updateBadge();
  }
  if(!s.open||!inTab(m,s.tab))return;
  const box=chatBox();
  box.append(lineNode(m));
  while(box.children.length>domCap)box.firstChild.remove();
  if(s.stick)scrollChat();
}
function scrollChat(){
  if(!chatState.open)return;
  const box=chatBox();box.scrollTop=box.scrollHeight;chatState.unread=0;updateBadge();
}
function updateBadge(){
  const s=chatState,n=s.unread;
  const pill=$("#chatPill em"),more=$("#chatMore");
  pill.hidden=!n;pill.textContent=n>98?"99+":n;
  more.hidden=!s.open||s.stick||!n;more.textContent=n+" 条新消息 ↓";
}
function renderChat(){
  const s=chatState;
  chatRoot.classList.toggle("open",s.open);
  $("#chatPill").setAttribute("aria-expanded",String(s.open));
  $("#chatWin").hidden=!s.open;s.placed="";
  if(!s.open){updateBadge();return}
  $("#chatTabs").innerHTML=chatTabs.map(([k,n])=>btn("chat:tab:"+k,n,k===s.tab?"on":"",'role="tab" aria-selected="'+(k===s.tab)+'"')).join("");
  $("#chatSet").hidden=!s.settings;
  if(s.settings)$("#chatSet").innerHTML="<b>频道设置</b>"+
    [["danmaku","弹幕",prefs.danmaku],["calm","清静模式",prefs.calm],["motion","动态效果",prefs.motion]].map(([k,n,on])=>btn("chat:"+k,"<span>"+n+"</span><i></i>","switch"+(on?" on":""),'role="switch" aria-checked="'+on+'"')).join("")+
    '<div class="density"><span>弹幕密度</span>'+["少","中","多"].map((n,i)=>btn("chat:density:"+i,n,prefs.density===i?"on":"",'aria-pressed="'+(prefs.density===i)+'"')).join("")+"</div>"+btn("chat:reset","窗口放回默认位置","link")+
    (reducedMotion()?"<small>系统已开启减少动态效果，人物、动画和弹幕保持关闭。</small>":"");
  const box=chatBox();box.replaceChildren(...chatLog.filter(m=>inTab(m,s.tab)).slice(-domCap).map(lineNode));
  s.stick=true;scrollChat();placeChat();
}
function chatAction(x,y){
  const s=chatState;
  if(x==="open"||x==="close"){s.open=x==="open"?!s.open:false;prefs.open=s.open;s.settings=false;savePrefs();renderChat();if(!s.open)$("#chatPill").focus()}
  else if(x==="tab"){s.tab=y;renderChat()}
  else if(x==="settings"){D.close();s.settings=!s.open||!s.settings;s.open=true;renderChat()}
  else if(x==="more"){s.stick=true;scrollChat()}
  else if(x==="who")agentCard(decodeURIComponent(y));
  else if(x==="reset"){prefs.box=null;savePrefs();renderChat()}
  else{
    if(x==="density")prefs.density=+y;else if(["danmaku","calm","motion"].includes(x))prefs[x]=!prefs[x];else return;
    savePrefs();clearDanmaku();
    if(x==="motion"){resetCrowd();for(const o of standList){o.anim=null;buildStand(o)}if(!M.hidden)draw();}
    renderChat();
  }
}
const chatShun=["header","#controls","#dock","#tradeBar","#tradeNav","#panel","#orient","#time",".credit","#nearbyCue","#story"];
// Find a free spot from the lower right corner upwards. A place the player
// chose is kept unless a control or the ledger would end up underneath.
function placeChat(force=false){
  const s=chatState,trade=$("#tradeBar").offsetHeight,key=[W,H,s.open,!!venture,trade,$("#time").hidden,$("#nearbyCue").hidden,s.settings,prefs.box].join();
  if(key===s.placed&&!force)return;
  s.placed=key;
  const shut=chatShun.map(q=>$(q)).filter(e=>e&&!e.hidden&&e.offsetWidth).map(e=>{const r=e.getBoundingClientRect();return [r.left-6,r.top-M.offsetTop-6,r.right+6,r.bottom-M.offsetTop+6]});
  const small=tiny()||H<=500,pill=$("#chatPill"),el=s.open?$("#chatWin"):pill;
  let w=pill.offsetWidth||44,h=pill.offsetHeight||44,want=null;
  if(s.open){
    w=Math.min(W-(small?68:110),venture?304:336);h=Math.min(H-96,small?300:venture?236:270);
    if(prefs.box&&!small){const [r,b,u,v]=prefs.box;w=Math.min(W-40,u);h=Math.min(H-60,v);want=[Math.max(6,Math.min(W-w-6,r)),Math.max(6,Math.min(H-h-6,b))]}
  }
  const free=(r,b,hh=h)=>{const L=W-r-w,T=H-b-hh;return L>=4&&T>=8&&shut.every(([l,t,u,v])=>L>=u||L+w<=l||T>=v||T+hh<=t)};
  let spot=want&&free(...want)?want:null;
  for(let hh=h;!spot&&hh>=(s.open?170:h);hh-=26)for(const r of small?[10,58,W-w-10]:[24,84,W-w-24])for(let b=small?14:20;b<H-hh-8&&!spot;b+=8)if(free(r,b,hh)){spot=[r,b];h=hh}
  spot||=[10,H-h-10];
  const moved=el.style.right!==spot[0]+"px"||el.style.bottom!==spot[1]+"px"||s.shown!==s.open;
  s.shown=s.open;
  el.style.right=spot[0]+"px";el.style.bottom=spot[1]+"px";
  if(s.open){el.style.width=w+"px";el.style.height=h+"px"}
  if(moved&&!frame)layout();                      // Labels make room for the window.
}
// Dragging the title bar moves the window, the corner grip resizes it.
function dragChat(e,resize){
  if(e.button||tiny()||e.target.closest("button")&&!resize)return;
  e.preventDefault();
  const el=$("#chatWin"),r=el.getBoundingClientRect(),from=[e.clientX,e.clientY],box=[W-r.right,H+M.offsetTop-r.bottom,r.width,r.height];
  const move=q=>{
    const dx=q.clientX-from[0],dy=q.clientY-from[1];
    const b=resize?[box[0],box[1],Math.max(270,Math.min(520,box[2]-dx)),Math.max(190,Math.min(H-40,box[3]-dy))]:[box[0]-dx,box[1]-dy,box[2],box[3]];
    b[0]=Math.max(6,Math.min(W-b[2]-6,b[0]));b[1]=Math.max(6,Math.min(H-b[3]-6,b[1]));
    prefs.box=b.map(Math.round);
    el.style.right=b[0]+"px";el.style.bottom=b[1]+"px";el.style.width=b[2]+"px";el.style.height=b[3]+"px";
  };
  const end=()=>{removeEventListener("pointermove",move);removeEventListener("pointerup",end);removeEventListener("pointercancel",end);savePrefs();chatState.placed="";placeChat();layout()};
  addEventListener("pointermove",move);addEventListener("pointerup",end);addEventListener("pointercancel",end);
}
function restoreChat(list){
  for(const m of Array.isArray(list)?list:[]){
    if(!m||typeof m.text!=="string"||m.text.length>400||!["talk","note","mine"].includes(m.kind)||!["all","near","food","sys"].includes(m.ch)||!Number.isFinite(m.at))continue;
    chatLog.push({id:++chatState.serial,at:m.at,ch:m.ch,kind:m.kind,text:m.text,who:String(m.who||""),nick:String(m.nick||"").slice(0,24),first:Array.from(String(m.first||"客"))[0],tone:/^#[0-9a-f]{6}$/i.test(m.tone)?m.tone:"#6d7468",role:roleName[m.role]?m.role:""});
  }
}
function startChat(){
  chatRoot.innerHTML='<button id="chatPill" data-a="chat:open" aria-expanded="false" title="南山创业互助群（本地模拟）"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5"/></svg><span>互助群</span><em hidden></em></button>'+
    '<div id="chatWin" role="region" aria-label="南山创业互助群，本地模拟频道" hidden><div id="chatGrip" title="拖动调整大小"></div><div id="chatHead"><div><b>南山创业互助群</b><small>本地模拟频道 · 没有真人在线</small></div>'+ib("chat:settings","settings","频道设置")+ib("chat:close","down","收起群聊")+
    '</div><div id="chatTabs" role="tablist"></div><div id="chatSet" hidden></div><div id="chatLines" role="log" aria-live="off" tabindex="0"></div><button id="chatMore" data-a="chat:more" hidden></button>'+
    '<form id="chatForm" autocomplete="off"><input id="chatInput" maxlength="120" enterkeyhint="send" aria-label="发言，只留在本机" placeholder="说点什么，只留在本机"><button aria-label="发送">发送</button></form></div>';
  $("#chatForm").onsubmit=e=>{e.preventDefault();const i=$("#chatInput");if(sendMine(i.value))i.value=""};
  // Typing never reaches the map's shortcuts. Escape leaves the field first.
  const keys=e=>{e.stopPropagation();if(e.type==="keydown"&&e.key==="Escape"&&!e.isComposing)$("#chatInput").blur()};
  for(const t of ["keydown","keyup","keypress"])$("#chatInput").addEventListener(t,keys);
  $("#chatLines").addEventListener("scroll",()=>{const s=chatState;s.stick=atEnd();if(s.stick)s.unread=0;updateBadge()},{passive:true});
  $("#chatHead").addEventListener("pointerdown",e=>dragChat(e,false));$("#chatGrip").addEventListener("pointerdown",e=>dragChat(e,true));
  if(!chatLog.length)note("这里是本地模拟频道。所有昵称、店铺和消息都由这台设备生成，没有真人在线。","all");
  chatState.open=prefs.open??(innerWidth>=1100&&innerHeight>=680);
  renderChat();
}
