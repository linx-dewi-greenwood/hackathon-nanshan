// Original remarks. Each one carries its own condition over real ledger
// facts, and jokes about decisions, never about the person making them.
const pct=n=>Math.round(100*n)+"%";
function siteFacts(e){
  const s=e.s,o=siteProfile(s);
  return {stage:"site",k:e.k,kind:kinds[e.k]||"这门生意",rent:s.rent,footfall:e.footfall,effective:e.effective,ratio:e.effective/e.footfall,
    target:e.target,demand:e.demand,cover:e.coverage,share:e.share,rivals:e.rivals.filter(r=>r.direct).length,twins:market(s).filter(r=>r.type===e.k&&r.d<=300).length,
    changes:o.changes,vacant:o.vacant,zone:o.zone,also:o.also,road:o.road,access:o.access,spend:o.spend,safety:e.safety,initial:e.initial,crew:e.crew,taken:!!s.h[4],last:historyOf(s,4).at(-1)?.name,near:nearFacilities(s,300).length};
}
function shopFacts(p,site){
  const f=finances(p,site),r=recent(p),o=siteProfile(site),log=p.log||[],ev=p.events||[],end=ending(p,site);
  const did=(type,by)=>(p.decisions||[]).filter(d=>d.type===type&&(!by||d.by===by));
  const crews=did("crew"),sum=i=>log.reduce((a,x)=>a+x[i],0);
  const rivals=rivalsAt(p,site,p.day),names=new Set(ev.map(e=>e.event));
  return {p,k:p.k,kind:p.kind,name:p.name,day:p.day,crew:p.crew,price:p.price,cost:p.materials,margin:p.price-p.materials,unit:unitMargin(p),
    rent:site.rent,rentPaid:p.day/26*site.rent,net:p.net,cash:p.cash,budget:p.budget,topups:p.topups,orders:p.orders,gross:f.gross,final:f.final,
    invested:f.invested,equipment:f.equipment,loss:f.loss,franchise:f.franchise,entry:f.entry,fees:f.franchise+f.entry,outreach:f.outreach,
    deal:p.deal||0,strategy:p.strategy||0,served:r.served,demand:r.demand,capacity:r.capacity,util:r.util,unmet:r.unmet,split:r.diversion,avg:r.net,
    zone:o.zone,footfall:o.total,changes:o.changes,rivals:rivals.length,direct:rivals.filter(x=>x.direct).length,near:Math.min(...rivals.map(x=>x.d),9999),
    events:ev.length,big:ev.reduce((a,e)=>e.charge>(a?.charge||0)?e:a,null),had:n=>names.has(n),group:g=>ev.filter(e=>e.group===g).length,
    hires:crews.filter((d,i)=>d.value>(i?crews[i-1].value:p.origin?.crew||0)).length,fires:crews.filter((d,i)=>d.value<(i?crews[i-1].value:p.origin?.crew||0)).length,
    turns:did("strategy").length,policy:(p.decisions||[]).filter(d=>d.type==="policy"&&d.value!=null).at(-1)?.value,
    lostOrders:sum(3)-sum(4),bestDay:log.reduce((a,x)=>x[1]>(a?.[1]??-1e9)?x:a,null),worstDay:log.reduce((a,x)=>x[1]<(a?.[1]??1e9)?x:a,null),
    regulars:p.regulars,regularsLost:p.regulars===0&&p.day>30,closed:!!p.closed,retired:!!p.retired,reason:p.closeReason||"",ending:end.key,wages:sum(11)*pay/26,
    weekdays:log.length,red:log.filter(x=>x[1]<0).length,past:(p.past||[]).length};
}
const remarks=[];
const say=(stage,rows)=>rows.forEach(([test,text])=>remarks.push({id:remarks.length,stage,test,text}));
say("site",[
 [f=>f.footfall>11000&&f.ratio<.28,f=>"这里每天约有 "+fmt(f.footfall)+" 人次经过，想买"+f.kind+"的只占 "+pct(f.ratio)+"。剩下的人是来锻炼的。"],
 [f=>f.footfall>12500&&f.cover<1,()=>"人确实多。可惜房东也数过了。"],
 [f=>f.footfall<4500,f=>"门前很安静，适合"+f.kind+"，更适合思考为什么要开"+f.kind+"。"],
 [f=>f.changes>=4,f=>"五年换了 "+f.changes+" 次招牌。这间铺最稳定的业务是印招牌。"],
 [f=>f.changes===3,()=>"五年三次易主，卷帘门的手感应该相当顺滑。"],
 [f=>f.changes===0&&f.taken,()=>"五年没换过老板。要么生意好，要么脾气好。"],
 [f=>f.vacant>=3,f=>"五年里空了 "+f.vacant+" 年，它可能只是在等一个不看记录的人。"],
 [f=>f.rent>19000&&f.cover<1.1,f=>"月租 ¥"+fmt(f.rent)+"，你还没开门，已经有人提前盈利了。"],
 [f=>f.rent>19000&&f.cover>=1.4,f=>"月租 ¥"+fmt(f.rent)+"，贵，但账算得过来。先别高兴，房东也会算账。"],
 [f=>f.rent<8000&&f.footfall<6500,()=>"租金很便宜。便宜通常是有原因的，原因就在门口，没人。"],
 [f=>f.rent<9000&&f.cover>1.4,()=>"租金低，需求够。这种铺子不太上镜，但比较活得下去。"],
 [f=>f.twins>=4,f=>"300 米内已有 "+f.twins+" 家同行。你管这叫氛围，他们管这叫围观。"],
 [f=>f.twins===0&&f.demand<f.target,f=>"附近没有同行。有时候是蓝海，有时候是大家都算过了。"],
 [f=>f.twins===0&&f.cover>1.5,()=>"附近没有同行，需求也够。请控制住告诉朋友的冲动。"],
 [f=>f.share<.55,f=>"扣掉对手，你能摸到的需求剩 "+pct(f.share)+"。蛋糕很大，叉子很多。"],
 [f=>f.zone===0&&f.k===2,()=>"在写字楼脚下卖火锅，中午没人敢带着味道回去开会。"],
 [f=>f.zone===0&&f.k===1,()=>"办公区卖咖啡，需求真实存在，同行也真实存在。"],
 [f=>f.zone===0,()=>"这里的繁荣按工作日计算，周末会突然想起来自己是办公区。"],
 [f=>f.zone===1&&f.k===1,()=>"居民区的咖啡需求，往往败给家里那台积灰的咖啡机。"],
 [f=>f.zone===1&&f.k===9,()=>"居民区卖卤味，晚饭前那一小时会决定你的一天。"],
 [f=>f.zone===1,()=>"街坊生意来得慢，走得也慢。急着暴富的话，这里会教你耐心。"],
 [f=>f.zone===2&&f.spend<.85,()=>"学生很多，预算很少，对第二杯半价的理解比你深。"],
 [f=>f.zone===2,()=>"学校旁边一年有两个假期，房租没有。"],
 [f=>f.zone===3&&f.cover<1,()=>"商业中心什么都有，包括比你更懂商业中心的人。"],
 [f=>f.zone===4,()=>"游客周末来，平日不来，好评来自外地，差评也来自外地。"],
 [f=>f.zone===5,()=>"交通枢纽的客人都在赶时间，你的装修他们打算下辈子欣赏。"],
 [f=>f.zone===6,()=>"底图对这里了解不多。没有数据不等于没有人，也不等于有。"],
 [f=>f.road>60,()=>"离主路有点远。熟客找得到，新客得先迷路。"],
 [f=>f.initial>=0&&f.initial<20000,f=>"开业后只剩 ¥"+fmt(f.initial)+"。这笔钱的专业名称叫侥幸。"],
 [f=>f.initial<0,()=>"钱还不够交押金，现实提前帮你做了一次风控。"],
 [f=>f.cover>1.8,f=>"预计需求远超保本线，纸面上很美。纸面不下雨。"],
 [f=>f.cover>1.05&&f.cover<=1.3,()=>"预计刚好过保本线。一场雨的距离。"],
 [f=>f.cover<.6,f=>"保本要 "+f.target+" 单，估算只有 "+fmt(f.demand)+" 单。差额建议用梦想填。"],
 [f=>f.crew>=2,f=>"要接住这里的客人得请 "+f.crew+" 个人。先学排班，再学拉花。"],
 [f=>f.near===0,()=>"300 米内没有可识别的设施，你会成为这里的第一个地标。"],
 [f=>f.last&&!f.taken,f=>"上一家叫「"+f.last+"」。它的离场原因没人知道，墙上的钉子孔还在。"],
 [()=>true,()=>"账面上没什么特别的毛病。大多数铺子签约那天都这样。"]
]);
say("open",[
 [f=>f.deal===2,()=>"加盟费很低，承诺很满。两者的差额会在第二天寄到。"],
 [f=>f.deal===1&&f.entry>.15*f.budget,f=>"加盟费先花掉预算的 "+pct(f.entry/f.budget)+"，品牌的第一单生意就是你。"],
 [f=>f.deal===1,()=>"现在你有了总部。以后做决定的人多了，付钱的人没变。"],
 [f=>f.cash<30000,f=>"开门时手里还有 ¥"+fmt(f.cash)+"。花篮很大，现金流很小。"],
 [f=>f.crew>=2&&f.day<8,f=>"第一天就有 "+f.crew+" 名雇员，客人还没来，热闹先有了。"],
 [f=>f.crew===0&&f.capacity<45,()=>"自己守店，老板、员工和质检都已到岗，三个人挤在一件围裙里。"],
 [f=>f.unit<8,f=>"每单到手 ¥"+f.unit.toFixed(1)+"，请以量取胜，并祈祷有量。"],
 [f=>f.price>1.3*tradeTypes[f.k][3],()=>"定价很有自信。接下来看看街坊有没有。"],
 [f=>f.price<.8*tradeTypes[f.k][3],()=>"定价很亲民，亲到房东都有点担心。"],
 [f=>f.past>=2,f=>"这是你在原址的第 "+(f.past+1)+" 块招牌，做招牌的师傅已经给你打折了。"],
 [f=>f.past===1,()=>"原址再来一次。墙没变，希望账变了。"],
 [f=>f.changes>=4,()=>"卷帘门升起来了。它对这个动作并不陌生。"],
 [f=>f.k===11,()=>"开书店的人都说不图赚钱，账本会帮忙实现这个愿望。"],
 [f=>f.k===10,()=>"鲜花的保质期比大多数商业计划短，但更诚实。"],
 [()=>true,()=>"招牌挂正了。从现在起，每天早上房租都比你先醒。"]
]);
say("run",[
 [f=>f.crew>=2&&f.util<.45,f=>"每天卖出约 "+fmt(f.served)+" 单，成功为 "+(f.crew+1)+" 个人创造了发呆的机会。"],
 [f=>f.crew>=1&&f.util<.35,f=>"接单率 "+pct(f.util)+"，店员和你都很闲，只有工资在认真上班。"],
 [f=>f.unmet>.35&&f.crew<3,f=>"有 "+pct(f.unmet)+" 的客人没接住。他们没有消失，只是去了对面。"],
 [f=>f.unmet>.2&&f.crew===0,()=>"排队的人越来越多，做事的还是你一个。这叫生意好，也叫扛不住。"],
 [f=>f.crew===3&&f.unmet>.1,()=>"人手已经排满还是接不过来。这种烦恼，隔壁愿意出钱买。"],
 [f=>f.rentPaid>.5*f.gross&&f.gross>0&&f.day>25,f=>"毛利的 "+pct(f.rentPaid/f.gross)+" 交了房租。你的商业模式已经跑通了，只不过受益人是房东。"],
 [f=>f.rentPaid>f.gross&&f.day>25,()=>"毛利还不够付房租。严格来说，你是房东的一项爱好。"],
 [f=>f.strategy===2&&f.avg<0,f=>"打九折以后每天还净流出 ¥"+fmt(-f.avg)+"。好消息是，亏得很热闹。"],
 [f=>f.strategy===2&&f.avg>0,()=>"打折还能赚钱，说明原价里确实有一点自信。"],
 [f=>f.strategy===3&&f.util>.9,()=>"店里已经满了还在投放，相当于花钱请人来排队生气。"],
 [f=>f.strategy===3&&f.avg<0,()=>"推广每天花 ¥180，平台表示这是一次成功的合作。"],
 [f=>f.strategy===3&&f.avg>0,()=>"投放带来了客人，也带来了离不开投放的你。"],
 [f=>f.strategy===1&&f.regulars>=12,()=>"熟客开始自己拿杯子了。这比任何会员系统都贵。"],
 [f=>f.strategy===4&&f.loss<3000,()=>"检修费花得很没存在感，这正是它工作的样子。"],
 [f=>f.regularsLost,()=>"熟客数归零。大家都还住在附近，只是换了条路走。"],
 [f=>f.regulars>=15,()=>"熟客攒满了。他们什么都知道，包括你上次涨价的日期。"],
 [f=>f.avg>800,f=>"日均净流入 ¥"+fmt(f.avg)+"。先别装修第二家，把这家的空调修好。"],
 [f=>f.avg>0&&f.avg<150&&f.day>25,f=>"日均净赚 ¥"+fmt(f.avg)+"，折算下来，你给自己开的工资低于你给别人开的。"],
 [f=>f.avg<-400,f=>"每天净流出 ¥"+fmt(-f.avg)+"。店没关，钱已经先走了。"],
 [f=>f.avg<0&&f.avg>=-120&&f.day>25,()=>"每天只亏一点点。温水的温度刚刚好。"],
 [f=>f.topups>0&&f.avg<0,()=>"借来的一万元正在以熟悉的速度离开你。"],
 [f=>f.topups>0&&f.avg>0,()=>"补的那一万元用在了刀刃上，刀目前还握在你手里。"],
 [f=>f.cash<5000&&f.cash>=0,f=>"账上还剩 ¥"+fmt(f.cash)+"，够付一次意外，不够付两次。"],
 [f=>f.cash>1.5*f.budget,()=>"现金已经超过当初带来的预算，建议不要告诉亲戚。"],
 [f=>f.turns>=6,f=>"策略换了 "+f.turns+" 次。客人还没记住你卖什么，先记住了你善变。"],
 [f=>f.hires>=3&&f.fires>=3,()=>"招了又裁，裁了又招，围裙比人稳定。"],
 [f=>f.day>=100&&f.day<130,f=>"满百日了。很多店的百日宴和散伙饭是同一顿。"],
 [f=>f.day>=312&&f.day<340,()=>"开满一年。台历用完了，你还在。"],
 [f=>f.day>=624&&f.day<650,()=>"两周年。装修已经从风格变成了包浆。"],
 [f=>f.red>.7*f.weekdays&&f.day>30,f=>f.weekdays+" 天里有 "+f.red+" 天是赤字。红色确实是这家店的主色调。"],
 [f=>f.red<.2*f.weekdays&&f.day>30,()=>"大多数日子都在赚钱。平淡得让人有点不好意思写点评。"],
 [f=>f.loss>.4*f.gross&&f.day>20,f=>"意外支出占了毛利的 "+pct(f.loss/f.gross)+"。这家店的稳定客户是意外。"],
 [f=>f.zone===2&&f.day>60,()=>"学校附近的寒暑假，像有人把街道调成了静音。"],
 [()=>true,f=>"第 "+f.day+" 天，店开着，灯亮着，账在走。"]
]);
say("rival",[
 [f=>f.split>=.5,f=>"超过一半的需求被分走了。严格地说，现在你是他们的竞品。"],
 [f=>f.split>=.35&&f.strategy!==2,f=>pct(f.split)+" 的需求去了别家。客人没有背叛你，他们只是多走了几步。"],
 [f=>f.near<60&&f.direct>0,f=>"最近的对手离你 "+f.near+" 米，近到可以借酱油，也近到可以抄菜单。"],
 [f=>f.direct>=3,f=>f.direct+" 家同行把你围在中间，地图上看像团建。"],
 [f=>f.strategy===2&&f.split>.3,()=>"你打折，他们也便宜。最后的赢家是路过的人。"],
 [f=>f.rivals>f.direct&&f.direct===0,()=>"没有同行抢生意，抢生意的是不同行。"],
 [f=>f.split<.12&&f.rivals>0,()=>"对手开着门，影响不大。先别嘲笑，他们也看得见你。"],
 [f=>f.rivals===0,()=>"周围没有对手，亏了只能怪自己，非常清爽。"],
 [()=>true,f=>f.rivals+" 家竞品分走了 "+pct(f.split)+" 的需求。大家都没吃饱，所以大家都还在。"]
]);
const eventLines={
"门前围挡":"围挡上印着“施工带来不便，敬请谅解”。房租没有印这句话。","公交站迁走":"公交站搬走了，它没有带走你的租约。","天桥封闭":"天桥封了，对面的人第一次觉得你很远。","商场改入口":"商场改了入口，人流像水一样，绕着你流。","停车场停用":"停车场停用，开车来的客人在附近绕了三圈，绕回了家。","临街招牌被遮":"招牌被挡住了，你成了一家需要口口相传的店。","门前道路积水":"门前积水，客人站在对岸，与你深情对望。","人行道开挖":"人行道挖开了，你家门口暂时属于考古现场。",
"写字楼搬迁":"一整栋楼的老客户，搬走时只说了句改天来。","周边学校放假":"学生放假了，热闹也跟着放了。","园区居家办公":"园区改成居家办公，你的午高峰现在分布在三百个厨房。","主力商户撤场":"隔壁的大店撤了，人们终于发现原来自己是冲它来的。","附近工地完工":"工地完工，城市多了一栋楼，你少了一百个吃得很多的客人。","社区入口改道":"小区换了个门，邻居忽然都不顺路了。","展会临时取消":"展会取消，备的货没有取消。","游客团改线":"旅行团改线了，导游的一个决定，抵你三场促销。",
"物业补收公摊":"公摊补收到账，你为一段自己没走过的走廊付了钱。","租金优惠到期补差":"优惠到期，原来当初省下的只是时间差。","招牌位加收费用":"招牌也要交钱，连你的名字都在付租。","装修复原索赔":"房东要求恢复原状，包括你进来之前的那份天真。",
"电路过载跳闸":"跳闸那一刻全店安静，只有冰柜在计算损失。","空调压缩机故障":"空调坏了，客人和热情都没能久留。","收银主机损坏":"收银机坏了，今天的营业额靠记忆力维护。","监控进水":"监控进了水，它看到的最后一幕是账单。","卷帘门卡死":"卷帘门卡住了，这家店终于有了它自己的想法。","消防喷淋漏水":"喷淋误启动，店里唯一没有湿的是保修条款。","门店水管爆裂":"水管爆了，这是本月最猛烈的一次客流。","后仓货架倒塌":"货架倒了，库存第一次做到了全面铺货。",
"供应商断货":"供应商断货了，菜单忽然变成了愿望清单。","上游临时提价":"进货涨价立即生效，你的涨价需要勇气。","采购起订量翻倍":"起订量翻倍，供应商对你的销量比你更有信心。","到货批次不合格":"这批货不合格，合同里写得很清楚，运费归你。","物流延误":"货在路上，客人在门口，你在解释。",
"备货过量报损":"备多了的货扔掉了，乐观主义的残值为零。","仓库返潮":"仓库返潮，存货比你先有了弹性。","滞销品被迫清仓":"清仓那天终于有人排队，可惜是最后一天。","新品试销失败":"新品卖不动。研发团队就你一个，会议很快开完。",
"主力店员离职":"主力店员走了，你才发现店的一半记忆在他脑子里。","临时工爽约":"临时工没来，手机没接，工作服叠得很整齐。","排班撞上高峰":"最忙的一小时排了最少的人，排班表很有幽默感。","新人连续出错":"新人把三杯做成了五杯，对客人来说是培训福利。","培训后集体跳槽":"培训做得很好，对面店的服务水平明显提高了。",
"排队过长引发差评":"差评说队太长。能因为生意好被骂，也算少见的体面。","退款争议扩散":"退了十几块，讨论了两百楼。","图片与实物不符":"图片和实物不符，客人用一张新图片完成了更正。","熟客流失":"熟客不来了，没有告别，只是杯子一直放在架子上。","社交平台负面帖":"你的店终于上了热门，方式和计划略有出入。",
"搜索排名下滑":"搜索排名掉到第二页，那里风景很好，没有人。","同城广告竞价上涨":"广告涨价了，因为你的同行也睡不着。","平台补贴取消":"补贴取消后，你第一次见到真实的订单量。","团购抽成上涨":"抽成又涨了一点，平台说这是为了更好地赋能你。","优惠券叠加失控":"优惠券叠加后客人倒赚两块，数学赢了。","线上门店误下架":"线上店被误下架，客服说很抱歉，机器人说的。",
"探店投放未转化":"探店视频有三万播放，到店两位，其中一位是他同事。","传单地址印错":"传单地址印错了，三条街外的店今天生意不错。","联名活动取消":"联名取消，周边已经印好，够你用到退休。","赠品预算超支":"赠品发完了，客人也刚好记起自己还有别的事。","充值赠送过量":"充值送太多，你提前收下了未来三个月的亏损。","推广代理失联":"推广代理联系不上了，这是他最有效的一次隐身投放。",
"错发订单集中退款":"订单发错了几份，陌生人因此尝到了你的手艺。","大客户临时撤单":"大客户撤单，做好的那批成了全店的员工餐。","订单系统重复接单":"系统把一单接成两单，成本很认真地都执行了。","配送丢件":"餐丢了，骑手、客人和你，三方都没吃上。",
"收银交接短款":"交班少了钱，每个人都很惊讶，惊讶得很一致。","采购重复付款":"同一张单付了两次，供应商夸你爽快。","账期坏账":"那笔账收不回来了，对方的朋友圈倒是更新得很勤。","标价录入错误":"价签少打了一个零，当天的客流创了纪录。","合作方突然撤资":"合作方撤资了，留下一个群和一个群公告。",
"消防通道整改":"整改通知贴在门上，比菜单显眼。","门头拆改":"门头要拆了重做，你的品牌升级是被动完成的。","噪声扰民限时营业":"限时营业，邻居终于睡好了，你开始睡不好。","用电增容施工":"增容施工，花钱买来的是未来用电的权利。",
"暴雨客流骤减":"暴雨把客人留在了家里，也把你留在了店里。","台风提前打烊":"台风天提前打烊，这是本月唯一合法的偷懒。","高温午市冷清":"高温预警，街上只剩你和隔壁的空调外机。","大风刮坏雨棚":"雨棚被风吹坏了，它走得比客人还急。",
"对街半价周":"对街半价，你看着他们排队，学习什么叫客流。","连锁品牌发券":"连锁品牌发券，他们的亏损叫战略，你的叫亏损。","同行复制爆款":"同行抄了你的爆款，至少有人认真研究过你的菜单。","竞品会员日":"对面会员日，你的熟客也是会员。",
"冷柜故障整批报废":"冷柜坏了一夜，全店最贵的一锅汤诞生了。","核心厨师离职":"厨师走了，招牌菜从此成了传说。","食材冷链中断":"冷链断了，食材比计划提前熟成。","油烟投诉停厨":"油烟被投诉，楼上邻居对你的菜单了如指掌。",
"总部强制门头换代":"总部要求换门头，旧的那块你还在分期。","指定设备返厂":"指定设备返厂了，指定的等待时间是未定。","总部撤回驻店督导":"总部承诺全程陪跑，目前督导已经跑出视线了。","品牌广告费追缴":"广告费补缴通知到了，广告没有。","总部提高进货门槛":"进货门槛提高，总部对你的信任以箱为单位。","培训改为收费":"培训开始收费，第一课是认识合同。","总部要求更换指定设备":"第二天就要换设备，¥18,000。加盟手册里它藏在“其他”。"
};
for(const [event,text] of Object.entries(eventLines))say("event",[[f=>f.latest===event,()=>text]]);
say("end",[
 [f=>f.ending==="光速闭店",f=>"营业 "+f.day+" 天。开业花篮还没谢，它们见证了全过程。"],
 [f=>f.ending==="开业即巅峰",()=>"巅峰出现在开业那周，之后的每一天都在怀念它。"],
 [f=>f.ending==="加盟踩坑"&&f.deal===2,()=>"总部承诺全程陪跑，目前已经跑得联系不上了。"],
 [f=>f.ending==="加盟踩坑",f=>"加盟相关支出 ¥"+fmt(f.fees)+"。你买到了一套完整的经验，以及别人的品牌。"],
 [f=>f.ending==="被竞品挤出市场",f=>"最后阶段有 "+pct(f.split)+" 的需求在别人店里。市场验证成功了，验证的是他们。"],
 [f=>f.ending==="给房东打工",f=>"约 ¥"+fmt(f.rentPaid)+" 房租按时付清。房东对这次合作非常满意。"],
 [f=>f.ending==="现金流断裂"&&f.net>0,()=>"账面上是赚的，现金上是没的。利润是观点，现金是事实。"],
 [f=>f.ending==="现金流断裂"&&f.day>78,f=>"经过 "+f.day+" 天的不懈努力，你终于把 "+f.budget/10000+" 万元变成了工作经验。"],
 [f=>f.ending==="现金流断裂",()=>"现金先走一步，招牌随后跟上。"],
 [f=>f.retired&&f.cash>.4*f.budget,f=>"带着 ¥"+fmt(f.cash)+" 离场。认输认得早，是这份报告里最赚钱的决定。"],
 [f=>f.retired&&f.cash>0,()=>"主动关门的人不多。这个动作叫止损，通常被误写成失败。"],
 [f=>f.policy===3&&f.closed,()=>"你说再坚持一下，账本说好，于是坚持到了零。"],
 [f=>f.policy===2&&f.closed,()=>"扩张的速度很快，快到现金没有跟上。"],
 [f=>f.policy===0&&f.closed,()=>"每一步都很谨慎，谨慎地走到了门口。"],
 [f=>f.topups>0&&f.closed&&!f.retired,()=>"补进去的一万元没有救回这家店，只是让它多亮了一阵子灯。"],
 [f=>f.crew>=2&&f.util<.5,f=>"关门那天还有 "+f.crew+" 名雇员在岗，客人没有到齐，人倒是到齐了。"],
 [f=>f.unmet>.25,f=>"累计有 "+fmt(f.lostOrders)+" 单没接住。店是忙死的，这个死因比较少见。"],
 [f=>f.big&&f.big.charge>5000,f=>"最贵的一天是第 "+f.big.day+" 天，「"+f.big.event+"」收走 ¥"+fmt(f.big.charge)+"，没有开发票。"],
 [f=>f.day>=312,f=>"撑了 "+f.day+" 天才关门。这不算光速，算马拉松里没喝到水。"],
 [f=>f.final>0,()=>"关门结算居然有盈余。请把这件事告诉所有劝过你的人，然后别再开一家。"],
 [f=>f.changes>=3,()=>"这间铺的换店记录又添一笔，它对此没有表态。"],
 [()=>true,f=>"「"+f.name+"」关门了。钉子孔留在墙上，等下一块招牌来遮。"]
]);
say("win",[
 [f=>f.ending==="社区老店",()=>"你居然活成了老店。街坊给人指路时，开始用你当参照物。"],
 [f=>f.ending==="社区老店"&&f.rent>12000,()=>"熟客记得你，房东也记得你，两者的感情略有不同。"],
 [f=>f.ending==="区域热门店",f=>"还有 "+pct(f.unmet)+" 的客人没接住。排队的人问你开不开分店，请假装没听见。"],
 [f=>f.ending==="区域热门店"&&f.crew===3,()=>"店里连转身都要排队，这是本店最成功的一处设计。"],
 [f=>f.ending==="稳定盈利"&&f.final>0,f=>"连本带利还多出 ¥"+fmt(f.final)+"。隔壁负责转让店铺的中介对此表示遗憾。"],
 [f=>f.ending==="稳定盈利",()=>"每天都在赚，投资还没回本。你已经领先大多数人，领先得不多。"],
 [f=>f.day>=936,()=>"三年了。当初劝你别开店的人，现在找你打折。"],
 [f=>f.deal>0&&f.final>0,()=>"加盟还能赚钱，总部正在考虑把你写进招商手册。"],
 [f=>f.rivals>=3&&f.final>0,()=>"对手开了一圈，你还在中间。他们可能在你这里吃午饭。"],
 [f=>f.crew===0,()=>"一个人撑起一家店，全勤奖也是自己发给自己的。"]
]);
say("alive",[
 [f=>f.ending==="勉强维持"&&f.avg<0,f=>"还没倒，但每天流出 ¥"+fmt(-f.avg)+"。店是活的，账本在喘。"],
 [f=>f.ending==="勉强维持",()=>"不赚不亏，属于用一家店的成本买了一份作息规律的工作。"],
 [f=>f.ending==="给房东打工",()=>"店还开着，主要的受益人住在别处，每月十五号上线。"],
 [f=>f.ending==="还在营业",f=>"才 "+f.day+" 天，任何总结都为时过早，包括庆功宴。"],
 [f=>f.cash<0,()=>"钱不够了，门还开着。这种状态通常被称为周转。"],
 [f=>f.final<0&&f.avg>0,f=>"现在每天在赚，只是离回本还差 ¥"+fmt(-f.final)+"。前方不是坑，是坡。"],
 [()=>true,()=>"没有大赚，也没有倒闭。大部分真实的生意就长这样。"]
]);
// Specific lines come first, recent ones are held back, the choice is seeded.
function remark(facts,stage,seed=0,heard=[]){
  const ok=remarks.filter(r=>r.stage===stage&&r.test(facts));
  const plain=ok.at(-1),special=ok.length>1?ok.filter(r=>r!==plain||!isFallback(plain)):ok;
  const fresh=special.filter(r=>!heard.includes(r.id)),pool=fresh.length?fresh:special;
  if(!pool.length)return "";
  const r=pool[Math.floor(rand(seed*13+stage.length*101+(facts.day||0))*pool.length)];
  if(!heard.includes(r.id)){heard.push(r.id);if(heard.length>40)heard.shift()}
  return r.text(facts);
}
const isFallback=r=>r.test.toString().replace(/\s/g,"")==="()=>true";
const endStage=p=>p.closed?"end":["社区老店","区域热门店","稳定盈利"].includes(ending(p,byId(p.id)).key)?"win":"alive";
// Live play: a line on event days that have one, otherwise about every ten days.
function tradeQuip(p){
  const e=p.events?.at(-1),site=byId(p.id);
  const fresh=e&&e.day===p.day&&eventLines[e.event];
  if(!fresh&&p.day%10!==3&&!p.closed)return;
  const facts=shopFacts(p,site);facts.latest=e?.event;
  p.quip=remark(facts,p.closed?"end":fresh?"event":p.day%20===3&&facts.rivals?"rival":"run",p.id,p.said||=[]);
}
