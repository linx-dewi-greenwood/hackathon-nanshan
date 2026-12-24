// The street around the current address. A handful of nearby units become
// small kiosks with their own state. Everything here is simulated, lives under
// its own key and never edits the five-year archive or the player's ledger.
const worldKey="nanshan.world.v1", prefsKey="nanshan.world.prefs.v1";
const prefs={danmaku:true,density:1,calm:false,motion:true,open:null,box:null};
let worldDirty=false;
const standList=[];                               // {s,at,face,part,mesh,anim}
const tenancy=new Map();                          // Live record of neighbours, by site id.
const motionOn=()=>prefs.motion&&!reducedMotion();
const standCap=()=>gl&&!tiny()?8:5, standReach=128;
// The year bar, the guided tour and older years show the archive only.
const historic=()=>!venture&&(year!==4||touring||!$("#time").hidden);
const keepsakeOpen=()=>D.open&&!!D.querySelector(".keepsake");
const nostalgic=()=>historic()||!!venture?.closed||keepsakeOpen();
const filming=()=>forecast?.phase==="film";
const onStreet=()=>!M.hidden&&!!focused&&!scouting&&!document.hidden;

// ---- Which units are shown ----------------------------------------------
let standKey="";
function clearOfHero(x,y,[hx,hy]){
  // The enlarged shop stands on a plaza of about 62 by 48 m.
  const dx=x-hx,dy=y-hy+3.5,over=Math.max(Math.abs(dx)/42,Math.abs(dy)/36);
  return over>=1||!over?[x,y]:[hx+dx/over,hy-3.5+dy/over];
}
function chooseStands(){
  const [hx,hy]=focused.p,out=[],locked=venture?ledgerSites(venture,focused):new Map();
  const near=all.filter(s=>s!==focused&&!businesses.has(s.id)&&Math.hypot(s.p[0]-hx,s.p[1]-hy)<standReach)
    .sort((a,b)=>locked.has(b.id)-locked.has(a.id)||distance(a,hx,hy)-distance(b,hx,hy));
  for(const s of near){
    const at=clearOfHero(s.p[0],s.p[1],focused.p);
    if(out.some(o=>Math.hypot(o.at[0]-at[0],o.at[1]-at[1])<28))continue;
    out.push({s,at});
    if(out.length===standCap())break;
  }
  return out;
}
// Returns true when the cutaway around the kiosks has to be rebuilt.
function updateStands(){
  const key=focused.id+":"+(venture?venture.k+"/"+preview:"-")+":"+standCap()+":"+businesses.size;
  if(key===standKey)return false;
  standKey=key;
  const next=chooseStands(),same=(a,b)=>a.s===b.s;
  if(next.length===standList.length&&next.every((n,i)=>same(n,standList[i])))return false;
  const touched=[...next.filter(n=>!standList.some(o=>same(n,o))),...standList.filter(o=>!next.some(n=>same(n,o)))];
  for(const tile of tiles.values())if(touched.some(({at:[x,y]})=>x>tile.l-45&&x<tile.r+45&&y>tile.t-45&&y<tile.b+45))tile.part=null;
  const kept=next.map(n=>standList.find(o=>same(n,o))||n);
  for(const o of standList)if(!kept.includes(o))dropMesh(o);
  standList.splice(0,standList.length,...kept);
  resetCrowd();
  return true;
}
// Where a label should point: the kiosk if there is one, else the building.
function spotOf(s,z){
  const o=standList.find(o=>o.s===s);
  return o?[...o.at,11]:[s.p[0],s.p[1],z];
}
function dropMesh(o){
  if(!o.mesh)return;
  scene.remove(o.mesh);o.mesh.geometry.dispose();o.mesh=null;
}
// Lower or remove buildings that would hide a kiosk.
function roomFor(owner,h){
  if(!standList.length)return h;
  const [l,t,r,b]=footprints.get(owner);
  for(const {s,at:[x,y]} of standList){
    if(s.p===owner)return 0;
    const gap=Math.hypot(Math.max(0,l-x,x-r),Math.max(0,t-y,y-b));
    if(gap<8)return 0;
    if(gap<34)h=Math.min(h,.6+(gap-8)*.62);
  }
  return h;
}

