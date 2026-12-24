const fs = require("node:fs"),
  assert = require("node:assert/strict");
const src = fs.readFileSync("main.js", "utf8");
const section = (a, b) => {
  let i = src.indexOf(a),
    j = src.indexOf(b, i + 1);
  assert(i >= 0 && j > i);
  return src.slice(i, j);
};
const model =
  fs.readFileSync("business.js", "utf8") +
  section("const streetTypes", "const centers") +
  section("const centers", "let block") +
  section("function calc()", "function result()");
const verify = `
assert.equal(all.length,4464)
assert.equal(new Set(all.map(s=>s.id)).size,all.length)
assert.equal(new Set(all.map(s=>s.p)).size,all.length)
for(const s of all)assert(s.p.every(Number.isFinite))
for(const r of plots)for(cat=-1;cat<kinds.length;cat++)for(year=0;year<5;year++){
 let [n,add,drop]=stats(r,year);assert.equal(n,stats(r,year-1)[0]+add-drop)
}
assert.equal(historyOf(demo,4).length,3)
assert.equal(demo.h[4],null)
assert.equal(demo.rent,15200)
assert.deepEqual(kinds,tradeTypes.slice(0,-1).map(t=>t[0]))
for(const list of [names,units,shares,signs])assert.equal(list.length,kinds.length)
assert.equal(new Set(names.flat()).size,kinds.length*8)
for(const r of plots)for(let t=0;t<5;t++)for(let k=0;k<kinds.length;k++)assert(r.some(s=>s.h[t]?.type===k))
let checked=0
for(store of all)for(let k=0;k<kinds.length;k++)for(let b=0;b<4;b++)for(let w=0;w<3;w++){
 form=[k,b,w];let {threshold,month,margin,cash}=calc();assert.equal(cash,budgets[b]-setup[k]-store.rent*2)
 assert((threshold-1)*days*margin<month&&threshold*days*margin>=month)
 checked++
}
console.log(checked,'budget / staff / business cases passed')
`;
new Function("assert", "ROOFS", model + verify)(assert, JSON.parse(fs.readFileSync("sites.json")));
const raw = fs.readFileSync("model.bin");
assert.equal(raw.length % 22, 0);
console.log(raw.length / 22, "triangles");
const html = fs.readFileSync("dist/index.html", "utf8");
assert(!/MODEL_BYTES|ROOFS|THEJS|THESTYLE/.test(html));
assert(html.includes("OpenStreetMap"));
assert(!html.includes("<script src"));
// street-tests.cjs ends the process, so the asynchronous AI checks run first in their own.
require("node:child_process").execFileSync(process.execPath,["ai-diagnosis.test.cjs"],{stdio:"inherit"});
require("./street-tests.cjs");
