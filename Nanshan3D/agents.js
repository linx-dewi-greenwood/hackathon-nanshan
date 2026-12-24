// The regulars of the simulated channel. Each keeps one identity, one shop
// and a short history, so nobody praises a shop that closed last week.
// nickname|role|district|category|temper|way of speaking
const cast0=`
阿橙|own|2|0|热心|爱用叠词|new
半杯阿敏|own|3|0|好胜|句子短|hot
老茶壶|own|4|0|慢性子|先叹气再说话|ok
桂花小姐|own|7|0|细心|客气|low
小满姐|own|2|3|温和|像在聊家常|ok
糖水阿姨|own|4|3|念旧|总提从前|ok
芋圆本圆|own|1|3|乐天|自嘲|low
雾岛店长|own|3|1|安静|惜字如金|ok
手冲老周|own|2|1|讲究|爱讲道理|low
慢半拍阿雅|own|7|1|随和|回复很慢|hot
八点半开门|own|5|1|守时|报时间|ok
独立咖啡小林|own|0|1|理想主义|文艺|shut
夜航老陈|own|7|7|豪爽|嗓门大|hot
炭火阿海|own|5|7|直率|不拐弯|ok
烟熏阿强|own|4|7|爱面子|嘴硬|low
早安夫妻档|own|4|4|勤快|两个人轮流打字|ok
豆浆不加糖|own|0|4|踏实|起得早|ok
第一笼|own|6|6|稳重|像在报菜名|hot
手擀面老韩|own|0|4|固执|认死理|ok
葱花小面|own|5|4|爽快|一句话|new
木勺烘焙|own|1|5|有耐心|带一点甜|ok
第三炉|own|2|5|较真|讲数字|low
青叶食堂|own|3|8|自律|劝人早睡|new
半饱小唐|own|2|8|健谈|问号很多|ok
阿婆卤水|own|7|9|慈祥|叫人孩子|ok
巷尾卤味哥|own|5|9|油滑|爱开玩笑|ok
阿芳花档|own|4|10|细腻|说花|ok
晚灯书屋|own|7|11|淡泊|引旧书|low
加盟老郭|join|2|0|懊悔|劝人别签|low
火锅加盟阿斌|join|6|2|硬撑|数日子|low
刚签完的小杜|join|5|0|兴奋|感叹|new
川味阿勇|join|3|2|精明|算账|ok
刚毕业的小何|plan|2|1|冲动|提问|plan
想开店的Momo|plan|1|3|谨慎|列清单|plan
辞职第三天|plan|3|8|焦虑|深夜出现|plan
二战老吴|plan|5|4|清醒|先看合同|plan
又来了阿may|plan|7|5|倔强|笑着说|plan
关过店的老谭|own|4|2|沉稳|留白|shut
前店主小岳|own|0|0|坦白|讲教训|shut
房东黄叔|land|2|-1|和气|绕弯子|-
房东林太|land|7|-1|直接|开口就是数|-
收租的阿昌|land|4|-1|低调|只发一句|-
商铺中介小马|agent|2|-1|殷勤|永远乐观|-
旺铺阿Ken|agent|3|-1|自来熟|见谁都说旺|-
招商经理Vivian|inv|6|0|职业|标准话术|-
诚招加盟李经理|inv|2|2|执着|名额有限|-
设备回收老赵|rec|5|-1|敏锐|消息灵通|-
二手厨具阿坤|rec|0|-1|实在|报价快|-
跑单小飞|rid|2|-1|麻利|边跑边说|-
雨天骑手大刘|rid|3|-1|可靠|报路况|-
蛇口闪送阿杰|rid|7|-1|幽默|碎碎念|-
科技园打工人|wrk|2|-1|疲惫|自嘲|-
后海第八杯咖啡|wrk|3|-1|亢奋|语速快|-
准点下班的鱼|wrk|6|-1|随性|云淡风轻|-
深大小鹿|stu|2|-1|活泼|叽叽喳喳|-
西丽考研人|stu|0|-1|紧绷|计时|-
社团搬桌子的|stu|2|-1|热血|到处借东西|-
三栋王阿姨|res|4|-1|热心肠|消息最快|-
遛狗的陈伯|res|7|-1|悠闲|天气播报|-
老南头街坊|res|4|-1|念旧|从前如何|-
带娃的楼下妈妈|res|1|-1|温柔|三心二意|-
阳台种葱的人|res|5|-1|平静|生活细节|-
吃遍南山的豆|blog|3|-1|挑剔|打分|-
一只路过的胖丁|blog|7|-1|松弛|拍照|-
连锁区域经理Leo|reg|3|0|自信|讲打法|-
某连锁拓店组小钱|reg|6|1|客套|数人头|-`;
const roleName={own:"店主",join:"加盟商",plan:"筹备开店",land:"房东",agent:"商铺中介",inv:"招商经理",rec:"设备回收",rid:"外卖骑手",wrk:"上班族",stu:"学生",res:"居民",blog:"美食博主",reg:"连锁区域经理",sys:"系统"};
const roleIcon={own:"shop",join:"shop",plan:"target",land:"homes",agent:"pin",inv:"ticket",rec:"settings",rid:"forward",wrk:"office",stu:"campus",res:"homes",blog:"save",reg:"chart",sys:"layers"};
const moodWord={new:"新开张",ok:"平稳",hot:"生意好",low:"勉强维持",broke:"资金告急",shut:"已闭店",plan:"筹备中",away:"已退群","-":""};
const cashWord={new:"刚投完钱",ok:"够周转",hot:"有结余",low:"偏紧",broke:"见底",shut:"清算完毕",plan:"还没花出去",away:"未知","-":"不透露"};
const avatarTones=["#8b4a36","#2d6558","#a0702c","#6a5a86","#7b7440","#3f6784","#94526a","#5a6e4a"];
const agents=[],agentById=new Map();
let agentShift=0;
function addAgent(row,id){
  const [nick,role,area,k,temper,style,state]=row,a={id,nick,first:nick,role,area:+area,k:+k,temper,style,state,shop:null,history:[],site:null};
  a.tone=avatarTones[(agents.length*5+a.area)%8];
  if(["own","join"].includes(role)&&k>=0)a.shop=names[k][(agents.length*3+a.area)%8];
  if(state==="shut")a.history.push("「"+a.shop+"」闭店");
  agents.push(a);agentById.set(id,a);return a;
}
cast0.trim().split("\n").forEach((line,i)=>addAgent(line.split("|"),"a"+i));
// Ties decide who comforts, who teases and who collects the rent.
agents.forEach((a,i)=>{
  const same=agents.filter(b=>b!==a&&b.area===a.area),pick=(f,list=agents)=>list.find(b=>b!==a&&f(b))?.id;
  a.ties={friend:(same.find(b=>(b.role==="res"||b.shop)&&b.k!==a.k)||agents[(i+7)%agents.length]).id,
    rival:a.shop?pick(b=>b.shop&&b.k===a.k):undefined,landlord:a.shop?pick(b=>b.role==="land",same)||pick(b=>b.role==="land"):undefined};
});
const present=a=>a&&a.state!=="away";
const trading=a=>!!a.shop&&["new","ok","hot","low","broke"].includes(a.state);
function remember(a,text){a.history.push(text);if(a.history.length>12)a.history.shift();worldDirty=true}
// Shops on the map borrow a regular of the same district as their owner.
// When all are taken, the owner is named after the shop.
const locals=new Map();
function ownerFor(siteId,name,k){
  const key=siteId+":"+name;
  let a=agents.find(b=>b.site===siteId&&b.shop===name)||locals.get(key);
  if(a)return a;
  const r=Math.floor(siteId/1000);
  a=agents.find(b=>b.area===r&&b.k===k&&b.site==null&&b.role==="own"&&["ok","low","new"].includes(b.state));
  if(a){a.site=siteId;a.shop=name;return a}
  a={id:"s"+key,nick:"「"+name+"」老板",first:name,role:"own",area:r,k,temper:"务实",style:"话不多",state:"ok",shop:name,site:siteId,history:[],tone:avatarTones[siteId%8],ties:{}};
  locals.set(key,a);
  if(locals.size>40)locals.delete(locals.keys().next().value);
  return a;
}
// ---- Casting ------------------------------------------------------------
const seats={o:a=>trading(a),g:a=>a.state==="hot",t:a=>["low","broke"].includes(a.state)&&!!a.shop,x:a=>a.state==="shut",n:a=>a.state==="new"&&a.role==="own",
  j:a=>a.role==="join"&&a.state!=="shut",p:a=>a.state==="plan",f:a=>a.role==="land",z:a=>a.role==="agent",i:a=>a.role==="inv",r:a=>a.role==="rec",d:a=>a.role==="rid",
  w:a=>a.role==="wrk",s:a=>a.role==="stu",c:a=>a.role==="res",b:a=>a.role==="blog",q:a=>a.role==="reg"};