// ---- State of each unit --------------------------------------------------
const archiveFace=(s,t)=>{
  const o=s.h[t],last=historyOf(s,t).at(-1);
  return o?{name:o.name,k:o.type,state:"open"}:{name:last?.name||"",k:last?.type??null,state:"vacant"};
};
function faceOf(s){
  if(historic())return {...archiveFace(s,year),past:true};
  const p=venture;
  if(p&&!preview){
    const locked=rivalFace(p,focused,s.id);
    if(locked)return {...locked,ledger:true};
    // Same trade but outside the ledger's list: keep it as the archive says.
    const base=archiveFace(s,4);
    if(base.k!=null&&competes(p.k,base.k))return base;
    const rec=tenancy.get(s.id);
    return rec&&!competes(p.k,rec.k)?recordFace(rec):base;
  }
  const rec=tenancy.get(s.id);
  return rec?recordFace(rec):archiveFace(s,4);
}
const recordFace=r=>({name:r.name,k:r.k,state:r.state==="ok"?"open":r.state,price:Math.round(tradeTypes[r.k][3]*(r.state==="promo"?r.cut:1)),old:r.old,live:true});
const faceKey=f=>[f.name,f.k,f.state,f.price].join("|");
const trades=f=>["open","new","hot","promo","broke"].includes(f.state);
// What a street label should say for a unit whose tenant changed live.
function liveShop(s){
  if(historic()||s===focused)return null;
  const o=standList.find(o=>o.s===s);
  if(!o?.face||o.face.past)return null;
  const f=o.face;
  if(!f.live&&!f.ledger)return null;
  return {name:f.name,type:f.k,open:trades(f),word:{new:"刚开张",hot:"排队中",promo:"促销 ¥"+f.price,broke:"快撑不住",lease:"旺铺转让",vacant:"空置"}[f.state]||"在营"};
}
function refreshStands(animated=false){
  if(!onStreet()||flatView())return;
  let changed=false;
  for(const o of standList){
    const face=faceOf(o.s),key=faceKey(face);
    if(o.key===key)continue;
    const was=o.face;o.face=face;o.key=key;changed=true;
    const move=animated&&was&&!was.past&&!face.past&&lively()&&!filming();
    if(move){
      const swap=trades(face)&&was.name!==face.name;
      o.anim={kind:swap?(was.state==="vacant"&&!was.name?"arrive":was.state==="lease"?"takeover":"arrive"):trades(was)&&!trades(face)?"shut":"glow",t:0,was};
    }else o.anim=null;
    buildStand(o);
  }
  if(changed&&animated&&!frame)sceneMoves()?layout():draw();
}

