// 商圈分析：纯计算 + 面板渲染。顶层只声明函数与常量，零 DOM 副作用。
// 竞品定义：以 focused.p 为中心、BIZ_RULES.radius 米内、排除自身，
// 且该铺 s.h[year] 非空（当年在营）的其他铺位；距离用 distance(s,...focused.p)。
// 「历史租户记录」与「周边竞品」是两组独立数据，绝不混用数量。

const BIZ_RULES = { radius: 500, turnover: 3, categoryCrowd: 2, listLimit: 8 };
let bizCat = -1;

function bizCompetitors() {
  const out = [];
  if (!focused) return out;
  const [x, y] = focused.p;
  for (const s of all) {
    if (s === focused || !s.h[year]) continue;
    const d = distance(s, x, y);
    if (d <= BIZ_RULES.radius) out.push({ s, d, o: s.h[year] });
  }
  return out.sort((a, b) => a.d - b.d);
}

function bizStats(list) {
  const counts = kinds.map(() => 0);
  for (const c of list) {
    if (c.o && c.o.type >= 0 && c.o.type < kinds.length) counts[c.o.type]++;
  }
  return kinds.map((name, type) => ({ type, name, count: counts[type] }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count || a.type - b.type);
}

function bizHistoryCount() {
  return historyOf(focused, year).length;
}

/** 在营 / 空铺 / 未知：中文文字 + 语义图标，不单靠颜色传达。 */
function bizStatus(s, t) {
  if (!s || !Array.isArray(s.h) || t < 0 || t >= s.h.length)
    return { label: "未知", icon: "help" };
  if (s.h[t]) return { label: "在营", icon: "shop" };
  return { label: "空铺", icon: "stone" };
}

/** 周边空铺是独立线索，不计入在营竞品的 KPI 与品类图表。 */
function bizVacant() {
  const out = [];
  if (!focused) return out;
  const [x, y] = focused.p;
  for (const s of all) {
    if (s === focused || s.h[year]) continue;
    const d = distance(s, x, y);
    if (d <= BIZ_RULES.radius) out.push({ s, d });
  }
  return out.sort((a, b) => a.d - b.d).slice(0, 3);
}

function bizOverview(stats, list) {
  const top = stats[0];
  return top
    ? `该铺位约 ${fmt(BIZ_RULES.radius)} 米演示范围内共 ${fmt(list.length)} 家在营竞品，覆盖 ${fmt(stats.length)} 个品类，其中 ${top.name} ${fmt(top.count)} 家。`
    : `该铺位约 ${fmt(BIZ_RULES.radius)} 米演示范围内暂无当年在营竞品。`;
}

/** 规则③：仅在已完成开店试算、且试算铺位就是当前铺位时复用 calc() 口径。 */
function bizBreakEven() {
  if (typeof form === "undefined" || !Array.isArray(form)) return null;
  if (typeof store === "undefined" || !store || store !== focused) return null;
  if (typeof trial === "undefined" || trial === null || trial < 0 || trial > 2) return null;
  const c = calc();
  if (!c || !Number.isFinite(c.threshold)) return null;
  const chosen = [Math.floor(c.threshold * .72), c.threshold, Math.ceil(c.threshold * 1.25)][trial];
  if (chosen >= c.threshold) return null;
  return {
    title: "盈亏平衡订单量偏高",
    basis: `按试算口径每天至少需 ${fmt(c.threshold)} ${units[c.k]}，当前假设日销量 ${fmt(chosen)} ${units[c.k]}`,
    tip: "建议核实获客成本与订单量假设",
  };
}

/** 4 类规则与阈值集中在此；每条为「标题 / 触发依据 / 建议核实事项」。 */
function bizRisks(stats) {
  const out = [];
  const hc = bizHistoryCount();
  if (hc >= BIZ_RULES.turnover) {
    out.push({
      title: "同铺位历史更替较多",
      basis: `该铺位存在 ${fmt(hc)} 条历史租户记录`,
      tip: "建议进一步核实更替原因与租约条件",
    });
  }
  const target = bizCat >= 0 ? stats.find((s) => s.type === bizCat) : stats[0];
  if (target && target.count >= BIZ_RULES.categoryCrowd) {
    out.push({
      title: "同品类竞争集中",
      basis: `周边${target.name}类竞品 ${fmt(target.count)} 家`,
      tip: "建议评估差异化定位与获客成本",
    });
  }
  const be = bizBreakEven();
  if (be) out.push(be);
  const emptyYears = focused.h.slice(0, year + 1).filter((x) => !x).length;
  const parts = [];
  if (emptyYears) parts.push(`本铺位截至 ${when()} 年有 ${fmt(emptyYears)} 个年份为空铺`);
  if (hc) parts.push(`${fmt(hc)} 条历史租户记录未收录退场原因`);
  if (parts.length) {
    out.push({ title: "部分信息未知", basis: parts.join("、"), tip: "结论仅供参考，建议补充核实公开信息" });
  }
  return out;
}

/** 环形图：stroke-dasharray 分段，描边色走 currentColor + 语义类，无第三方库。 */
function bizDonut(stats, total) {
  const R = 48, C = 2 * Math.PI * R;
  let acc = 0;
  const rings = stats.map((st) => {
    const len = C * st.count / total;
    const seg = `<circle class="bizSeg bizC${st.type}" cx="70" cy="70" r="${R}" fill="none" stroke="currentColor" stroke-width="19" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}"/>`;
    acc += len;
    return seg;
  }).join("");
  return `<svg class="bizDonut" viewBox="0 0 140 140" role="img" aria-label="品类分布环形图"><circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--edge)" stroke-width="19"/><g transform="rotate(-90 70 70)">${rings}</g><text class="bizDonutNum" x="70" y="68" text-anchor="middle">${fmt(total)}</text><text class="bizDonutCap" x="70" y="88" text-anchor="middle">家竞品</text></svg>`;
}

function bizBars(stats) {
  const max = Math.max(1, ...stats.map((s) => s.count));
  const step = 300 / Math.max(1, stats.length);
  const bars = stats.map((st, i) => {
    const h = Math.round(92 * st.count / max), cx = step * i + step / 2;
    return `<g class="bizC${st.type}"><rect x="${(cx - 13).toFixed(1)}" y="${110 - h}" width="26" height="${h}" rx="3" fill="currentColor"/><text class="bizBarNum" x="${cx.toFixed(1)}" y="${(104 - h).toFixed(1)}" text-anchor="middle">${fmt(st.count)}</text><text class="bizBarCap" x="${cx.toFixed(1)}" y="132" text-anchor="middle">${safe(st.name)}</text></g>`;
  }).join("");
  return `<svg class="bizBars" viewBox="0 0 300 150" role="img" aria-label="各品类竞品数量对比柱状图"><line x1="0" y1="110" x2="300" y2="110" stroke="var(--edge)" stroke-width="1"/>${bars}</svg>`;
}

function bizKpi(list, stats) {
  const nearest = list.length ? Math.round(list[0].d) : null;
  const items = [
    ["周边竞品总数", list.length ? fmt(list.length) : "0", "家"],
    ["覆盖品类数", fmt(stats.length), "个"],
    ["最近竞品距离", nearest === null ? "未知" : fmt(nearest), nearest === null ? "" : "米"],
    ["本铺位历史更替记录数", fmt(bizHistoryCount()), "条"],
  ];
  return `<div class="bizKpis">` + items.map(([label, value, unit]) =>
    `<div class="bizKpi"><small>${label}</small><b>${value}</b><span>${unit}</span></div>`).join("") + `</div>`;
}

function bizCharts(stats, total) {
  const empty = `<p class="bizEmpty">当前铺位暂无竞品统计数据（演示）</p>`;
  const legend = stats.length
    ? `<p class="bizLegend">文字图例：${stats.map((s) => `<span class="bizChip bizC${s.type}">${safe(s.name)} ${fmt(s.count)} 家</span>`).join("")}</p>`
    : "";
  return `<div class="bizCharts">` +
    `<div class="bizChart"><h3 class="bizSub">${ic("layers")}品类分布</h3>${total && stats.length ? bizDonut(stats, total) : empty}</div>` +
    `<div class="bizChart"><h3 class="bizSub">${ic("chart")}各品类竞品数量对比</h3>${stats.length ? bizBars(stats) : empty}</div>` +
    `</div>${legend}` +
    (bizCat >= 0 ? btn("bizcat:-1", "清除筛选查看全部", "outline") : "");
}

function bizList(list) {
  if (!list.length) {
    return `<p class="bizEmpty">${bizCat >= 0 ? "没有符合该品类筛选的竞品" : "该范围内暂无当年在营竞品"}</p>` +
      (bizCat >= 0 ? btn("bizcat:-1", "清除筛选", "outline") : "");
  }
  const shown = list.slice(0, BIZ_RULES.listLimit);
  const more = list.length > shown.length
    ? `<p class="muted">共 ${fmt(list.length)} 家，按距离由近及远显示前 ${fmt(shown.length)} 家。</p>` : "";
  return more + `<div class="bizRows">` + shown.map((c) => {
    const st = bizStatus(c.s, year);
    return btn("visit:" + c.s.id + ":" + year,
      ic(st.icon) + `<span>${safe(c.o.name)}（演示）<small>${safe(addr(c.s))} · ${safe(kinds[c.o.type] || "未知")}</small></span>` +
      `<small class="bizStatus">${ic(st.icon)}${st.label} · 约 ${fmt(Math.round(c.d))} 米</small>` + ic("right"),
      "item bizRow");
  }).join("") + `</div>`;
}

function bizVacantRows(vacant) {
  if (!vacant.length) return `<p class="muted">该范围内没有空铺记录。</p>`;
  return `<div class="bizRows">` + vacant.map(({ s, d }) =>
    btn("visit:" + s.id + ":" + year,
      ic("stone") + `<span>${safe(addr(s))}（演示）<small>该年份无在营记录</small></span>` +
      `<small class="bizStatus">${ic("stone")}空铺 · 约 ${fmt(Math.round(d))} 米</small>` + ic("right"),
      "item bizRow bizVacantRow")).join("") + `</div>`;
}

function bizRiskRows(risks) {
  if (!risks.length) return `<p class="muted">按当前演示数据未触发风险规则。</p>`;
  return risks.map((r) => `<div class="bizRisk">${ic("target")}<div><b>${safe(r.title)}</b>` +
    `<small>触发依据：${safe(r.basis)}</small><small>建议核实事项：${safe(r.tip)}</small></div></div>`).join("");
}

function bizPanel() {
  if (!focused) return;
  const nearby = bizCompetitors();
  const list = bizCat < 0 ? nearby : nearby.filter((c) => c.o && c.o.type === bizCat);
  const stats = bizStats(list);
  const risks = bizRisks(stats);
  const tabs = `<div class="bizTabs">` + ["全部", ...kinds].map((name, i) =>
    btn("bizcat:" + (i - 1), ic(i ? "c" + (i - 1) : "layers") + `<span>${name}</span>`,
      "bizTab" + (i - 1 === bizCat ? " on" : ""), 'aria-pressed="' + (i - 1 === bizCat) + '"')).join("") + `</div>`;
  const body =
    `<div class="bizIntro">${safe(addr(focused))} · ${when()} 年 · 约 ${fmt(BIZ_RULES.radius)} 米内</div>` +
    `<p class="muted">竞品指以当前铺位为中心、半径 ${fmt(BIZ_RULES.radius)} 米内、排除自身、当年在营的其他铺位。切换品类会同步更新 KPI、两张图与竞品列表。状态用中文文字与图标共同表达：在营、空铺、未知（记录缺失）。</p>` +
    `<p class="muted">这里统计的是历史年份在营铺位，属于街区记忆的静态截面；经营模拟里按营业日入场、参与客源分流的竞品点位属于另一套独立时钟与规则，两者不是同一组数据，互不引用。</p>` +
    tabs + bizKpi(list, stats) + bizCharts(stats, list.length) +
    `<h3 class="bizSub">${ic("shop")}竞品列表</h3>` + bizList(list) +
    (bizCat < 0 ? `<h3 class="bizSub">${ic("stone")}周边空铺线索</h3>` +
      `<p class="muted">仅作参照，不计入上方在营竞品与品类统计。</p>` + bizVacantRows(bizVacant()) : "") +
    `<h3 class="bizSub">${ic("target")}规则型风险线索</h3>` + bizRiskRows(risks) +
    `<div class="bizOverview">${ic("layers")}<div><b>商圈概览</b><p>${safe(bizOverview(stats, list))}</p>` +
    `<small>历史租户记录与周边竞品是两组独立数据，不可混用。</small></div></div>` +
    `<p class="muted">线索来自已录入演示数据的固定规则，非实时推理。店铺、地址编号、租户与经营数值均为模拟，不代表真实经营情况，不可用于实际选址决策；未核实用途和运营状态，距离为直线示意。</p>` +
    btn("around", "看底图周边线索", "outline");
  modal("商圈分析 · " + safe(addr(focused)), body, "", true);
}

function bizSetCat(n) {
  bizCat = n >= -1 && n < kinds.length ? n : -1;
  bizPanel();
}

function bizOpen() {
  bizCat = -1;
  bizPanel();
}