const channelAgent={id:"sys",nick:"频道提示",role:"sys",tone:"#6d7468",history:[],ties:{},state:"-"};
const lately=[];                                  // Speakers of the last lines, so voices rotate.
// Names repeat across the district. Nobody speaks for a shop of the same name
// that the map shows in another state.
const onMap=name=>!!focused&&(venture?.name===name||!venture&&focused.h[4]?.name===name||standList.some(o=>o.face?.name===name));
function castTalk(lines,given={},dice=Math.random){
  const named=lines.some(l=>l.line.includes("{shop}"));
  const roles={...given},used=new Set(Object.values(roles).map(a=>a.id));
  const lead=Object.values(roles)[0];
  for(const {who,role} of lines){
    if(roles[who])continue;
    if(role==="y"){roles[who]=channelAgent;continue}
    let pool=agents.filter(a=>present(a)&&!used.has(a.id)&&seats[role](a)&&!(named&&a.site==null&&a.shop&&onMap(a.shop)));
    if(!pool.length)return null;
    // The first owner in a chat may ask a tie for company.
    const tied=pool.filter(a=>lead&&Object.values(lead.ties).includes(a.id));
    const rested=pool.filter(a=>!lately.includes(a.id));
    pool=tied.length&&dice()<.6?tied:rested.length?rested:pool;
    roles[who]=pool[Math.floor(dice()*pool.length)];used.add(roles[who].id);
  }
  return roles;
}
// ---- Slow lives of regulars whose shop is not on the visible map ---------
const nextLife={new:[["ok",.7],["low",.3]],ok:[["hot",.35],["low",.65]],hot:[["ok",1]],low:[["ok",.4],["broke",.6]],broke:[["shut",.6],["low",.4]],shut:[["plan",.8],["away",.2]],plan:[["new",1]],away:[["plan",1]]};
function setState(a,state,why=""){
  const from=a.state;a.state=state;a.told=null;
  if(state==="shut"){remember(a,"「"+a.shop+"」闭店");a.site=null}
  if(state==="hot"&&from!=="hot")remember(a,"「"+a.shop+"」坐满了");
  if(state==="broke")remember(a,"「"+a.shop+"」现金见底");
  if(state==="away")remember(a,"退了群");
  if(why)remember(a,why);
  worldDirty=true;
}
function stepLife(dice=Math.random){
  const pool=agents.filter(a=>nextLife[a.state]&&a.site==null&&!lately.slice(-2).includes(a.id));
  const a=pool[Math.floor(dice()*pool.length)];
  if(!a)return null;
  let left=dice(),state=nextLife[a.state].find(([,w])=>(left-=w)<0)?.[0]||nextLife[a.state][0][0];
  const from=a.state,old=a.nick;
  // Keep enough people in each part for the talk to stay varied.
  const count=s=>agents.filter(b=>b.state===s).length;
  if(state==="shut"&&count("shut")>=6||state==="away"&&count("away")>=2)return null;
  if(from==="shut"&&count("shut")<3||from==="plan"&&count("plan")<3||from==="hot"&&count("hot")<3)return null;
  if(state==="new"){
    a.k=a.k>=0?(dice()<.5?a.k:Math.floor(dice()*names.length)):Math.floor(dice()*names.length);
    if(a.role==="plan")a.role="own";
    const past=a.shop,free=names[a.k].filter(n=>n!==past&&!onMap(n)&&!agents.some(b=>b.shop===n)),list=free.length?free:names[a.k].filter(n=>n!==past&&!onMap(n));
    a.shop=list[Math.floor(dice()*list.length)];remember(a,(past?"重新开张，新店叫「":"第一家店「")+a.shop+"」");
    if(dice()<.6)a.nick=(a.shop+"·"+a.first).slice(0,14);
  }
  setState(a,state);agentShift++;
  return {a,from,to:state,renamed:a.nick!==old?old:""};
}
function agentCard(id){
  const a=agentById.get(id)||[...locals.values()].find(x=>x.id===id);
  if(!a)return;
  const tie=(label,x)=>agentById.has(x)?row(label,"<b>"+safe(agentById.get(x).nick)+"</b>","bill"):"";
  modal("模拟角色",'<div class="agentHead"><i style="background:'+a.tone+'">'+safe(Array.from(a.first)[0])+"</i><div><h2>"+safe(a.nick)+"</h2><small>"+roleName[a.role]+" · "+area(a.area)+" · "+a.temper+"</small></div></div>"+
    (a.shop?row("关联店铺","<b>「"+safe(a.shop)+"」"+(kinds[a.k]||"")+"</b>","bill"):"")+(moodWord[a.state]?row("经营状态","<b>"+moodWord[a.state]+"</b>","bill"):"")+
    row("资金状况","<b>"+cashWord[a.state]+"</b>","bill")+row("说话习惯","<b>"+a.style+"</b>","bill")+tie("常来往",a.ties.friend)+tie("同行",a.ties.rival)+tie("房东",a.ties.landlord)+
    "<h3>经历过的事</h3>"+(a.history.length?"<ul>"+a.history.slice().reverse().map(h=>"<li>"+safe(h)+"</li>").join("")+"</ul>":"<p>刚进群不久，还没有故事。</p>")+
    '<p class="muted">虚构角色，由本机规则生成，不对应任何真人或商户。</p>');
}