// ---- Kiosk model ---------------------------------------------------------
function brush(X,Y,k,out){
  const face=(a,b,c,rgb)=>out.push(2*(X+a[0]*k),2*(Y+a[1]*k),2*a[2]*k,2*(X+b[0]*k),2*(Y+b[1]*k),2*b[2]*k,2*(X+c[0]*k),2*(Y+c[1]*k),2*c[2]*k,(rgb>>16)|((rgb>>8&255)<<8),rgb&255);
  const quad=(a,b,c,d,rgb)=>{face(a,b,c,rgb);face(c,d,a,rgb)};
  const box=(x,y,z,u,v,h,rgb)=>{
    const p=[[x,y],[u,y],[u,v],[x,v]];
    quad(...p.map(q=>[...q,h]),tint(rgb,1.08));
    for(let j=0;j<4;j++){const a=p[j],b=p[(j+1)%4];quad([...a,z],[...b,z],[...b,h],[...a,h],tint(rgb,[1,.76,.8,.9][j]))}
  };
  return {face,quad,box};
}
const standScale=.66;
// down 0 open to 1 shuttered, lamp 0 to 1, lift raises the shell, sign raises
// only the board. Heights use the same proportions as the large shop.
function kiosk(at,f,{down=trades(f)?0:1,lamp=trades(f)?1:0,lift=0,sign=0}={}){
  const out=[],{quad,box}=brush(at[0],at[1],standScale,out);
  const ink=f.k==null?0x8d8a7c:shopInks[f.k],tone=trades(f)?ink:tint(ink,.78),wood=0x69432e;
  const mix=(a,b,t)=>[16,8,0].reduce((n,s)=>n|(Math.round((a>>s&255)*(1-t)+(b>>s&255)*t)<<s),0);
  quad([-15,-15,.5],[15,-15,.5],[15,11,.5],[-15,11,.5],0xe7dfcb);
  quad([-15.6,-15.6,.45],[15.6,-15.6,.45],[15.6,11.6,.45],[-15.6,11.6,.45],0xcfc8b2);
  for(let x=-10;x<15;x+=5)quad([x,-15,.53],[x+.12,-15,.53],[x+.12,11,.53],[x,11,.53],0xd6cdb7);
  const z=n=>n+lift;
  quad([-11,-7,.55],[17,-7,.55],[17,11,.55],[-11,11,.55],0xc3bba4);
  box(-11,-6,z(.6),11,8.6,z(12),trades(f)?0xffe6b8:0xe3d8c0);
  box(-11.2,-6.2,z(.6),11.2,8.8,z(1.6),wood);
  box(-9.6,-6.5,z(1),9.6,-6.1,z(8.6),0x2c3a35);
  const low=8.6-7.4*down;
  if(down<1){
    const glow=mix(0x59665a,0xffc36c,lamp),top=mix(0x66705f,0xffdf96,lamp);
    for(let i=0;i<4;i++){
      const x=-9.3+i*4.72;
      box(x,-6.7,z(3.4),x+4.3,-6.5,z(8.3),glow);
      box(x,-6.78,z(6.9),x+4.3,-6.7,z(8.3),top);
    }
    box(-9.4,-7.3,z(1),1.6,-6.8,z(3.6),0xb37042);
    box(-9.6,-7.5,z(3.6),1.8,-6.8,z(3.95),wood);
  }
  if(down>0){
    box(-9.6,-7.62,z(low),9.6,-7.52,z(8.6),0x83877c);
    for(let h=low+.3;h<8.3;h+=.95)box(-9.5,-7.7,z(h),9.5,-7.62,z(h+.3),0x9d9e8f);
  }
  if(f.state==="lease")box(-4.6,-7.95,z(2.6),4.6,-7.75,z(6.2),0xf6ead0);
  const b=n=>z(n)+sign;
  box(-11.4,-6.9,b(8.9),11.4,8.9,b(9.5),wood);
  box(-11.2,-7,b(9.5),11.2,-6.2,b(13),mix(tint(tone,.62),tone,.35+.65*lamp));
  if(sign<.1)for(let i=0;i<10;i++){
    const x=-11.4+i*2.28,c=i%2?0xffefd0:tone;
    quad([x,-7,z(9.2)],[x+2.28,-7,z(9.2)],[x+2.28,-10,z(7.6)],[x,-10,z(7.6)],c);
    quad([x,-10,z(7.6)],[x+2.28,-10,z(7.6)],[x+2.28,-10,z(6.95)],[x,-10,z(6.95)],tint(c,.87));
  }
  box(-11,-6.2,z(12),11,8.6,z(12.7),0xefe6d2);
  const eave=[[-11.8,-7,12.7],[11.8,-7,12.7],[11.8,9.4,12.7],[-11.8,9.4,12.7]].map(p=>[p[0],p[1],z(p[2])]),
    ridge=[[-7,.6,15.6],[7,.6,15.6],[7,1.8,15.6],[-7,1.8,15.6]].map(p=>[p[0],p[1],z(p[2])]);
  for(let j=0;j<4;j++)quad(eave[j],eave[(j+1)%4],ridge[(j+1)%4],ridge[j],[0xb8674a,0x8d4a37,0xaa5b40,0xc97553][j]);
  quad(...ridge,0xc97553);
  for(const x of [-13.2,13.2]){box(x-.9,-9,.5,x+.9,-7.2,2.1,0xa55539);box(x-1.2,-9.3,2.1,x+1.2,-6.9,4.4,trades(f)?0x7a9c62:0x9a9a78)}
  if(f.state==="new"&&!lift){
    // Flower stands and bunting for the opening days.
    for(const x of [-12.6,-10,10,12.6]){
      box(x-.15,-11.6,.5,x+.15,-11.3,4.6,0x8d6a44);
      for(const [dx,h,c] of [[-.8,4.4,0xd9574a],[.3,5,0xf0b64a],[-.2,3.6,0xe88a9a]])box(x+dx-.6,-12.1,h,x+dx+.7,-10.9,h+1.2,c);
    }
    for(let i=0;i<9;i++){const x=-10.4+i*2.6;quad([x-.7,-11,8.3],[x+.7,-11,8.3],[x,-11,6.9],[x,-11,6.9],[0xd9574a,0xf0b64a,0x3f7a66][i%3])}
  }
  if(f.state==="promo"){
    box(9,-13.4,.5,13,-12.8,6,0xb23a26);box(9.4,-13.5,1.4,12.6,-13.4,5.4,0xffe9b4);
  }
  return new Float32Array(out);
}
function buildStand(o,look){
  o.part=kiosk(o.at,o.face,look);
  if(!gl||!renderer)return;
  const xyz=meshOf(o.part);
  dropMesh(o);o.mesh=xyz;scene.add(xyz);
}
const bounce=k=>{const u=k-1;return 1+2.2*u*u*u+1.2*u*u};
// Advance opening, closing and take-over sequences. Returns true on change.
function stepStands(dt){
  let changed=false;
  for(const o of standList){
    if(!o.part)buildStand(o);
    const a=o.anim;
    if(!a){
      // A failing sign dips twice every few seconds. Never a rapid flash.
      if(o.face?.state==="broke"&&motionOn()){
        o.clock=(o.clock||rand(o.s.id)*5000)+dt;
        const at=o.clock%6400,dim=at<260||at>900&&at<1100;
        if(dim!==!!o.dim){o.dim=dim;buildStand(o,{lamp:dim?.12:.62});changed=true}
      }
      continue;
    }
    a.t+=dt;changed=true;
    if(a.kind==="arrive"){
      const k=Math.min(1,a.t/900),lamp=Math.min(1,Math.max(0,(a.t-1000)/420));
      buildStand(o,{lift:52*(1-bounce(k)),lamp,down:0});
      if(a.t>1420)o.anim=null;
    }else if(a.kind==="takeover"){
      // Old board up and away, new board down, then lights.
      if(a.t<700){const f=o.face;o.face=a.was;buildStand(o,{sign:26*Math.pow(a.t/700,2),down:1,lamp:0});o.face=f}
      else buildStand(o,{sign:26*(1-bounce(Math.min(1,(a.t-700)/750))),down:1-Math.min(1,Math.max(0,(a.t-1450)/500)),lamp:Math.min(1,Math.max(0,(a.t-1750)/400))});
      if(a.t>2150)o.anim=null;
    }else if(a.kind==="shut"){
      const k=Math.min(1,a.t/1100);
      buildStand(o,{down:k*k,lamp:1-k});
      if(k===1)o.anim=null;
    }else if(a.t>500)o.anim=null;
    if(!o.anim){buildStand(o);layout()}
  }
  return changed;
}
// Lettering and price tags, drawn with the same projection as the fascia.
function standSigns(boxes=[]){
  if(Math.cos(view.a)<.32||Math.cos(view.t)<.28||unit<3.6)return;
  for(const o of standList){
    const f=o.face;
    if(!f||o.anim)continue;
    const [X,Y]=o.at,k=unit*standScale/12;
    const put=(x,y,z,draw)=>{
      const [a,b]=project(X+x*standScale,Y+y*standScale,z*standScale);
      if(a<-60||a>W+60||b<20||b>H+30)return;
      pen.save();pen.transform(ca*k,sa*st*k,0,ct*k,a,b);pen.textAlign="center";pen.textBaseline="middle";draw();pen.restore();
    };
    put(0,-7.05,11.25,()=>{
      pen.fillStyle=trades(f)?"#fff3d2":"#cdbd9d";pen.globalAlpha=f.state==="broke"?.72:1;
      pen.font='900 31px "Microsoft YaHei",sans-serif';pen.fillText(Array.from(f.name||"待租").join(" "),0,0,232);
    });
    if(f.state==="lease")put(0,-8,4.4,()=>{pen.fillStyle="#9f3322";pen.font='900 22px "Microsoft YaHei",sans-serif';pen.fillText("旺铺转让",0,0)});
    if(["promo","new","lease","hot"].includes(f.state)){
      const text={promo:"¥"+f.price+" 促销",new:"新店开张",lease:"旺铺转让",hot:"排队中"}[f.state],[a,b]=project(X,Y-7*standScale,17.6*standScale);
      pen.save();pen.font='700 13px "Microsoft YaHei",sans-serif';
      const w=pen.measureText?.(text)?.width+18||80,l=a-w/2,t=b-24;
      if(l>4&&l+w<W-4&&t>8&&t<H-30&&!boxes.some(([x,y,u,v])=>l+w>x&&l<u&&t+22>y&&t<v)){
        pen.fillStyle={promo:"#b0402b",new:"#2d5d4f",lease:"#6f6a5c",hot:"#a8691f"}[f.state];
        pen.beginPath();if(pen.roundRect)pen.roundRect(l,t,w,22,11);else pen.rect(l,t,w,22);pen.fill();
        pen.beginPath();pen.moveTo(a-5,t+21);pen.lineTo(a,t+28);pen.lineTo(a+5,t+21);pen.fill();
        pen.fillStyle="#fff6e0";pen.textAlign="center";pen.textBaseline="middle";pen.fillText(text,a,t+11.5);
        boxes.push([l-3,t-3,l+w+3,t+28]);
      }
      pen.restore();
    }
  }
}

