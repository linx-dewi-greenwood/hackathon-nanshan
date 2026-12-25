const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  M = $("#map"),
  D = $("dialog"),
  fmt = (n) => Math.round(n).toLocaleString("zh-CN");
const icons = {
  layers:"M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  campus:"M1 9l11-6 11 6-11 5zM5 12v5q7 5 14 0v-5M22 9v8",
  homes:"M2 10l8-7 8 7M5 9v12h10V9M9 21v-6h3v6M16 4h5v17h-3",
  retail:"M4 8h16l1 13H3zM8 10V6a4 4 0 0 1 8 0v4",
  rail:"M5 4q0-2 7-2t7 2v12q0 2-2 2H7q-2 0-2-2zM5 11h14M5 6h14M8 15h.3m7.4 0h.3M9 18l-3 4m9-4 3 4",
  reset:"M4 5v6h6M4 11a8 8 0 1 1 1 5",
  filter:"M3 6h18M6 12h12M9 18h6",
  chart:"M4 20v-7m8 7V4m8 16V9",
  settings:"M3 8h4m4 0h10M3 16h10m4 0h4M11 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  office:"M5 21V3h9v18M14 9h5v12M3 21h18M8 7h3M8 11h3M8 15h3",
  ticket:"M3 7h18v4a2 2 0 0 0 0 3v4H3v-4a2 2 0 0 0 0-3zM14 7v11",
  forward:"M4 5l7 7-7 7zM13 5l7 7-7 7z",
  pin: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  down: "M5 9l7 7 7-7",
  right: "M9 5l7 7-7 7",
  back: "M20 12H4m7-7-7 7 7 7",
  next: "M4 12h16m-7-7 7 7-7 7",
  shop: "M4 11v10h16V11M3 8l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M10 21v-6h4v6",
  stone: "M3 21h18M5 20V10a7 7 0 0 1 14 0v10M9 10h6M10 14h4",
  c0: "M5 7h14l-2 14H7zM4 7h16M12 7l2-5h4M7 13h10M10 17h.1M14 18h.1",
  c1: "M3 8h14v5a7 7 0 0 1-14 0zM17 9h2a3 3 0 0 1 0 6h-2M7 3v2m5-2v2M3 21h15",
  c2: "M3 12h18a9 9 0 0 1-18 0M1 12h22M4 18H2M20 18h2M8 21h8M6 10a6 5 0 0 1 12 0M12 5V2",
  c3: "M7 12l5 10 5-10M7 12a3 3 0 0 1 0-6 5 5 0 0 1 10 0 3 3 0 0 1 0 6zM10 6h4",
  c4: "M3 12h18a9 9 0 0 1-18 0M8 21h8M7 12V6m4 6V5m4 7V5M4 7l17-4",
  c5: "M5 11a4 4 0 0 1 1-7h12a4 4 0 0 1 1 7v9H5zM9 12v4m6-4v4",
  c6: "M3 10h18v4H3zM4 14v6h16v-6M6 10a6 5 0 0 1 12 0M12 5V3",
  c7: "M3 21l4-4m10-10 4-4M7 13l4 4 3-3-4-4zM12 8l4 4 3-3-4-4z",
  c8: "M5 19C3 9 10 4 20 4c1 10-5 17-15 15M3 21l10-10",
  c9: "M4 11h16v7q0 3-3 3H7q-3 0-3-3zM2 14h2m16 0h2M3 11h18M9 8h6M9 5q-1-1 0-3m3 3q-1-1 0-3m3 3q-1-1 0-3",
  c10: "M12 12v10M12 20q-5 0-6-4 5 0 6 4M12 18q5 0 6-4-5 0-6 4M6 3l3 3 3-4 3 4 3-3v4a6 5 0 0 1-12 0z",
  c11: "M12 6q-4-3-9-2v14q5-1 9 2 4-3 9-2V4q-5-1-9 2zM12 6v14",
  save: "M6 3h12v18l-6-4-6 4z",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 3q-1 0-1 2M12 17h.1",
  dice: "M4 5l12-3q2 0 3 2l3 12q0 2-2 3L8 22q-2 0-3-2L2 8q0-2 2-3M7 8h.2M15 6h.2M12 12h.2M9 17h.2M17 15h.2",
  target:
    "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  close: "M5 5l14 14M5 19 19 5",
  play: "M7 4l13 8-13 8z",
  pause: "M8 5h2v14H8zM15 5h2v14h-2z",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2",
};
function ic(k, fill = false) {
  return `<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" fill="${fill ? "currentColor" : "none"}" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
}
const btn = (a, t, c = "", attrs = "") =>
    `<button data-a="${a}" class="${c}" ${attrs}>${t}</button>`,
  ib = (a, k, name, c = "") => btn(a, ic(k), c, `aria-label="${name}" title="${name}"`),
  row = (a, b, c = "") => `<div class="row ${c}">${a}${b}</div>`,
  gap = '<div class="gap"></div>',
  photo = (t, c = "") => t < 4 ? `<div class="photo s${t} ${c}"></div>` :
    `<div class="photo plain ${c}" style="--tone:#${shopInks[t].toString(16).padStart(6, "0")}">${ic("c" + t)}</div>`,
  notice = (t, b) => `<div class="notice"><b>${t}</b>${b}</div>`,
  mainbtn = (a, t) => btn(a, t + ic("next"), "primary");
// Streets, filters, statistics and the cost calculator share the categories of
// the trading mode. A category's position is its ID, so only append new ones.
const streetTypes = tradeTypes.slice(0, customType),
  kinds = streetTypes.map((t) => t[0]),
  signs = streetTypes.map((t) => t[2]),
  units = ["杯", "杯", "人", "份", "碗", "份", "人", "人", "份", "份", "束", "本"],
  // Assumed share of the simulated tenants in percent, not a survey.
  shares = [14, 13, 8, 9, 13, 8, 6, 8, 7, 6, 4, 4],
  sale = streetTypes.map((t) => t[3]),
  cost = streetTypes.map((t) => t[4]),
  setup = streetTypes.map((t) => t[5]),
  over = streetTypes.map((t) => t[6]),
  shopKind = (k) => kinds[k] + (/[店馆]$/.test(kinds[k]) ? "" : "店"),
  budgets = [80000, 150000, 250000, 400000],
  wages = [0, 5500, 11000],
  staff = ["自己守店", "请 1 人", "请 2 人"],
  days = 26;
const names = [
  ["青柠小站", "阿橙茶铺", "桃桃冰茶", "半杯春", "山下茶室", "桂花乌龙", "岛上鲜茶", "木棉茶社"],
  ["半日咖啡", "纸飞机咖啡", "街角美式", "慢半拍", "巷子咖啡", "雾岛咖啡", "八点半", "白鸟咖啡"],
  [
    "川里小锅",
    "南风火锅",
    "有福铜锅",
    "小院涮肉",
    "海岸牛肉锅",
    "大树下火锅",
    "阿旺小锅",
    "巷口火锅",
  ],
  ["夏日冰室", "小满糖水", "晚风甜品", "小熊冰店", "杏仁小铺", "麦田甜点", "一口芋圆", "橘子冰室"],
  ["一碗春山", "老槐树面馆", "三鲜面档", "长街拌面", "慢火面馆", "灶边手擀面", "晚归面馆", "葱花小面"],
  ["麦浪面包", "早安吐司铺", "小炉烘焙", "云朵面包房", "奶油街角", "第三炉面包", "酵母先生", "木勺烘焙"],
  ["榕荫茶楼", "金笼点心", "晨光茶居", "福满早茶", "老街点心坊", "一盅两件茶室", "荔香小茶楼", "竹笼茶点"],
  ["炭火巷", "阿海烧烤", "十点半烤串", "小板凳烧烤", "夜航烤吧", "红炉串店", "海风生蚝档", "老友炭烤"],
  ["青叶食堂", "一盆沙拉", "谷雨轻食", "半饱厨房", "绿灯轻食", "糙米小馆", "晴朗沙拉", "菜园便当"],
  ["陈皮卤味", "老汤铺子", "阿婆卤水", "巷尾卤鹅", "香叶卤味", "三更卤铺", "五香小馆", "一锅老卤"],
  ["花时小铺", "向日葵花店", "三月花房", "巷口鲜花", "满天星花铺", "雨后花店", "洋甘菊花房", "阿芳花档"],
  ["折角书店", "晚灯书屋", "慢读书店", "旧页书房", "海边书店", "灯下书局", "小岛书屋", "纸鸢书店"],
];
const lines = [
  "午后的阳光刚好照在点单窗上，熟客都知道往树荫里排队。",
  "每天早上，第一批咖啡跟着第一班地铁出杯。",
  "店门口摆着几把矮凳，天一凉，等位的人就多了。",
  "放学铃一响，小店门前就停满了自行车。",
  "面锅的热气一冒，玻璃窗上就看不清街对面了。",
  "下午四点出最后一炉，整条街都闻得到黄油香。",
  "天刚亮，头一批街坊已经占好了靠窗的圆桌。",
  "天黑以后，炭火一亮，路边的小桌就坐满了。",
  "中午十二点一刻，取餐架上的纸袋排得整整齐齐。",
  "傍晚下班的人路过，总要切上半斤带回家。",
  "清早到货的花先在门口醒水，过路的人会放慢脚步。",
  "靠墙那排旧书不标价，翻到喜欢的再问老板。",
];
let year = 4,
  region = -1,
  cat = -1,
  play = null,
  store,
  idx,
  form,
  trial,
  previous,
  noticeTimer;
let saved = [];
try {
  saved = JSON.parse(localStorage.getItem("nanshan.3d.v2") || "[]");
} catch {}
const Y = (t) => 2022 + t,
  when = () => Y(year),
  years = [0, 1, 2, 3, 4],
  empty = (t) => t == null;
function rand(s) {
  s = s ^ 61 ^ (s >>> 16);
  s = Math.imul(s, 9);
  s = s ^ (s >>> 4);
  s = Math.imul(s, 0x27d4eb2d);
  return ((s ^ (s >>> 15)) >>> 0) / 4294967296;
}

const districts = [
  [
    "西丽",
    43,
    15,
    468,
    8200,
    "周末和放假时，学生还会来吗？",
    "挑一个周末和一个上课日，在同一时段数一数进店的人。",
  ],
  [
    "华侨城",
    84,
    16,
    532,
    14800,
    "节假日的人气能维持到平日吗？",
    "挑个非节假日，在景点散场后看看还有多少顾客。",
  ],
  [
    "科技园",
    56,
    31,
    715,
    16200,
    "午休高峰过后，还有多少订单？",
    "下午三点再来看看，别只数中午排队的人。",
  ],
  [
    "后海",
    76,
    39,
    638,
    20200,
    "写字楼下的客流会经过门口吗？",
    "沿着地铁出口走一次，看看上班族会从哪扇门进楼。",
  ],
  ["南头", 29, 42, 520, 9600, "逛街的人会停下来买吗？", "分别数一数路过、停步和进店的人。"],
  [
    "南油",
    42,
    55,
    553,
    11800,
    "附近商户收工后，还有晚市吗？",
    "等周边商场关门，再看看隔壁店还能卖多少。",
  ],
  [
    "前海",
    18,
    65,
    412,
    13400,
    "新楼里已经有多少人办公？",
    "工作日傍晚到附近地铁站，看看下班的人从哪栋楼出来。",
  ],
  [
    "蛇口",
    53,
    73,
    626,
    15200,
    "下雨天，游客少了还有多少熟客？",
    "挑个阴雨天，去看看附近居民最常光顾哪家店。",
  ],
];
function pickType(u) {
  let left = u * shares.reduce((a, b) => a + b, 0);
  const k = shares.findIndex((n) => (left -= n) < 0);
  return k < 0 ? shares.length - 1 : k;
}
const plots = districts.map((a, r) =>
  Array.from({ length: a[3] }, (_, n) => {
    let id = r * 1000 + n,
      loc = {
        r,
        n,
        id,
        rent: Math.round((a[4] * (0.68 + rand(id + 39) * 0.68)) / 100) * 100,
        h: [],
      },
      last = null;
    for (let t = -1; t < 5; t++) {
      let seed = (id + 91) * 119 + 11 * (t + 1);
      if (!last || rand(seed) < 0.31) {
        if (rand(seed + 1) < (last ? 0.36 : 0.22)) last = null;
        else {
          let type = pickType(rand(seed + 2)),
            name = names[type][Math.floor(rand(seed + 3) * 8)];
          if (last?.name === name) name = names[type][(names[type].indexOf(name) + 1) % 8];
          last = { type, name, start: t };
        }
      }
      loc.h[t] = last;
    }
    return loc;
  }),
);
const all = plots.flat(),
  byId = (id) => plots[Math.floor(id / 1000)][id % 1000],
  active = () => (region < 0 ? all : plots[region]),
  area = (r) => (r < 0 ? "南山区" : districts[r][0]),
  addr = (s) => area(s.r) + " · " + String(s.n + 1).padStart(3, "0") + " 号铺",
  match = (o) => o && (cat < 0 || cat === o.type);
function stats(list, t) {
  let num = 0,
    open = 0,
    close = 0;
  for (let s of list) {
    let cur = s.h[t],
      old = s.h[t - 1];
    if (match(cur)) {
      num++;
      if (cur !== old) open++;
    }
    if (match(old) && old !== cur) close++;
  }
  return [num, open, close];
}
function historyOf(s, t) {
  let h = [];
  for (let j = 0; j <= t; j++) if (s.h[j] && !h.includes(s.h[j])) h.push(s.h[j]);
  return h;
}
function what(s, t) {
  let o = s.h[t];
  if (match(o)) return { o, t, old: false };
  if (!o)
    for (let j = t - 1; j >= 0; j--)
      if (s.h[j]) return match(s.h[j]) ? { o: s.h[j], t: j, old: true } : null;
  return null;
}

// Keep every point tied to one address over the entire replay.
const demo = byId(2036);
demo.h[0] = { name: "阿橙茶铺", type: 0, start: 0 };
demo.h[1] = null;
demo.h[2] = { name: "小满糖水", type: 3, start: 2 };
demo.h[3] = { name: "巷子咖啡", type: 1, start: 3 };
demo.h[4] = null;
const samples = plots.map((list, r) => {
  let used = new Set(),
    seen = years.map(() => new Set()),
    at = [];
  for (let j of [1, 6, 0, 2, 3, 4, 5, 7, 8, 9]) {
    let pref = [1, 0, 4, 2, 5, 3, 7, 0, 11, 6][j];
    let choices = list.filter(
      (s) =>
        !used.has(s.id) &&
        s !== demo &&
        s.h[0] &&
        s.h.some(Boolean) &&
        years.every((t) => !what(s, t) || !seen[t].has(what(s, t).o.name)) &&
        (j === 1 || j === 6 ? !s.h[4] && s.h[3] : s.h[4]),
    );
    let z =
      r === 2 && j === 1
        ? demo
        : choices.find((s) => s.h[4]?.type === pref) ||
          choices[0] ||
          list.find((s) => !used.has(s.id) && s !== demo && s.h[4]);
    at[j] = z;
    used.add(z.id);
    years.forEach((t) => {
      if (what(z, t)) seen[t].add(what(z, t).o.name);
    });
  }
  return at;
});


const centers = [
  [-1410, 4650],
  [4330, -1580],
  [520, -2050],
  [-530, -3510],
  [-2860, -310],
  [-1870, -4210],
  [-5360, -1810],
  [-3090, -7390],
];
const roofs = ROOFS;
const placed = new Set();
const roofsByRegion = centers.map(([x, y], r) => {
  let near = roofs.map((p, i) => [Math.hypot(p[0] - x, p[1] - y), i]).sort((a, b) => a[0] - b[0]);
  let raw = near.filter((q) => !placed.has(q[1])).slice(0, districts[r][3]);
  raw.forEach((q) => placed.add(q[1]));
  return raw.map((q) => roofs[q[1]]);
});
plots.forEach((list, r) => {
  const locs = roofsByRegion[r];
  list.forEach((s, j) => (s.p = locs[(j * 317) % locs.length]));
  let used = new Set();
  samples[r].forEach((s, j) => {
    let ang = j * 2.4,
      rad = j === 1 ? 30 : 550 + 110 * (j % 4),
      x = centers[r][0] + Math.cos(ang) * rad,
      y = centers[r][1] + Math.sin(ang) * rad;
    let score = (v) => Math.hypot(v[0] - x, v[1] - y);
    let target = locs.filter((l) => !used.has(l)).sort((a, b) => score(a) - score(b))[0];
    let old = list.find((q) => q.p === target);
    if (old) old.p = s.p;
    s.p = target;
    used.add(target);
  });
});
let compared=3;
let block=false,stopAnim=0,fastTimer,night=false,focused=null,destination=null,trail=[];
const fx=$("#fx"), pen=fx.getContext("2d"),tiny=()=>innerWidth<760;
const landmarks=LANDMARKS;
indexPlaces();
const buildings=new Map(roofs.map((p,i)=>[p,landmarks[i]]));
const safe=t=>String(t).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const compact=t=>t.normalize("NFKC").toLowerCase().replace(/深圳市?|南山区|[\s·号铺，,。-]/g,"").replace(/\d+/g,v=>String(+v));
function findSites(input){
  const q=compact(input);
  if(!q)return [];
  let found=[];
  for(const p of businesses.values()){
    if(compact(p.name).includes(q)||compact(area(byId(p.id).r)+p.name).includes(q))
      found.push({s:byId(p.id),p,rank:-1});
  }
  for(const s of all){
    const address=compact(addr(s)), building=compact(buildings.get(s.p)||"");
    const shop=years.slice().reverse().find(t=>s.h[t] && compact(s.h[t].name).includes(q));
    const local=years.slice().reverse().find(t=>s.h[t] && compact(area(s.r)+s.h[t].name).includes(q));
    const digits=q.match(/\d+/)?.[0];
    let rank=address===q?0:q===String(s.n+1)?1:/^\d+$/.test(q)?9:
      (address.includes(q)&&(!digits||digits===String(s.n+1)))?2:
      building.includes(q)?3:(shop!=null||local!=null)?4:9;
    if(rank===9)continue;
    const t=rank===4?(shop??local):4;
    found.push({s,t,rank:rank*10+(s===demo?0:1)});
  }
  return found.sort((a,b)=>a.rank-b.rank);
}
const input=$("#query"), results=$("#results");
let matches=[],limit=8;
function search(reset=true){
  if(reset){matches=findSites(input.value);limit=8;results.scrollTop=0}
  const activeSearch=!!input.value.trim();
  results.hidden=!activeSearch;
  $("#picks").hidden=activeSearch;
  if(!activeSearch)return;
  results.innerHTML=matches.slice(0,limit).map(({s,t,p})=>{
    if(p)return btn("manage:"+s.id,ic("shop")+"<span>"+safe(p.name)+"<small>我的店 · "+addr(s)+" · 模拟经营</small></span>"+ic("right"),"item");
    const nearby=buildings.get(s.p);
    const last=historyOf(s,t).at(-1);
    return btn("visit:"+s.id+":"+t,ic("pin")+"<span>"+addr(s)+"<small>"+Y(t)+" · "+
      (s.h[t]?.name || (last?"原 "+last.name+" · 空铺":"空铺"))+(nearby?"　"+safe(nearby)+"附近":"")+"</small></span>"+ic("right"),"item");
  }).join("")+(matches.length>limit?btn("more","查看更多 · 共 "+matches.length+" 个铺位","more"):"")||
    '<p>没有匹配的铺位。试试「科技园 037」或「小满糖水」。</p>';
}
input.oninput=()=>search();
input.onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==="Escape"){input.value="";search()}
  if(e.key==="ArrowDown"&&!results.hidden){e.preventDefault();results.querySelector("button")?.focus()}
};
$("#search").onsubmit=e=>{
  e.preventDefault();
  search();
  if(matches[0]?.p)beginTrade(matches[0].s);
  else if(matches.length)enter(matches[0].s,matches[0].t);
  else if(!input.value.trim())enter(demo,4);
  else input.focus();
};
$("#picks").innerHTML='<small>从这里逛起</small>'+[demo,samples[7][1],samples[4][1]]
  .map(s=>btn("visit:"+s.id+":4",area(s.r)+" "+String(s.n+1).padStart(3,"0"))).join("");
function header(){
  updateShopLink();
  $(".place").innerHTML=ic("pin")+(M.hidden?"深圳南山":addr(focused))+ic("down");
  $("#saved").innerHTML=ic("save",saved.length>0)+"<span>收藏"+(saved.length?" "+saved.length:"")+"</span>";
  $("#saved").setAttribute("aria-label","我的收藏");
  $("#help").innerHTML=ic("help");
}
function home(){
  landed=null;
  const aloft=!!scouting;endScouting();
  leaveTrade();
  D.close();stop();cancelFlight(true);
  if(aloft)Object.assign(view,homeCam());
  M.hidden=true;$("#landing").hidden=false;document.body.classList.add("atHome");
  $("#resume").hidden=!focused;input.value="";search();header();
}
function reveal(){
  input.blur();D.close();$("#landing").hidden=true;M.hidden=false;
  document.body.classList.remove("atHome");prepare();
}
function enter(s,t=year,walk=false){
  endScouting();leaveTrade();
  cancelFlight();stop();touring=false;
  if(!walk){cat=-1;trail=[];$("#time").hidden=true}
  if(cat>=0&&!what(s,t))cat=-1;
  focused=s;region=s.r;year=t;compared=t>0?t-1:1;
  reveal();
  const target=walk?{...view,x:s.p[0],y:s.p[1]}:homeCam();
  if(!walk)Object.assign(view,target,{a:target.a,t:.74,z:target.z*.67});
  renderMap();draw();
  animate(target,walk?750:1300);
}
function renderMap(){
  header();
  if(M.hidden)return;
  panel();updateTime();
  if(source && (year!==paintYear||focused!==renderedSite))draw();else layout();
}
function panel(){
  $("#panel").innerHTML=btn("filters",ic("filter")+(cat<0?"筛选":kinds[cat]),cat<0?"":"picked")+
    btn("stats",ic("chart")+"统计")+btn("around",ic("layers")+"周边",contextFilter>=0?"picked":"");
  $("#controls").innerHTML=ib("random","dice","随机逛一家旧店")+ib("tools","settings","更多地图工具")+
    ib("plus","plus","放大")+ib("minus","minus","缩小")+btn("fit",ic("reset")+"<span>复位</span>","","title=恢复默认视角并回到选中铺位 aria-label=恢复默认视角并回到选中铺位");
  $("#dock").innerHTML=ib("prev","back","上一站")+
    btn("timeline",ic("clock")+when()+" 年"+ic("down"),"date",'aria-expanded="'+!$("#time").hidden+'"')+
    btn("scout:start",ic("target")+"沿街走走","forward",'title="俯瞰街区选址"')+ib("next","next","下一间铺","step")+
    btn("trade",ic("shop")+(businesses.has(focused.id)?"我的小店":"在此开店"),"startTrade");
  $("#dock [data-a=prev]").disabled=!trail.length;
}
function tally(list,t){
  const count=kinds.map(()=>0);
  for(const s of list)if(s.h[t])count[s.h[t].type]++;
  return count;
}
function filters(){
  const now=tally(plots[region],year);
  modal("筛选店铺",'<p class="muted">数字是 '+when()+" 年"+area(region)+'在营的家数。筛选时，空铺按上一家店的品类计入。</p><div class="kindGrid">'+
    ["全部",...kinds].map((name,i)=>btn("cat:"+(i-1),ic(i?"c"+(i-1):"shop")+"<span>"+name+"</span><small>"+
      fmt(i?now[i-1]:now.reduce((a,b)=>a+b,0))+" 家</small>",i===cat+1?"on":"",'aria-pressed="'+(i===cat+1)+'"')).join("")+"</div>");
}
function statistics(whole=false){
  const list=whole?all:plots[region],scope=cat<0?"全部街铺":kinds[cat];
  const [n,a,b]=stats(list,year),now=tally(list,year),before=tally(list,year-1);
  const total=now.reduce((x,y)=>x+y,0),most=Math.max(1,...now);
  const history=years.map(t=>stats(list,t)),top=Math.max(1,...history.map(h=>h[0]));
  const order=kinds.map((_,k)=>k).sort((x,y)=>now[y]-now[x]||x-y);
  const change=d=>d?(d>0?"+":"−")+Math.abs(d):"持平";
  modal("街铺变迁 · "+(whole?"南山区":area(region)),row("<b>"+when()+" 年 · "+scope+"</b>",btn(whole?"stats":"total",whole?"看片区":"看南山全区","link"),"scope")+
    '<div class="stats">'+[n,a,b].map((v,i)=>"<div><small>"+["在营","当年新开","当年歇业"][i]+"</small><b>"+fmt(v)+"</b></div>").join("")+
    '</div><h3>五年走势 · '+scope+'</h3><div class="trend">'+history.map(([v,o,c],t)=>
      '<div class="'+(t===year?"on":"")+'"><b>'+fmt(v)+'</b><i style="height:'+Math.round(64*v/top)+'px"></i><span>'+Y(t)+"</span><small>开 "+fmt(o)+"<br>歇 "+fmt(c)+"</small></div>").join("")+
    "</div><h3>"+when()+' 年各品类在营家数</h3><p class="muted">点一个品类，在地图上只看这类店。右侧是占比和较上一年的增减。</p><div class="ranking">'+
    order.map(k=>btn("cat:"+k,ic("c"+k)+"<span>"+kinds[k]+'</span><i><u style="width:'+100*now[k]/most+'%"></u></i><b>'+fmt(now[k])+"</b><small>"+
      (total?100*now[k]/total:0).toFixed(1)+"% · "+change(now[k]-before[k])+"</small>",k===cat?"on":"",'aria-pressed="'+(k===cat)+'"')).join("")+
    '</div><p class="muted">店铺、品类比例与经营数据均为模拟，「我的店」不计入。换店会同时计入新开和歇业，歇业不代表亏损。</p>'+
    mainbtn("current","看选中铺位的经营假设")+btn("tour","看科技园 037 号铺的五年","outline"));
}
function mapTools(){
  modal("地图工具",btn("day",night?"回到白天":"切换夜景","item")+btn("angle","切换俯视 / 斜视","item")+
    btn("left","向左旋转","item")+btn("right","向右旋转","item")+btn("loc","换一个地址","item")+btn("chat:settings","群聊、快讯与动态效果","item"));
}
function distance(s,x=view.x,y=view.y){return Math.hypot(s.p[0]-x,s.p[1]-y)}
function constrain(){
  if(scouting){
    view.x=Math.max(-8000,Math.min(8200,view.x));view.y=Math.max(-9400,Math.min(10400,view.y));return;
  }
  // Keep the camera within walking distance of the site's sampled geometry.
  let near=null,d=Infinity;
  for(const s of all){
    let n=distance(s);if(n<d){near=s;d=n}
  }
  if(d>125){
    view.x=near.p[0]+(view.x-near.p[0])*125/d;
    view.y=near.p[1]+(view.y-near.p[1])*125/d;
  }
}
function nearbySite(){
  const [x,y]=focused.p;
  let dx=Math.cos(view.a),dy=Math.sin(view.a),best=Infinity;
  for(const [a,b,c,d] of roads){
    const i=c-a,j=d-b,L=Math.hypot(i,j);
    if(L<1)continue;
    let p=Math.min(1,Math.max(0,((x-a)*i+(y-b)*j)/(L*L)));
    let gap=Math.hypot(a+i*p-x,b+j*p-y);
    if(gap<best){dx=i/L;dy=j/L;best=gap}
  }
  const prev=trail.at(-1);
  if(prev && (x-prev.p[0])*dx+(y-prev.p[1])*dy<0){dx=-dx;dy=-dy}
  function score(s){
    const dist=distance(s,x,y),along=(s.p[0]-x)*dx+(s.p[1]-y)*dy;
    return dist+Math.abs((s.p[0]-x)*dy-(s.p[1]-y)*dx)*.75+(along<0?75:0)+
      (trail.slice(-12).includes(s)?500:0)+(dist<21?38:0);
  }
  return all.filter(s=>s!==focused && (cat<0||what(s,year))).sort((a,b)=>score(a)-score(b))[0];
}
function walkTo(s){
  if(!s)return flash("这个品类暂无其他铺位");
  trail.push(focused);enter(s,year,true);
}
const marks=new Map();
function layout(){
  if(M.hidden || !W)return;
  const ratio=Math.min(2,devicePixelRatio||1);
  if(fx.width!==Math.round(W*ratio)||fx.height!==Math.round(H*ratio)){
    fx.width=Math.round(W*ratio);fx.height=Math.round(H*ratio);
  }
  pen.setTransform(ratio,0,0,ratio,0,0);pen.clearRect(0,0,W,H);pen.globalAlpha=1;
  if(scouting)return scoutLayout();
  const boxes=[];
  updateCue();
  if(venture)$("#nearbyCue").hidden=true;
  const [px,roofY]=project(focused.p[0],focused.p[1],18.35);
  const py=roofY-unit*st*(Math.abs(sa)*8+Math.abs(ca)*2)-4;
  const [hx,hy]=project(...focused.p.slice(0,2),8);
  const hit=$("#storeHit"),arrow=$("#pointer");
  const inFrame=hx>5&&hx<W-5&&hy>40&&hy<H-35;
  hit.hidden=!inFrame;
  arrow.hidden=true;
  const hw=Math.max(18,unit*(12*Math.abs(ca)+9*Math.abs(sa)));
  const hh=Math.max(17,unit*(8*ct+(10*Math.abs(ca)+12*Math.abs(sa))*st));
  if(inFrame){
    fascia(focused);
    hit.style.left=hx+"px";hit.style.top=hy+"px";
    hit.style.width=hw*2+"px";hit.style.height=hh*2+"px";
    hit.title=addr(focused)+(venture?" · 回到店前":" · 点开故事");
    hit.setAttribute("aria-label",hit.title);
    hit.dataset.a=venture?"fit":"current";
  }
  const noCover=[hx-hw-7,hy-hh-4,hx+hw+7,hy+hh+6];
  for(const id of ["header","#danmaku","#nearbyCue","#panel","#orient","#time","#dock","#controls","#story","#skip","#chatPill","#chatWin"]){
    const el=$(id);if(el.hidden||chatRoot.hidden&&id.startsWith("#chat"))continue;
    const r=el.getBoundingClientRect();
    boxes.push([r.left-5,r.top-M.offsetTop-5,r.right+5,r.bottom-M.offsetTop+5]);
  }
  heroBox=inFrame?noCover:null;
  if(venture){positionTrade(px,py,boxes);rivalPins(boxes)}
  const nearest=venture?[]:all.filter(s=>distance(s)<Math.min(240,W/unit*.53) && (cat<0||what(s,year)))
    .sort((a,b)=>distance(a)-distance(b));
  const candidates=venture?[]:[focused,...(touring?[]:nearest.filter(s=>s!==focused))];
  const keep=new Set();
  const cap=touring||view.z<2.5?1:tiny()?2:4;
  for(const s of candidates){
    if(keep.size>=cap)break;
    const anchor=s===focused;
    if(!anchor && view.z<2.5)break;
    if(anchor && cat>=0&&!what(s,year) && $("#time").hidden)continue;
    const pinHeight=Math.min(topAt.get(s.p)??heightOf(s.p[2]),H*.24/unit);
    const [x,y]=anchor?[px,Math.max(45,py)]:project(...spotOf(s,pinHeight));
    if(x<10||x>W-10||y<4||y>H-8)continue;
    if(!anchor && (distance(s)>Math.min(215,view.z*50)||distance(s,...focused.p)<28))continue;
    const live=liveShop(s),current=live?live.open?live:null:s.h[year], former=live||historyOf(s,year).at(-1);
    const text=current?.name||(former?.name?"原 "+former.name:"空铺");
    const title=addr(s)+" · "+when()+" · "+text+(live?" · "+live.word:current?"":" · 空置");
    let el=marks.get(s);
    if(!el){
      el=document.createElement("button");el.dataset.a="peek:"+s.id;
      $("#markers").append(el);marks.set(s,el);
    }
    const key=title+anchor;
    if(el.dataset.key!==key){
      el.dataset.key=key;el.title=title;el.setAttribute("aria-label",title);
      el.className="marker"+(current?"":" old")+(anchor?" focus":"");
      const type=live?live.type:shopStyle(s)?.type;
      const badge=ic(type==null?"shop":"c"+type);
      const state=live?live.word:current?(current===s.h[year-1]?"在营":"新开"):"空置";
      el.innerHTML="<i>"+badge+"</i><span>"+text+"<small>"+(type==null?"":kinds[type]+" · ")+state+(anchor?" · 看故事":"")+"</small></span>";
    }
    const u=el.offsetWidth/2+5,v=el.offsetHeight/2+5;
    const left=Math.max(u+2,Math.min(W-u-2,x));
    let top;
    const offsets=anchor?[-v-50,-v-31,-v-14]:[-v-10,-v-34];
    const limits=anchor?boxes:[...boxes,noCover];
    for(const offset of offsets){
      const q=y+offset;
      if(q<v||q>H-v||limits.some(([a,b,c,d])=>left+u>a&&left-u<c&&q+v>b&&q-v<d))continue;
      top=q;break;
    }
    if(top==null)continue;
    boxes.push([left-u,top-v,left+u,top+v]);keep.add(s);
    el.style.left=left+"px";el.style.top=top+"px";
    if(anchor){
      arrow.hidden=false;
      arrow.style.left=x+"px";arrow.style.top=y+"px";
      arrow.style.height=Math.min(38,y-top-v-2)+"px";
      boxes.push([x-20,top+v,x+20,y+8]);
    }else{
      pen.beginPath();pen.moveTo(x,y);pen.lineTo(left,top);pen.strokeStyle="#1e2321";pen.lineWidth=1.5;pen.stroke();
      pen.beginPath();pen.arc(x,y,3,0,Math.PI*2);
      pen.fillStyle="#171c19";pen.fill();pen.strokeStyle="white";pen.lineWidth=1.5;pen.stroke();
    }
  }
  if(inFrame)boxes.push(noCover);
  standSigns(boxes);
  placeShopLinks(boxes,noCover);
  placeContext(boxes);
  for(const [s,el] of marks)if(!keep.has(s)){el.remove();marks.delete(s)}
  $("#needle").style.transform="rotate("+Math.atan2(Math.sin(view.a),Math.cos(view.a)*Math.sin(view.t))+"rad)";
  const scaleSize=[1,2,5,10,20,50,100,200].filter(n=>n*unit<88).pop()||1;
  $("#barScale").style.width=scaleSize*unit+"px";$("#barScale").textContent=scaleSize+" 米";
}
function draw(fast=false){
  if(M.hidden)return;
  if(scouting&&view.z<2.65)scouting.flat=true;
  constrain();redraw(layout,fast);
  clearTimeout(fastTimer);
  if(fast)fastTimer=setTimeout(()=>draw(),155);
}
let landed=null;
function cancelFlight(finish=false){
  ++stopAnim;
  const moving=!!destination;if(finish&&moving)Object.assign(view,destination);
  destination=null;$("#skip").hidden=true;
  const next=landed;landed=null;
  if(finish&&moving){if(next)next();else draw()}
}
function animate(dest,duration=480,done=null,curve=k=>k*k*(3-2*k)){
  cancelFlight();const token=stopAnim,from={...view},start=performance.now();
  destination=dest;landed=done;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return cancelFlight(true);
  $("#skip").hidden=false;
  function fly(t){
    if(token!==stopAnim)return;
    const k=Math.min(1,Math.max(0,(t-start)/duration)),f=curve(k);
    for(const id in dest)view[id]=from[id]+(dest[id]-from[id])*f;
    // Large zooms feel even when the scale changes by ratio.
    if(dest.z&&Math.max(dest.z/from.z,from.z/dest.z)>2)view.z=from.z*Math.pow(dest.z/from.z,f);
    if(k<1){draw(true);requestAnimationFrame(fly)}
    else cancelFlight(true);
  }
  requestAnimationFrame(fly);
}
function homeCam(){
  if(venture)return tradeCamera();
  const narrow=Math.min(1,W/480);
  const scale=tiny()?Math.max(3.2,6.25*narrow):8.55;
  const fitHeight=Math.max(2.5,(H*.566-172)/(19*base));
  return {x:focused.p[0],y:focused.p[1],a:Math.PI/6,t:.565,z:Math.min(scale,fitHeight)};
}
function scale(z,x=W/2,y=H/2){
  cancelFlight();
  const target=Math.max(scouting?.2/base:1.36,Math.min(z,scouting?4:13)),f=1-view.z/target,c=project(view.x,view.y);
  pan((c[0]-x)*f,(c[1]-y)*f);view.z=target;draw(true);
}
let touches=new Map(),grab,previousPinch;
M.oncontextmenu=e=>e.preventDefault();
M.onpointerdown = (e) => {
  block = false;
  if (e.target.closest("#danmaku,#panel,#time,#controls,.credit,#orient,#story,#dock,#skip,#nearbyCue,#trade,#scout,#chat")) return;
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  grab = [e.clientX, e.clientY];
  previousPinch = null;
  cancelFlight();
};
M.onpointermove = (e) => {
  if (!touches.has(e.pointerId) || !grab) return;
  let dx = e.clientX - grab[0],
    dy = e.clientY - grab[1];
  if (!block && Math.hypot(dx, dy) < 5) return;
  M.setPointerCapture(e.pointerId);
  block = true;
  M.classList.add("drag");
  grab = [e.clientX, e.clientY];
  touches.set(e.pointerId, grab);
  if (touches.size === 2) {
    let [p, q] = [...touches.values()],
      n = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (previousPinch && n)
      scale((view.z * n) / previousPinch, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - M.offsetTop);
    previousPinch = n;
    return;
  }
  if (e.buttons === 2 || e.shiftKey) {
    view.a += dx * 0.006;
    view.t = Math.max(0.48, Math.min(1.49, view.t + dy * 0.005));
  } else pan(dx, dy);
  draw(true);
};
M.onpointerup = M.onpointercancel = (e) => {
  touches.delete(e.pointerId);
  grab = [...touches.values()][0];
  previousPinch = null;
  M.classList.remove("drag");
  if(!block&&scouting&&e.type==="pointerup"&&!touches.size&&!e.target.closest("button,#scout"))tapScout(e.clientX,e.clientY-M.offsetTop);
  if (block) {
    if(!scouting && !venture && !touring && distance(focused)>Math.min(W,H)*.36/unit){
      const near=all.filter(s=>cat<0||what(s,year)).sort((a,b)=>distance(a)-distance(b))[0];
      if(near && near!==focused){
        trail.push(focused);focused=near;region=near.r;header();panel();updateTime();
      }
    }
    draw();
  }
};
M.addEventListener(
  "wheel",
  (e) => {
    if (e.target.closest("#time,#danmaku,#panel,#story,#trade,#scout,#chat")) return;
    e.preventDefault();
    scale(view.z * Math.exp(-Math.sign(e.deltaY) * 0.15), e.clientX, e.clientY - M.offsetTop);
  },
  { passive: false },
);
function fit() {
  if(scouting)return animate(scouting.pick?{...scoutCamera(scouting.pick.s),z:scoutCamera().z*1.5}:scoutCamera(),400);
  animate(homeCam(),400);
}
function toggleNight() {
  night = !night;
  M.classList.toggle("night", night);
  panel();
  layout();
}
let touring = false;
const rumors = [
  "阿橙茶铺开张。第一杯柠檬茶，送给了隔壁修空调的师傅。",
  "茶铺摘了招牌。四个螺丝孔，门口还挂着那台旧空调。",
  "小满糖水刚开业。新菜单贴上墙，正好盖住了四个孔。",
  "巷子咖啡换了招牌。熟客说，这回招牌挂低了一点。",
  "卷帘门又落下了。五年，三家店。门口的空调一次都没换过。",
];
function story() {
  const t = $("#story");
  t.hidden = !touring;
  if (!touring) return;
  const o = demo.h[year];
  t.innerHTML =
    btn("exitstory", ic("close"), "round", 'aria-label="收起故事"') +
    '<div class="folio">' +
    yearPhoto(o) +
    '</div><div class="stretch"><small>科技园 · 037 号铺　/　' +
    when() +
    "</small><h3>" +
    (o ? o.name : "空置") +
    "</h3><p>" +
    rumors[year] +
    "</p>" +
    btn("openstory", year === 4 ? "接过钥匙，试着开店" : "看看这间铺", "link") +
    "</div>";
}
function yearPhoto(o) {
  return o ? photo(o.type, "smallpic") : '<div class="vacant">' + ic("stone") + "</div>";
}

function tour(){
  enter(demo,0);touring=true;
  $("#time").hidden=false;
  togglePlay();
}
$("#time").innerHTML =
  `<button class="play" data-a="play"></button><div class="year"></div><div class="rail"><div class="range">${years.map(() => '<span class="dot"></span>').join("")}<span class="knob"></span><input type="range" aria-label="地图年份" min="0" max="4" step="1" value="4"></div><div class="years">${years.map((t) => btn("year:" + t, Y(t))).join("")}</div></div>` + ib("timeline","close","收起时间轴","round")+'<div id="compare"></div>';
function updateTime() {
  if(!M.hidden && focused){
    const t=compared!==year?compared:year>0?year-1:1;
    $("#compare").innerHTML=btn("year:"+t,Y(t)+" · "+(focused.h[t]?.name||"空铺"))+
      "<span>⇄</span>"+btn("current",when()+" · "+(focused.h[year]?.name||"空铺"),"now");
  }
  if(!M.hidden && $("#dock .date")){
    $("#dock .date").innerHTML=ic("clock")+when()+" 年"+ic("down");
  }
  story();
  let p = $(".play");
  p.innerHTML = ic(play ? "pause" : "play", true);
  p.title = play ? "暂停" : "播放五年变迁";
  p.setAttribute("aria-label", p.title);
  $(".year").innerHTML = "<b>" + when() + "</b> 年<small>拖动看变迁</small>";
  $(".range").style.setProperty("--progress", year * 25 + "%");
  $(".range input").value = year;
  $(".range input").setAttribute("aria-valuetext", when() + "年");
  $$(".dot").forEach((d, i) => d.classList.toggle("past", i <= year));
  $$(".years button").forEach((b, i) => b.classList.toggle("on", i === year));
}
function stop() {
  clearInterval(play);
  play = null;
  updateTime();
}
function choose(t) {
  cancelFlight(true);
  stop();
  if(year!==t)compared=year;
  year = t;
  renderMap();
}
$(".range input").oninput = (e) => choose(+e.target.value);
function togglePlay() {
  if (play) return stop();
  if (year === 4) {year = 0;compared=4;}
  play = setInterval(
    () => {
      compared=year;year++;
      if (year >= 4) stop();
      renderMap();
    },
    touring ? 3200 : 1750,
  );
  renderMap();
}
function flash(t) {
  clearTimeout(noticeTimer);
  $("#toast").textContent = t;
  noticeTimer = setTimeout(() => ($("#toast").textContent = ""), 2200);
}
function modal(title, body, back = "", scroll = false) {
  if(destination)cancelFlight(true);
  stop();
  let y = scroll ? D.scrollTop : 0;
  D.innerHTML = `<div class="bar"><div class="flex">${back ? ib(back, "back", "返回", "round") : ""}${title}</div>${ib("close", "close", "关闭", "round")}</div><div class="pop">${body}</div>`;
  if (!D.open) D.showModal();
  D.scrollTop = y;
}
D.addEventListener("click", (e) => {
  if (e.target === D) {
    let b = D.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      D.close();
  }
});
function placeMenu(){
  modal("选择地址",mainbtn("search","搜索店铺或建筑")+
    districts.map((d,r)=>btn("area:"+r,ic("pin")+"<span>"+d[0]+"</span><small>"+addr(samples[r][1]).split(" · ")[1]+"</small>"+ic("right"),"item")).join(""));
}
function changeTime(){
  cancelFlight(true);
  const bar=$("#time");
  bar.hidden=!bar.hidden;
  if(bar.hidden){stop();if(cat>=0&&!what(focused,year))cat=-1}
  panel();layout();
}
const memories=[
  ["打烊前的最后一壶茶，老板总留给来收纸箱的阿姨。","每到下雨天，门口那张手写的柠檬茶价目表就会卷起一角。"],
  ["吧台上有个磨掉了耳朵的杯子。那是第一位熟客寄放在这里的。","周六店里总开得晚些，有人就坐在门槛上等第一杯。"],
  ["等位的小板凳上刻着号码，最受欢迎的那张写着八。","从前隔壁收工晚，师傅总替他们留一锅清汤。"],
  ["黑板上的今日糖水常常只写一个字，熟客看一眼就知道。","临近放学，老板娘会把红豆沙分成小碗，排在窗边晾凉。"],
  ["熟客一坐下，老板就知道该少放葱还是多加醋。","收银台旁压着一张纸条，写着谁家孩子的面要煮软一点。"],
  ["卖剩的吐司边装成小袋，放在门口，谁想要就拿。","烤箱响一声，写作业的孩子就抬头看一眼。"],
  ["角落那张桌子，总有位老先生从开门坐到第二壶茶凉。","点心纸上盖满了红印，阿姨从来没有算错过。"],
  ["收摊前最后一把串，老板常说算自己请的。","下雨也有人来，几把大伞拼在一起，照样坐得下一桌。"],
  ["黑板上写着今天的菜从哪来，字迹每天都不一样。","有人连着三个月点同一份，店员在盒盖上画了一颗星。"],
  ["那锅老汤，老板关店回家前都要再看一眼。","案板中间凹下去一块，是很多年切出来的。"],
  ["当天没卖完的花，傍晚会扎成小束送给放学的孩子。","有位客人每周五来买一枝，从来不说送给谁。"],
  ["书里夹着前一位读者的车票，老板没有拿走。","打烊铃响过，老板会等最后一个人把那一章看完。"]
];
function memory(s,t){
  const o=s.h[t],last=historyOf(s,t).at(-1);
  if(!o)return last?"卷帘门已经落下，上一块招牌写着「"+last.name+"」。往前翻翻，还有它开门的日子。":"这一年，铺里还空着。";
  const n=(s.id+Math.max(o.start,0))%3;
  return n===0?lines[o.type]:memories[o.type][n-1];
}
function archive() {
  let s = store,
    o = s.h[idx],
    isSaved = saved.includes(s.id),
    hs = historyOf(s, 4),
    start = o ? Math.max(0, o.start) : idx,
    end = idx;
  while (end < 4 && s.h[end + 1] === o) end++;
  let old = end < 4,
    tag = o ? (old ? "旧店档案" : "营业中") : "当年空置",
    date = o ? Y(start) + (end !== start ? " — " + Y(end) : "") + " 年有记录" : "暂无营业记录";
  let same = o ? plots[s.r].filter((v) => v !== s && v.h[idx]?.type === o.type).length : 0;
  let risk = districts[s.r];
  modal(
    addr(s),
    `<div class="intro">${o ? photo(o.type, "portrait " + (old ? "past" : "")) : '<div class="vacant">' + ic("stone") + "</div>"}
<div class="stretch"><span class="pill ${old ? "past" : ""}">${tag}</span><h2>${o?.name || "等待新店"}</h2><small>${date}</small></div>${btn("save", ic("save", isSaved), "round " + (isSaved ? "heart" : ""), 'aria-label="' + (isSaved ? "取消收藏" : "收藏铺位") + '" title="' + (isSaved ? "取消收藏" : "收藏铺位") + '"')}</div>
<p>${s === demo ? ["阿橙茶铺开业那天，把第一杯柠檬茶送给了隔壁修空调的师傅。", "招牌摘了。墙上剩下四个螺丝孔，还有门口那台旧空调。", "糖水铺的菜单正好遮住那四个孔。夏天，路过的人爱在空调外机旁晾雨伞。", "巷子咖啡接手时，老板把新招牌挂得低了点。老熟客说，换了三次招牌，还是那台空调。", "卷帘门又落下了。五年里，这间铺开过三家店，门口的空调一次都没换过。"][idx] : memory(s,idx)}</p>
${row("<b>五年里，开过 " + hs.length + " 家店</b>", "<small>点年份换招牌</small>")}
<div class="tabs">${years.map((j) => btn("history:" + j, Y(j) + "<small>" + (s.h[j]?.name || "空铺") + "</small>", j === idx ? "on" : "")).join("")}</div>
${o ? row("同年片区内其他" + shopKind(o.type), "<b>" + same + " 家</b>", "bill") : ""}
${row("月租假设", "<b>" + fmt(s.rent) + " 元</b>", "bill")}
${idx === 4 ? liveNote(s) : ""}
${notice(risk[5], risk[6])}
${mainbtn("tradeArchive", businesses.has(s.id)?"回到我的小店":"在地图上开店")}
${btn("start", "先算算开店成本", "outline")}
${btn("walk", "在地图上看这一年", "outline")}
<p class="muted">虚构店铺与故事，按年展示。离场原因未知，歇业不代表亏损。</p>`,
    previous,
    true,
  );
}
function peek(s, t, back = "") {
  store = s;
  idx = t;
  previous = back;
  archive();
  D.scrollTop = 0;
}
function randomOld() {
  let pool = [];
  for (let s of active())
    for (let j = 0; j < 4; j++) if (match(s.h[j]) && s.h[j] !== s.h[j + 1]) pool.push([s, j]);
  if (pool.length) peek(...pool[Math.floor(Math.random() * pool.length)]);
}
function savedList() {
  modal(
    "收藏的铺位",
    (saved.length
      ? saved
          .map((id) => {
            let s = byId(id),
              o = s.h[4];
            return btn(
              "savedshop:" + id,
              (o ? photo(o.type, "smallpic") : ic("stone")) +
                "<span>" +
                addr(s) +
                "<small>" +
                (o?.name || "空置") +
                " · 五年开过 " +
                historyOf(s, 4).length +
                " 家</small></span>" +
                ic("right"),
              "item",
            );
          })
          .join("")
      : "<p>还没有收藏。点开店铺，再点右上角的书签，就能把这间铺留在这里。</p>" +
          btn("close", "继续找店", "primary")) + btn("memo:album",ic("stone")+"<span>小店纪念册<small>虚拟经营过的店 · "+memorials.length+" 张纪念卡</small></span>"+ic("right"),"item"),
  );
}

function step(q) {
  let options = [kinds, budgets.map((n) => n / 10000 + " 万元"), staff][q],
    k = form[0];
  let help = [
    "选一个品类，看看它在这间铺的开销。",
    "开张先花 " + fmt(setup[k]) + " 元，再预留两个月租金作押金。",
    "人工按每人每月 5,500 元估算，暂未计老板工资。",
  ][q];
  modal(
    "试开店 · " + (q + 1) + " / 3",
    `<small>${addr(store)} · 月租 ${fmt(store.rent)} 元</small><h2>${["打算卖什么？", "准备拿出多少钱？", "店里谁来忙？"][q]}</h2><p>${help}</p><div class="grid${q ? "" : " picks"}">${options.map((n, j) => btn("option:" + q + ":" + j, (q === 0 ? photo(j) : "") + n + (q === 2 ? "<small>每月 " + fmt(wages[j]) + " 元</small>" : ""), "option " + (form[q] === j ? "on" : ""), 'aria-pressed="' + (form[q] === j) + '"')).join("")}</div>
${q === 1 ? '<p class="muted">预留押金只占用现金，未计入每月费用。</p>' : ""}
${mainbtn(q === 2 ? "result" : "step:" + (q + 1), q === 2 ? "看看开店结果" : "下一步")}`,
    q ? "step:" + (q - 1) : "archive",
  );
}
function calc() {
  let [k, b, a] = form,
    month = store.rent + wages[a] + over[k],
    margin = sale[k] - cost[k],
    threshold = Math.ceil(month / (days * margin)),
    cash = budgets[b] - setup[k] - 2 * store.rent;
  return { k, b, a, month, margin, threshold, cash };
}
function bill(t, n) {
  return row(t, "<b>" + fmt(n) + " 元</b>", "bill");
}
function result() {
  let { k, b, a, month, margin, threshold, cash } = calc(),
    u = units[k];
  modal(
    "开店试算",
    `<div class="intro">${photo(k, "smallpic")}<div><small>${addr(store)} · ${staff[a]}</small><h2>${shopKind(k)} · 预算 ${budgets[b] / 10000} 万</h2></div></div>
${cash < 0 ? notice("开张还差 " + fmt(-cash) + " 元", "装修设备等 " + fmt(setup[k]) + " 元，加两个月押金 " + fmt(2 * store.rent) + " 元，已经超出预算。") : row("开张后手头还剩", "<b>" + fmt(cash) + " 元</b>", "bill")}
<div class="total">${u === "人" ? "每天至少接待" : "每天至少卖出"}<b>${threshold} ${u}</b>才能付清下面三笔开销</div>
${bill("每月房租", store.rent) + bill("每月人工", wages[a]) + bill("水电杂费", over[k])}
<p>每${u}收 ${sale[k]} 元，扣掉材料等 ${cost[k]} 元，还剩 ${margin} 元。</p>
<small>${fmt(month)} 元 ÷ 26 天 ÷ ${margin} 元，向上取整。未计老板工资、税费、平台费和收回开店投入。试算仅供演示。</small>
${notice("去现场验证", districts[store.r][6] + " 对照每天 " + threshold + " " + u + " 的目标想一想。")}
${mainbtn("start", "换个方案再算") + btn("walk", "回街区看看", "outline")}
${cash >= 0 ? mainbtn("tradePlan",businesses.has(store.id)?"回到我的小店":"用这个方案在地图上开店")+btn("game", "选玩 · 经营一个月 ›", "link") : ""}`,
    "step:2",
  );
}
function game() {
  let { k, month, margin, threshold, cash } = calc(),
    n = [Math.floor(threshold * 0.72), threshold, Math.ceil(threshold * 1.25)][trial],
    net = n * 26 * margin - month;
  modal(
    "选玩 · 经营一个月",
    `<div class="center">${photo(k, (net >= 0 ? "coin" : "portrait past") + " gamepic")}<h2>${area(store.r)}的${shopKind(k)}</h2><p>选一个假设的日销量，看看月底还剩多少钱。</p></div><div class="tabs">${[Math.floor(threshold * 0.72), threshold, Math.ceil(threshold * 1.25)].map((v, j) => btn("trial:" + j, v + " " + units[k], j === trial ? "on" : "")).join("")}</div>
<div class="total">这个月付完三项开销${net >= 0 ? "还剩" : "还差"}<b>${fmt(Math.abs(net))} 元</b>${n} × 26 天 × ${margin} 元 − ${fmt(month)} 元</div>
${bill("开张后可用现金", cash) + bill("月底可用现金", cash + net)}
<p>${cash + net < 0 ? "现金不够了。试试减少开张投入，给自己多留一些周转资金。" : net >= 0 ? "小店亮灯了！再试试订单少一点的月份。" : "这个月要动用手头的现金。试试调整开销。"}</p>
<small>销量由你选择，未预测实际客流，费用口径同试算页。</small>${gap + mainbtn("result", "返回试算") + btn("walk", "回到街区", "outline")}`,
    "result",
  );
}
function help(){
 modal("怎么逛这条街？",mainbtn("tour","看一间铺的五年")+
 "<h3>在这里开店</h3><p>到喜欢的铺位点「在此开店」，选品类、换招牌，写下店名。落成后自动营业，店顶能招工、暂停或继续。每 6 秒模拟一天，页面隐藏时停表。点「我的店」随时回访，模拟经营不会改写五年档案。</p>"+
 "<h3>沿街走走，选个好位置</h3><p>点「沿街走走」，镜头升到街区上空。选品类、资金和风险偏好，看三个性格不同的候选铺位，也可以点任何一间铺比较。右上角切换十二个情报图层。选好后「在这里开店」，镜头会落回店前。</p>"+
 "<h3>一键推演</h3><p>开业后点「推演」，选经营策略和天数，几秒内看完未来。推演用的是同一套逐日结算，结果先放在一边，点「采用」才写入存档，之后还能恢复到推演前。</p>"+
 "<h3>南山创业互助群</h3><p>右下角的群和顶部的街区动态都是本机模拟的内容，没有真人在线，你说的话也不会离开这台设备。附近的店会自己开张、降价、排队、关门、转让。竞品的动静和经营账本来自同一份结算，街坊店的变化不影响你的账。点昵称看角色经历，点齿轮调快讯密度、清静模式和动态效果。</p>"+
 "<h3>找一家店</h3><p>输入片区、模拟铺号、楼名或历年店名。试试「科技园 037」。按回车进入首条结果，留空则从 037 号铺出发。</p>"+
 "<h3>沿街逛逛</h3><p>点招牌读故事，点右箭头去附近一间铺。左键拖动平移，右键拖动旋转和俯仰，滚轮或双指缩放。点「复位」回到选中店铺的默认视角。黑色箭头指向当前小店，黑白图标代表品类。点「周边」查看学校、居住、商业和交通线索。</p>"+
 "<h3>在原址换年份</h3><p>点底部年份，拖动或播放时间轴。选择两个年份对照招牌，点开档案可以收藏铺位、试算开店或模拟一个月。</p>"+
 "<small>© OpenStreetMap contributors · ODbL。建筑与道路基于地理数据，店面按建筑中心放大示意，近处楼体为便于观察做了简化。周边分类来自底图名称。探索顺序不作导航。店铺、地址编号、故事及经营数值均属模拟，不代表真实经营情况。收藏仅保存在本机。功能分区、客流、消费力、风险和锐评由底图名称与固定公式推断，全部为模拟。渲染方式为 "+backend+"。</small>");
}
document.addEventListener("keydown",e=>{
 if(e.key!=="Escape"||D.open)return;
 if(!$("#shopList").hidden){$("#shopList").hidden=true;return}
 if(M.hidden)return;
 if(scouting){if(scouting.pick)scoutAction("clear");else backToShop();return}
 if(venture){if(forecast){tradeAction("dismiss");return}if(staffMenu)tradeAction("crew");else returnToStreet();return}
 if(destination)cancelFlight(true);
 else if(!$("#time").hidden)changeTime();
});
document.addEventListener("click", (e) => {
  if(!e.target.closest("#shopList,#myShops"))$("#shopList").hidden=true;
  let b = e.target.closest("[data-a]");
  if (!b || (block && b.closest("#markers,#storeHit") && e.detail)) return;
  let [a, x, y] = b.dataset.a.split(":"),
    n = +x;
  switch (a) {
    case "shops":showShopList();break;
    case "manage":beginTrade(byId(n));break;
    case "trade":beginTrade(focused);break;
    case "tradeArchive":beginTrade(store);break;
    case "tradePlan":beginTrade(store,form);break;
    case "support":shopSupport.action(x,y);break;
    case "business":tradeAction(x,y);break;
    case "ai":aiDiagnosis.action(x,y);break;
    case "scout":scoutAction(x,y);break;
    case "memo":memoAction(x,y);break;
    case "chat":chatAction(x,y);break;
    case "day":
      D.close();
      toggleNight();
      break;
    case "tour":
      tour();
      break;
    case "exitstory":
      stop();
      touring = false;
      story();
      renderMap();
      break;
    case "openstory":
      peek(demo, year);
      if (year === 4) {
        form = [1, 1, 0];
        step(0);
      }
      break;
    case "skip":cancelFlight(true);break;
    case "timeline":changeTime();break;
    case "around":contextPanel();break;
    case "context":
      contextFilter=n;
      if(n===-2){D.close();flash("已隐藏周边标识")}
      else contextPanel();
      panel();layout();break;
    case "contextInfo":contextInfo(n);break;
    case "filters":filters();break;
    case "stats":statistics();break;
    case "total":statistics(true);break;
    case "tools":mapTools();break;
    case "ticker":toggleTicker();break;
    case "current":peek(focused,year);break;
    case "visit":enter(byId(n),+y);break;
    case "search":home();input.focus();break;
    case "more":limit+=12;search(false);break;
    case "resume":reveal();renderMap();draw();break;
    case "next":walkTo(nearbySite());break;
    case "prev":if(trail.length)enter(trail.pop(),year,true);break;
    case "north":animate({a:0,t:.86});break;
    case "left":D.close();animate({a:view.a-.5});break;
    case "right":D.close();animate({a:view.a+.5});break;
    case "angle":D.close();animate({t:view.t<1?1.42:.62});break;
    case "home":home();break;
    case "loc":placeMenu();break;
    case "area":enter(samples[n][1],year);break;
    case "cat":{
      D.close();stop();touring=false;cat=n;
      if(cat>=0&&!what(focused,year)){
        const target=all.filter(s=>what(s,year)).sort((a,b)=>distance(a)-distance(b))[0];
        if(target)walkTo(target);
        else flash("附近暂无匹配铺位");
      }
      renderMap();break;
    }
    case "plus":scale(view.z*1.35);break;
    case "minus":scale(view.z/1.35);break;
    case "fit":fit();break;
    case "year":choose(n);break;
    case "play":cancelFlight(true);togglePlay();break;
    case "random":randomOld();break;
    case "peek":{
      const s=byId(n);
      if(s!==focused){trail.push(focused);focused=s;region=s.r;renderMap()}
      peek(s,year);break;
    }
    case "history":
      idx = n;
      if(!M.hidden && store===focused){if(year!==n)compared=year;year=n;if(cat>=0&&!what(store,year))cat=-1;renderMap()}
      archive();
      break;
    case "archive":
      archive();
      D.scrollTop = 0;
      break;
    case "close":
      D.close();
      break;
    case "saved":
      savedList();
      break;
    case "savedshop":
      peek(byId(n), 4, "saved");
      break;
    case "save": {
      let i = saved.indexOf(store.id);
      if (i === -1) saved.push(store.id);
      else saved.splice(i, 1);
      try {
        localStorage.setItem("nanshan.3d.v2", JSON.stringify(saved));
      } catch {}
      renderMap();
      archive();
      break;
    }
    case "walk":enter(store,idx);break;
    case "start":
      form = [store.h[idx]?.type ?? 0, 1, 0];
      step(0);
      break;
    case "step":
      step(n);
      break;
    case "option":
      form[n] = +y;
      step(n);
      break;
    case "result":
      result();
      break;
    case "game":
      trial = 1;
      game();
      break;
    case "trial":
      trial = n;
      game();
      break;
    case "help":
      help();
      break;
  }
});
addEventListener("resize",()=>{if(!M.hidden){prepare();if(venture)Object.assign(view,tradeCamera());if(scouting)renderScout();renderMap();draw()}});
loadTrades();
loadMemorials();
scheduleTrades();
document.addEventListener("visibilitychange",scheduleTrades);
header();

