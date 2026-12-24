const fs=require('fs'),assert=require('assert/strict');
const app=fs.readFileSync("dist/index.html","utf8").split("<script>")[1].split("</script>")[0];
const noop=()=>{};
let frameData;
const pen=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),w,h}),putImageData:img=>frameData=img},{get:(t,k)=>t[k]||noop});
const dom={},listeners={};
function make(id){
  return {hidden:['#map','#time','#skip','#story'].includes(id),getContext:k=>k==="2d"?pen:null,dataset:{},offsetHeight:44,offsetWidth:130,clientWidth:1080,clientHeight:648,offsetTop:0,
    style:{setProperty:noop},addEventListener:(k,f)=>listeners[id+k]=f,classList:{add:noop,remove:noop,toggle:noop},getBoundingClientRect:()=>({left:0,top:0,right:10,bottom:10}),setAttribute:noop,append:noop,remove:noop,focus:noop,blur:noop,close(){this.open=false},showModal(){this.open=true}};
}
globalThis.document=Object.assign(make("doc"),{querySelector:k=>dom[k]??=make(k),querySelectorAll:()=>[],createElement:()=>make("new"),body:make('body')});
Object.assign(globalThis,{addEventListener:noop,requestAnimationFrame:f=>{f(performance.now()+3000);return 0},cancelAnimationFrame:noop,innerWidth:1080,devicePixelRatio:1,matchMedia:()=>({matches:false})});
function click(a){listeners.docclick({target:{closest:()=>({dataset:{a},closest:()=>false})}})}
function snap(label){
 assert.ok(frameData.data.some(x=>x!==0));
 if(process.env.STREET_QA && label){
   const {w,h,data}=frameData, z=require("node:zlib");
   const U=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b};
   const block=(name,data)=>{let b=Buffer.concat([Buffer.from(name),data]);return Buffer.concat([U(data.length),b,U(z.crc32(b))])};
   const pixels=Buffer.alloc((w*3+1)*h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const j=(w*y+x)*4,i=(w*3+1)*y+1+x*3;
     for(let k=0;k<3;k++)pixels[i+k]=data[j+3]?data[j+k]:[235,233,222][k];
   }
   fs.writeFileSync(process.env.STREET_QA+"/"+label+".png",Buffer.concat([Buffer.from("89504e470d0a1a0a","hex"),block("IHDR",Buffer.concat([U(w),U(h),Buffer.from([8,2,0,0,0])])),block("IDAT",z.deflateSync(pixels)),block("IEND",Buffer.alloc(0))]));
 }

}
function tests(){
assert.equal(M.hidden,true);assert.equal(source,undefined);
assert.equal(findSites("深圳市南山区 科技园·037号铺")[0].s.id,2036);
assert.equal(findSites("巷子咖啡")[0].t,3);
assert.equal(findSites("不存在的铺位").length,0);
assert.equal(findSites("科技园 37").length,1);
assert.equal(findSites("037").length,8);
click('visit:2036:4');
assert.equal(M.hidden,false);assert.ok(marks.has(demo));assert.ok(marks.size<=4);assert.ok($("#time").hidden);
snap("first");
assert.equal(topAt.size,roofs.length-1);let camera={...view};
const colors=new Set();
assert.ok(miniature(focused).every(Number.isFinite));
assert.equal(renderedSite,focused);
assert.ok(highlighted.size>0);
assert.deepEqual(view,homeCam());
assert.equal($("#pointer").hidden,false);
assert.equal($("#storeHit").hidden,false);
assert.equal(new Set(localContext.map(o=>o.kind)).size,4);
assert.equal(localContext.some(o=>/加油站|消防站|信息枢纽/.test(o.name)),false);
assert.ok(localContext.some(o=>o.kind===3&&o.name==="科苑站"));
console.log("Context counts",kindsOfPlace.map((k,i)=>[k.name,localContext.filter(o=>o.kind===i).length]));
click("around");assert.ok(D.open);click("context:3");assert.equal(contextFilter,3);
click("context:-2");assert.equal(contextMarks.size,0);
click("around");click("context:-1");click("close");
click("left");click("minus");assert.notDeepEqual(view,camera);
click("fit");assert.deepEqual(view,camera);
click('timeline');for(let i=0;i<5;i++){click('year:'+i);assert.deepEqual(view,camera);assert.equal(focused,demo);assert.ok(marks.has(demo));assert.equal(paintYear,i);colors.add(shopInk(focused)+Number(!focused.h[i]));
assert.equal(renderedSite,focused);assert.ok(m.every(Number.isFinite));snap("shop"+i);
}
assert.equal(colors.size,5);
click("year:1");assert.ok($("#compare").innerHTML.includes("2026"));
click("peek:2036");assert.ok(D.open);click("save");click("history:2");assert.equal(year,2);click("start");click("option:0:1");click("step:1");click("step:2");click("result");assert.ok(D.innerHTML.includes("47 杯"));click("game");click("trial:2");click("walk");
click("next");assert.notEqual(focused,demo);click("prev");assert.equal(focused,demo);click("filters");for(const list of [shopInks,lines,memories])assert.equal(list.length,kinds.length);
for(let k=0;k<kinds.length;k++){
 assert.ok(icons["c"+k]);click("filters");click("cat:"+k);assert.ok(what(focused,year));
 assert.equal(tally(all,year)[k],stats(all,year)[0]);
}
click("stats");assert.ok(kinds.every(k=>D.innerHTML.includes(k)));click("total");click("home");assert.equal(M.hidden,true);click("saved");click("savedshop:2036");click("walk");
for(const r of [7,4,3,6,5,1,0]){
 click("area:"+r);assert.equal(region,r);assert.ok(marks.has(focused));snap("area"+r)
}
innerWidth=390;canvas.clientWidth=390;canvas.clientHeight=844;
click('visit:2036:4');assert.ok(marks.size<=3);assert.ok(marks.has(demo));snap("mobile");
assert.equal($("#storeHit").hidden,false);
click("current");assert.ok(D.open);click("close");
const before=view.x;
globalThis.requestAnimationFrame=()=>1;
click("visit:4003:4");assert.equal($("#skip").hidden,false);click("skip");assert.equal($("#skip").hidden,true);
assert.equal(view.x,focused.p[0]);assert.notEqual(view.x,before);
console.log("UI state, search, navigation, year, save and simulation passed");
}
try{new Function("assert","click","snap",app.slice(0,app.lastIndexOf('})();'))+"("+tests.toString()+")()})();")(assert,click,snap)}
catch(e){console.error(e.stack.slice(0,750));process.exitCode=1}
// The live street keeps a clock running, which would hold the process open.
process.exit(process.exitCode||0);