// ---- Neighbours that run by themselves -----------------------------------
// One tick is a simulated week. Weekly results use the same location model as
// the planner, plus noise. Rivals in the player's ledger are left out.
function openRecord(s,{name,k},cash){
  const e=evaluate(s,{...newPlan(s,k,250000),price:tradeTypes[k][3]});
  const rec={id:s.id,name,k,state:"ok",cash:cash??Math.round(e.fixed*(.6+2.6*Math.random())),week:Math.round(e.net*6),fixed:Math.round(e.fixed/26*6),since:0,cut:1};
  tenancy.set(s.id,rec);rec.owner=ownerFor(s.id,name,k).id;
  if(tenancy.size>120)tenancy.delete([...tenancy.keys()].find(id=>!standList.some(o=>o.s.id===id)));
  worldDirty=true;return rec;
}
function freeStands(){
  const p=venture;
  return standList.filter(o=>!o.anim&&!(p&&(ledgerSites(p,focused).has(o.s.id)||competes(p.k,archiveFace(o.s,4).k))));
}
function stepNeighbours(dice=Math.random){
  const out=[],free=freeStands();
  if(!free.length)return out;
  const p=venture,news=(rec,kind,data={})=>out.push({kind,scope:"world",site:rec.id,shop:rec.name,k:rec.k,shopKind:tradeTypes[rec.k][0],d:Math.round(distance(byId(rec.id),...focused.p)),...data});
  for(const {s} of free){
    let rec=tenancy.get(s.id);
    if(!rec){
      const o=s.h[4];
      if(o)rec=openRecord(s,{name:o.name,k:o.type});
      else if(dice()<.16&&!out.length){
        let k=Math.floor(dice()*names.length);while(p&&competes(p.k,k))k=(k+5)%names.length;
        rec=openRecord(s,{name:names[k][Math.floor(dice()*8)],k});rec.state="new";news(rec,"open");
      }
      continue;
    }
    rec.since++;
    const owner=ownerFor(rec.id,rec.name,rec.k);
    if(rec.state==="lease"){
      if(rec.since>3&&dice()<.3&&!out.length){
        // The next tenant is a different trade with a different owner.
        let k=(rec.k+1+Math.floor(dice()*(names.length-1)))%names.length;while(p&&competes(p.k,k))k=(k+5)%names.length;
        const old=rec.name,list=names[k].filter(n=>n!==old);
        rec=openRecord(s,{name:list[Math.floor(dice()*list.length)],k});rec.state="new";rec.old=old;news(rec,"takeover",{old});
      }
      continue;
    }
    rec.cash+=Math.round(rec.week*(.55+.9*dice())-rec.fixed*.55*dice()*(rec.state==="promo"?1.2:1));
    if(out.length)continue;                       // One headline a week is enough.
    if(rec.cash<0){rec.state="lease";rec.since=0;if(owner.state!=="shut")setState(owner,"shut");news(rec,"close",{days:rec.since})}
    else if(rec.state==="new"&&rec.since>2){rec.state="ok";if(owner.state==="new")setState(owner,"ok")}
    else if(rec.state==="promo"&&rec.since>2){rec.state="ok";rec.since=0;news(rec,"promoEnd")}
    else if(rec.cash<rec.fixed*1.2&&rec.state!=="broke"){rec.state="broke";rec.since=0;setState(owner,"broke");news(rec,"broke")}
    else if(rec.state==="broke"&&rec.cash>rec.fixed*3){rec.state="ok";setState(owner,"low")}
    else if(rec.state==="hot"&&rec.since>3){rec.state="ok";setState(owner,"ok")}
    else if(rec.state==="ok"&&rec.since>2){
      const roll=dice();
      if(roll<.1){rec.state="promo";rec.cut=[.72,.8,.88][Math.floor(dice()*3)];rec.since=0;news(rec,"promo",{price:recordFace(rec).price})}
      else if(roll<.16&&rec.week>0){rec.state="hot";rec.since=0;setState(owner,"hot");news(rec,"hot")}
    }
  }
  worldDirty=true;
  return out;
}
// Closing brings the owner a history. Losing an address does not erase them.
function takeAddress(id){
  if(tenancy.delete(id))worldDirty=true;
  const a=agents.find(b=>b.site===id);if(a)a.site=null;
}
function liveNote(s){
  const f=liveShop(s);
  return f?.name?notice("街区动态","在模拟街区里，这间铺眼下是「"+safe(f.name)+"」，"+f.word+"。属于虚拟经营变化，不写入五年档案。"):"";
}

