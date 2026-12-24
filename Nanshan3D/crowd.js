// People on the street. They follow distance fields over a 2 m grid, so nobody
// walks through a building, and they move by speed and time, so nobody jumps.
// Who they visit follows the ledger's diversion rate when the player trades.
const cellSize=2, gridSide=112, crowdMax=()=>gl?(tiny()?24:42):8;
let grid=null, gridWait=0, crowdPartData=null, crowdMesh=null, spawnLeft=0;
const people=[];
let turnedAway=0;                                // People who changed their mind, for tests and the debug line.
function resetCrowd(){grid=null;people.length=0;gridWait=250;if(crowdPartData)crowdPartData.fill(0);syncCrowd()}
const gridCell=(x,y)=>{
  const i=Math.floor((x-grid.x)/cellSize),j=Math.floor((y-grid.y)/cellSize);
  return i<0||j<0||i>=gridSide||j>=gridSide?-1:j*gridSide+i;
};
const gridMid=c=>[grid.x+(c%gridSide+.5)*cellSize,grid.y+(Math.floor(c/gridSide)+.5)*cellSize];
function buildGrid(){
  const n=gridSide*gridSide,[fx0,fy0]=focused.p,half=gridSide*cellSize/2;
  grid={x:fx0-half,y:fy0-half,cost:new Float32Array(n).fill(1.8),fields:new Map(),exits:[],doors:new Map()};
  const eachCell=(l,t,r,b,f)=>{
    const i0=Math.max(0,Math.floor((l-grid.x)/cellSize)),i1=Math.min(gridSide-1,Math.floor((r-grid.x)/cellSize)),
      j0=Math.max(0,Math.floor((t-grid.y)/cellSize)),j1=Math.min(gridSide-1,Math.floor((b-grid.y)/cellSize));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)f(j*gridSide+i,grid.x+(i+.5)*cellSize,grid.y+(j+.5)*cellSize);
  };
  // Pavements are cheap to walk, carriageways are crossed only when needed.
  for(const [ax,ay,bx,by,r] of roads){
    const reach=Math.min(12,r*.52)+2.5;
    if(Math.max(ax,bx)+reach<grid.x||Math.min(ax,bx)-reach>grid.x+2*half||Math.max(ay,by)+reach<grid.y||Math.min(ay,by)-reach>grid.y+2*half)continue;
    const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy;
    if(L2<1)continue;
    eachCell(Math.min(ax,bx)-reach,Math.min(ay,by)-reach,Math.max(ax,bx)+reach,Math.max(ay,by)+reach,(c,x,y)=>{
      const t=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/L2)),gap=Math.hypot(x-ax-t*dx,y-ay-t*dy);
      if(gap<reach-2.6)grid.cost[c]=3.4;else if(gap<reach+.6&&grid.cost[c]<3)grid.cost[c]=1;
    });
  }
  // Roof triangles of whatever is actually drawn, with 1 m clearance.
  const raw=source,seen=new Map();
  for(const tile of tiles.values()){
    if(tile.r<grid.x||tile.l>grid.x+2*half||tile.b<grid.y||tile.t>grid.y+2*half)continue;
    for(const i of tile.ids){
      if(i<layers.Buildings||i>=layers["China Resources Tower"])continue;
      const j=i*11;
      if(raw[j+2]!==raw[j+5]||raw[j+2]!==raw[j+8])continue;
      const owner=groundOwners.get(i);
      if(!seen.has(owner))seen.set(owner,builtHeight(owner));
      if(!(seen.get(owner)>.45))continue;
      const p=[[raw[j]/2,raw[j+1]/2],[raw[j+3]/2,raw[j+4]/2],[raw[j+6]/2,raw[j+7]/2]];
      const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);
      eachCell(Math.min(...xs)-1.4,Math.min(...ys)-1.4,Math.max(...xs)+1.4,Math.max(...ys)+1.4,(c,x,y)=>{if(gapTo(p,x,y)<1.35)grid.cost[c]=0});
    }
  }
  const wall=(l,t,r,b)=>eachCell(l-.9,t-.9,r+.9,b+.9,c=>grid.cost[c]=0),clear=(l,t,r,b)=>eachCell(l,t,r,b,c=>{if(!grid.cost[c])grid.cost[c]=1.4});
  // The hero plaza: shell, planters, benches, lamps, pots.
  clear(fx0-30,fy0-27,fx0+30,fy0+20);
  for(const [l,t,r,b] of [[-13,-12.5,16,11],[-26.5,-20.5,-19.5,-13.5],[-27.5,.5,-20.5,7.5],[19.5,-17.5,26.5,-10.5],[19.5,4.5,26.5,11.5],[-17,-20.3,-8,-17.4],[8,-20.3,17,-17.4],[-18,-11,-13,9]])wall(fx0+l,fy0+t,fx0+r,fy0+b);
  for(const {at:[x,y]} of standList){
    clear(x-10,y-13,x+10,y+8);
    wall(x-7.8,y-7,x+7.8,y+6.2);
  }
  // Doors: where the queue starts, which way it grows, where people join it.
  const door=(id,x,y,slots,join,z)=>grid.doors.set(id,{id,x,y,slots,join,z,queue:[]});
  door("hero",fx0+2,fy0-14.1,Array.from({length:9},(_,i)=>[fx0+2-1.65*i,fy0-14.1]),[fx0-.5,fy0-17.4],1.38);
  for(const {s,at:[x,y]} of standList)door(s.id,x+1,y-8.6,Array.from({length:6},(_,i)=>[x+1-1.5*i,y-8.6]),[x-.5,y-11.2],.36);
  // Exits lie on reachable pavement near the edge, spread around the block.
  const home=fieldTo(gridCell(fx0-.5,fy0-17.4)),ring=[];
  for(let c=0;c<n;c++)if(grid.cost[c]===1&&home[c]<1e8){
    const [x,y]=gridMid(c),far=Math.hypot(x-fx0,y-fy0);
    if(far>84&&far<108)ring.push([rand(c*7+focused.id),c,x,y]);
  }
  if(!ring.length)for(let c=0;c<n;c++)if(grid.cost[c]&&home[c]<1e8){const [x,y]=gridMid(c),far=Math.hypot(x-fx0,y-fy0);if(far>70&&far<108)ring.push([rand(c*7+focused.id),c,x,y])}
  ring.sort((a,b)=>a[0]-b[0]);
  for(const [,c,x,y] of ring)if(grid.exits.length<6&&grid.exits.every(e=>Math.hypot(e.x-x,e.y-y)>34))grid.exits.push({id:"exit"+c,c,x,y});
}
function gapTo(p,x,y){
  let inside=true,sign=0,best=1e9;
  for(let i=0;i<3;i++){
    const [a,b]=p[i],[c,d]=p[(i+1)%3],dx=c-a,dy=d-b,cross=dx*(y-b)-dy*(x-a);
    if(cross){if(sign&&Math.sign(cross)!==sign)inside=false;sign=sign||Math.sign(cross)}
    const t=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
    best=Math.min(best,Math.hypot(x-a-t*dx,y-b-t*dy));
  }
  return inside?0:best;
}
// Dijkstra over the grid. Computed once per destination, on first use.
function fieldTo(target){
  if(grid.fields.has(target))return grid.fields.get(target);
  const n=gridSide*gridSide,dist=new Float32Array(n).fill(1e9),heap=[],keys=[];
  const push=(k,c)=>{let i=heap.length;heap.push(c);keys.push(k);while(i){const u=(i-1)>>1;if(keys[u]<=k)break;heap[i]=heap[u];keys[i]=keys[u];i=u}heap[i]=c;keys[i]=k};
  const pop=()=>{const c=heap[0],k=keys[0],lc=heap.pop(),lk=keys.pop();if(heap.length){let i=0;for(;;){let j=2*i+1;if(j>=heap.length)break;if(j+1<heap.length&&keys[j+1]<keys[j])j++;if(keys[j]>=lk)break;heap[i]=heap[j];keys[i]=keys[j];i=j}heap[i]=lc;keys[i]=lk}return [k,c]};
  if(target>=0&&grid.cost[target]){dist[target]=0;push(0,target)}
  while(heap.length){
    const [k,c]=pop();
    if(k>dist[c]+1e-3)continue;                   // Distances are stored in single precision.
    for(const [q,w] of around(c)){const d=k+w*(grid.cost[c]+grid.cost[q])/2;if(d<dist[q]-1e-3){dist[q]=d;push(d,q)}}
  }
  grid.fields.set(target,dist);return dist;
}
function around(c){
  const i=c%gridSide,j=Math.floor(c/gridSide),out=[],free=(a,b)=>a>=0&&b>=0&&a<gridSide&&b<gridSide&&grid.cost[b*gridSide+a]>0;
  const e=free(i+1,j),w=free(i-1,j),s=free(i,j+1),n=free(i,j-1);
  if(e)out.push([c+1,1]);if(w)out.push([c-1,1]);if(s)out.push([c+gridSide,1]);if(n)out.push([c-gridSide,1]);
  // Diagonal steps need both sides open, so corners are never cut.
  if(e&&s&&free(i+1,j+1))out.push([c+gridSide+1,1.414]);if(w&&s&&free(i-1,j+1))out.push([c+gridSide-1,1.414]);
  if(e&&n&&free(i+1,j-1))out.push([c-gridSide+1,1.414]);if(w&&n&&free(i-1,j-1))out.push([c-gridSide-1,1.414]);
  return out;
}
// ---- Who goes where -------------------------------------------------------
const exitToward=([x,y])=>grid.exits.reduce((a,b)=>Math.hypot(a.x-x,a.y-y)<=Math.hypot(b.x-x,b.y-y)?a:b);
function wishes(){
  const list=[],p=venture;
  if(p&&!preview){
    if(p.running&&!p.closed){
      const rivals=rivalsAt(p,focused,p.day),{share}=competition(1,rivals),sum=rivals.reduce((a,r)=>a+r.weight,0)||1;
      const load=p.last?Math.min(1.3,p.last.demand/Math.max(1,p.last.capacity)):.7;
      list.push(["hero",Math.max(.15,load)*share]);
      // Whoever the ledger sends away walks to that rival, or off in its direction.
      for(const r of rivals)list.push([grid.doors.has(r.id)?r.id:exitToward(byId(r.id).p),Math.max(.15,load)*(1-share)*r.weight/sum]);
    }
  }else if(!p&&focused.h[4])list.push(["hero",.55]);
  for(const o of standList)if(o.face&&trades(o.face)&&!list.some(l=>l[0]===o.s.id))
    list.push([o.s.id,{hot:.5,promo:.38,new:.32,broke:.05}[o.face.state]||.13]);
  if(historic())return [["hero",focused.h[year]?.5:0]];
  return list;
}
function pickGoal(list,passers=.55){
  let n=Math.random()*(list.reduce((a,l)=>a+l[1],0)+passers);
  for(const [id,w] of list)if((n-=w)<0)return id;
  return null;
}
const coats=[0xe8a842,0x487d8c,0xb75339,0x657842,0x8a6a9a,0xd98f7a,0x3f5f86,0xcfc3a4];
function sendTo(g,target){
  if(typeof target==="object"&&target||!target){g.exit=target||grid.exits[Math.floor(Math.random()*grid.exits.length)];g.goal=null}
  else{g.goal=target;g.exit=null}
  g.state="walk";g.to=null;
}
function spawnGuest(){
  if(!grid.exits.length)return;
  const from=grid.exits[Math.floor(Math.random()*grid.exits.length)];
  const g={x:from.x,y:from.y,z:.36,size:0,speed:3.4+Math.random()*1.7,pace:Math.random()*6,look:Math.floor(Math.random()*8),off:(Math.random()-.5)*.9,bag:false,dir:0,from};
  const want=pickGoal(wishes());
  sendTo(g,want);
  if(!g.goal&&g.exit===from)g.exit=grid.exits[(grid.exits.indexOf(from)+1)%grid.exits.length];
  if(g.exit!==from)people.push(g);
}
// A sale or an opening changes minds on the way, in line with the ledger.
function turnCrowd(e){
  if(!grid||!["open","promo","close","hot"].includes(e.kind)||e.away)return;
  const target=grid.doors.has(e.site)?e.site:e.site!=null&&byId(e.site)?exitToward(byId(e.site).p):null;
  const pull=e.scope==="street"?Math.max(.08,Math.abs(e.after-e.before)/Math.max(20,100-e.before)):.16;
  for(const g of people){
    if(g.state!=="walk"||g.bag)continue;
    if(e.kind==="close"){if(g.goal===e.site){sendTo(g,pickGoal(wishes()));turnedAway++}}
    else if(target&&g.goal!==e.site&&Math.random()<pull*(g.goal==="hero"?1:.6)){sendTo(g,target);turnedAway++}
  }
}
const crowdOn=()=>motionOn()&&!filming()&&!!grid&&people.length>0;
function stepCrowd(dt){
  if(!motionOn()||!standKey){if(people.length)resetCrowd();return}
  if(!grid){
    if((gridWait-=dt*1000)>0||frame)return;
    buildGrid();
  }
  const busy={night:.45,morning:.75,noon:1,calm:.7,evening:1}[dayPart()],goalCount=Math.round(crowdMax()*(historic()?.35:prefs.calm?.6:busy*(.75+.125*heat.level)));
  if((spawnLeft-=dt)<=0&&people.length<goalCount){spawnLeft=people.length<goalCount/2?.25:.7;spawnGuest()}
  for(let i=people.length-1;i>=0;i--){
    const g=people[i];
    if(moveGuest(g,dt)){people[i]=people.at(-1);people.pop()}
  }
  syncCrowd();
}
const doorOpen=id=>id==="hero"?venture?!preview&&venture.running&&!venture.closed:!!focused.h[historic()?year:4]:trades(standList.find(o=>o.s.id===id)?.face||{});
function towards(g,x,y,dt,z){
  const dx=x-g.x,dy=y-g.y,L=Math.hypot(dx,dy),go=Math.min(L,g.speed*dt);
  if(L>.02){g.x+=dx/L*go;g.y+=dy/L*go;g.dir=Math.atan2(dy,dx);g.pace+=go*2.4;g.moving=true}
  g.z+=(z-g.z)*Math.min(1,dt*6);
  return L-go<.06;
}
function moveGuest(g,dt){
  g.moving=false;
  if(g.state==="gone"){g.size-=dt*2;return g.size<=0}
  g.size=Math.min(1,g.size+dt*2);
  const door=g.goal!=null?grid.doors.get(g.goal):null;
  if(g.state==="walk"){
    if(door&&!doorOpen(g.goal)){sendTo(g,null);return false}
    const end=door?gridCell(...door.join):g.exit.c,field=fieldTo(end),c=gridCell(g.x,g.y);
    if(!g.to){
      if(c===end){
        if(!door){g.state="gone";return false}
        if(door.queue.length>=door.slots.length){sendTo(g,pickGoal(wishes().filter(l=>l[0]!==g.goal)));return false}
        door.queue.push(g);g.state="queue";g.wait=0;return false;
      }
      let best=field[c],to=-1;
      for(const [q] of around(c))if(field[q]<best){best=field[q];to=q}
      if(to<0){g.state="gone";return false}
      const [x,y]=gridMid(to);g.to=[x+g.off,y+g.off*.6];
    }
    if(towards(g,...g.to,dt,.36))g.to=null;
    return false;
  }
  // Queue, collect at the counter, then step out sideways with a bag.
  if(g.state==="queue"){
    const n=door.queue.indexOf(g),there=towards(g,...door.slots[n],dt,door.z);
    if(!doorOpen(g.goal)){door.queue.splice(n,1);g.state="out";g.back=door;return false}
    if(n===0&&there&&(g.wait+=dt)>serveTime(g.goal)){door.queue.shift();g.bag=true;g.state="out";g.back=door}
    if(there)g.dir=n?Math.PI:Math.PI/2;
    return false;
  }
  if(g.state==="out"){
    const {join:[x,y],id}=g.back;
    if(towards(g,x+(id==="hero"?1.5:.8),y,dt,.36)){sendTo(g,null)}
  }
  return false;
}
function serveTime(id){
  if(id!=="hero")return standList.find(o=>o.s.id===id)?.face?.state==="hot"?2.6:1.3;
  const r=venture?.last;
  return r?Math.min(3.4,1+2*r.demand/Math.max(1,r.capacity)):1.6;
}
// ---- Geometry: one buffer for everybody ------------------------------------
const guestTris=60;                              // Five boxes a person.
const crowdPart=()=>people.length&&!filming()?crowdPartData:null;
function syncCrowd(){
  const n=crowdMax()*guestTris*11;
  if(!crowdPartData||crowdPartData.length!==n){
    if(!people.length)return;
    crowdPartData=new Float32Array(n);
    if(crowdMesh){scene.remove(crowdMesh);crowdMesh.geometry.dispose();crowdMesh=null}
  }
  const out=crowdPartData;let at=0;
  for(const g of people){
    if(at+guestTris*11>n)break;
    const s=Math.max(.01,g.size)*1.12,c=Math.cos(g.dir),d=Math.sin(g.dir),step=g.moving?Math.sin(g.pace)*.34:0,coat=coats[g.look];
    const box=(x,y,z,u,v,h,rgb)=>{
      const p=[[x,y],[u,y],[u,v],[x,v]].map(([a,b])=>[2*(g.x+(a*c-b*d)*s),2*(g.y+(a*d+b*c)*s)]),lo=2*(g.z+z*s),hi=2*(g.z+h*s);
      const tri=(a,za,b,zb,e,ze,k)=>{out[at++]=a[0];out[at++]=a[1];out[at++]=za;out[at++]=b[0];out[at++]=b[1];out[at++]=zb;out[at++]=e[0];out[at++]=e[1];out[at++]=ze;out[at++]=(k>>16)|((k>>8&255)<<8);out[at++]=k&255};
      const top=tint(rgb,1.08);tri(p[0],hi,p[1],hi,p[2],hi,top);tri(p[2],hi,p[3],hi,p[0],hi,top);
      for(let j=0;j<4;j++){const a=p[j],b=p[(j+1)%4],k=tint(rgb,[.98,.78,.8,.9][j]);tri(a,lo,b,lo,b,hi,k);tri(b,hi,a,hi,a,lo,k)}
    };
    box(-.2+step,-.32,0,.2+step,-.04,1.2,0x2f3b38);box(-.2-step,.04,0,.2-step,.32,1.2,0x2f3b38);
    box(-.34,-.58,1.1,.34,.58,2.4,coat);
    box(-.36,-.4,2.44,.36,.4,3.5,g.look%2?0xe0ab77:0xd89f70);
    if(g.bag)box(-.3,.6,.8,.3,1.15,1.6,0xf5e6c4);else box(-.4,-.44,3.25,.3,.44,3.62,g.look%3?0x3a2f28:0x69432e);
  }
  const used=at;out.fill(0,at);
  if(!gl||!renderer)return;
  if(!crowdMesh){crowdMesh=meshOf(out);scene.add(crowdMesh)}
  const pos=crowdMesh.geometry.getAttribute("position"),col=crowdMesh.geometry.getAttribute("color");
  for(let i=0,p=0;i<out.length;i+=11)for(let j=0;j<9;j++,p++){pos.array[p]=out[i+j]*.5;if(i<used)col.array[p]=j%3===0?out[i+9]&255:j%3===1?out[i+9]>>8:out[i+10]}
  pos.needsUpdate=true;col.needsUpdate=true;
}