// ---- One clock for everything --------------------------------------------
let beat=null,beatAt=0,weekLeft=5000,lifeLeft=16000;
function heartbeat(){
  const now=performance.now(),dt=Math.min(1500,now-beatAt);beatAt=now;
  if(document.hidden)return;
  // Business talk does not follow the reader into the past, or into a farewell.
  const old=nostalgic();
  if(old!==heartbeat.old){heartbeat.old=old;chatState.queue.length=0;chatState.now=null;clearDanmaku()}
  const live=onStreet()&&!filming();
  stepHeat(dt,now);
  if(live&&!old&&!D.open&&!destination&&!opening){
    refreshStands(true);
    weekLeft-=dt;
    if(weekLeft<=0){weekLeft=[11500,9000,8000][heat.level];stepNeighbours().forEach(publish)}
    lifeLeft-=dt;
    if(lifeLeft<=0){lifeLeft=26000+Math.random()*14000;const l=stepLife();if(l)chatLife(l)}
  }else if(live)refreshStands();
  stepChat(dt);stepDanmaku(dt);
  runScene();
  if(worldDirty&&now-saveWorld.at>12000)saveWorld();
}
function startWorld(){
  clearInterval(beat);beat=null;
  if(document.hidden){clearDanmaku();saveWorld();return}
  beatAt=performance.now();beat=setInterval(heartbeat,250);
}
// Moving parts share one animation frame loop, which stops when nothing on
// screen can move. The software renderer adapts its pace to what a frame costs.
let frameCost=0;
const lively=()=>motionOn()&&(!!gl||frameCost<170);
function sceneMoves(){
  return onStreet()&&!filming()&&!D.open&&!destination&&lively();
}
function runScene(){
  if(guestFrame||!sceneMoves())return;
  let prev=performance.now();
  function next(time){
    guestFrame=0;
    if(!sceneMoves())return;
    guestFrame=requestAnimationFrame(next);
    const gap=gl?30:Math.max(220,frameCost*4),dt=time-prev;
    if(dt<gap||frame||opening||shutter<1)return;
    prev=time;
    const step=Math.min(200,dt);
    guestTime+=step;moveGuests(guestTime);
    stepStands(step);stepCrowd(step/1000);
    const t=performance.now();
    if(gl)renderer.render(scene,cam);
    else{redraw(()=>{});requestAnimationFrame(()=>{frameCost=frameCost*.7+(performance.now()-t)*.3})}
  }
  guestFrame=requestAnimationFrame(next);
}
// Both renderers draw these after the district.
const extraParts=()=>flatView()||!standList.length?[]:[...standList.map(o=>o.part).filter(Boolean),...(crowdPart()?[crowdPart()]:[])];
function showExtras(on){
  for(const o of standList)if(o.mesh)o.mesh.visible=on;
  if(crowdMesh)crowdMesh.visible=on;
}

// ---- Storage --------------------------------------------------------------
function saveWorld(){
  saveWorld.at=performance.now();worldDirty=false;
  const people=agents.map(a=>[a.id,a.state,a.shop,a.k,a.role,a.nick,a.site,a.history.slice(-8)]);
  const shops=[...tenancy.values()].slice(-120).map(r=>[r.id,r.name,r.k,r.state,r.cash,r.week,r.fixed,r.since,r.cut]);
  try{localStorage.setItem(worldKey,JSON.stringify({v:1,people,shops,chat:chatLog.slice(-60)}))}catch{}
}
saveWorld.at=0;
function savePrefs(){try{localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch{}}
function loadWorld(){
  try{
    const q=JSON.parse(localStorage.getItem(prefsKey)||"{}")||{};
    for(const k of ["danmaku","calm","motion"])if(typeof q[k]==="boolean")prefs[k]=q[k];
    if([0,1,2].includes(q.density))prefs.density=q.density;
    if(typeof q.open==="boolean")prefs.open=q.open;
    if(Array.isArray(q.box)&&q.box.length===4&&q.box.every(Number.isFinite))prefs.box=q.box;
  }catch{}
  try{
    const w=JSON.parse(localStorage.getItem(worldKey)||"null");
    if(w?.v!==1)return;
    const text=(t,n)=>typeof t==="string"&&t.length<=n;
    for(const [id,state,shop,k,role,nick,site,history] of Array.isArray(w.people)?w.people:[]){
      const a=agentById.get(id);
      if(!a||!moodWord[state]&&state!=="-"||!roleName[role]||!text(nick,24)||!Number.isInteger(k)||k>=names.length)continue;
      if(!text(shop,16)&&shop!==null||trading({state,shop})&&!shop)continue;
      Object.assign(a,{state,shop,k,role,nick,site:Number.isInteger(site)?site:null,history:Array.isArray(history)?history.filter(h=>text(h,60)).slice(-12):[]});
    }
    for(const [id,name,k,state,cash,week,fixed,since,cut] of Array.isArray(w.shops)?w.shops:[]){
      if(!Number.isInteger(id)||!plots[Math.floor(id/1000)]?.[id%1000]||!text(name,16)||!names[k]||!["ok","new","hot","promo","broke","lease"].includes(state)||![cash,week,fixed,since,cut].every(Number.isFinite)||businesses.has(id))continue;
      tenancy.set(id,{id,name,k,state,cash,week,fixed,since,cut});
    }
    restoreChat(w.chat);
  }catch{}
}
