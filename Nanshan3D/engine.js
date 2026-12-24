// Street-scale geometry. Retain the source XY, remove the diorama plinth,
// and undo the vertical exaggeration used for the district overview.
const canvas = document.querySelector("#city");
const gl = canvas.getContext("webgl2", { alpha:true, antialias:true });
const cx = gl ? null : canvas.getContext("2d");
const layers = Object.fromEntries(LAYERS_DATA);
let renderer, scene, cam, material, mesh, m, len;
const tiles=new Map(), roads=[];
const heightOf=z=>Math.min(30,6+Math.sqrt(Math.max(0,z-14))*0.82);
const tint=(hex,k)=> ((Math.min(255,(hex>>16)*k)|0)<<16) |
  ((Math.min(255,(hex>>8&255)*k)|0)<<8) | (Math.min(255,(hex&255)*k)|0);
// Buildings in generate.py are contiguous walls followed by a roof.
// The separately modelled tower is omitted from that sequence.
const tenants=new Map(), wallSite=new Map(), topAt=new Map();
const groundOwners=new Map(), streetLinks=new Map(), footprints=new Map();
let paintYear=-1, renderedSite=null;

function indexCity(){
  all.forEach(s=>tenants.set(s.p,s));
  let building=-1, wasRoof=true, site;
  const tower=roofs.findIndex(p=>p[0]===166 && p[1]===-3573);
  const binary=atob("MODEL_BYTES"),bytes=new Uint8Array(binary.length);
  for(let j=0;j<binary.length;j++)bytes[j]=binary.charCodeAt(j);
  const raw=new Int16Array(bytes.buffer);
  for(let i=layers.Parks;i<raw.length/11;i++){
    const j=i*11,x=raw[j]/2,y=raw[j+1]/2,u=raw[j+3]/2,v=raw[j+4]/2,
      b=raw[j+6]/2,c=raw[j+7]/2;
    if(i>=layers.Buildings && i<layers["China Resources Tower"]){
      const roof=raw[j+2]===raw[j+5] && raw[j+2]===raw[j+8];
      if(!roof && wasRoof){
        if(++building===tower)building++;
        site=roofs[building];
        footprints.set(site,[x,y,x,y]);
        topAt.set(site,heightOf((raw[j+8]-raw[j+2])/2));
      }
      groundOwners.set(i,site);
      const bounds=footprints.get(site);
      bounds[0]=Math.min(bounds[0],x,u,b);bounds[1]=Math.min(bounds[1],y,v,c);
      bounds[2]=Math.max(bounds[2],x,u,b);bounds[3]=Math.max(bounds[3],y,v,c);
      if(!roof && tenants.has(site))wallSite.set(i,tenants.get(site));
      wasRoof=roof;
    }
    const k=Math.floor(x/200)+":"+Math.floor(y/200);
    if(!tiles.has(k))tiles.set(k,{ids:[],l:x,r:x,t:y,b:y});
    const tile=tiles.get(k);
    tile.ids.push(i);
    tile.l=Math.min(tile.l,x,u,b);tile.r=Math.max(tile.r,x,u,b);
    tile.t=Math.min(tile.t,y,v,c);tile.b=Math.max(tile.b,y,v,c);
    if(i>=layers.Streets && i<layers.Buildings && (i-layers.Streets)%2===0 && (raw[j+9]&255)!==197){
      const ax=(x+u)/2,ay=(y+v)/2;
      const line=[ax,ay,b+ax-u,c+ay-v,Math.hypot(x-u,y-v)/2];
      roads.push(line);streetLinks.set(i,line);
    }
  }
  return raw;
}
let source, highlighted=new Set();
function currentStreet(){
  // Prefer the nearest segment. Include contiguous, roughly parallel
  // segments so bends and divided carriageways read as one street.
  const [x,y]=focused.p;
  let best=Infinity,axis;
  for(const road of roads){
    const [a,b,c,d]=road,dx=c-a,dy=d-b,L=Math.hypot(dx,dy);
    if(L<1)continue;
    const t=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(L*L)));
    const e=a+t*dx,f=b+t*dy,dist=Math.hypot(x-e,y-f);
    if(dist<best){best=dist;axis=[e,f,dx/L,dy/L]}
  }
  highlighted=new Set();
  if(!axis||best>210)return;
  const [e,f,nx,ny]=axis;
  for(const line of roads){
    const [a,b,c,d]=line,L=Math.hypot(c-a,d-b);
    if(L<1||Math.abs((c-a)*nx+(d-b)*ny)<.84*L)continue;
    if(Math.abs(((a+c)/2-e)*ny-((b+d)/2-f)*nx)>16)continue;
    if(Math.hypot((a+c)/2-e,(b+d)/2-f)<138+L/2)highlighted.add(line);
  }
}
// What is left of a building after the cutaway around the shop and kiosks.
function builtHeight(owner){
  if(owner===focused.p)return 0;
  const [fx,fy]=focused.p,[l,t,r,bot]=footprints.get(owner);
  const gap=Math.hypot(Math.max(0,l-fx,fx-r),Math.max(0,t-fy,fy-bot));
  return gap<24?0:roomFor(owner,Math.min(topAt.get(owner),Math.max(.2,(gap-24)*.74)));
}
function bake(tile) {
  const raw=source, out=[];
  const [fx,fy]=focused.p,heights=new Map();
  function tri(a,b,c,col){
    out.push(a[0]*2,a[1]*2,a[2]*2,b[0]*2,b[1]*2,b[2]*2,c[0]*2,c[1]*2,c[2]*2,
      (col>>16)|((col>>8&255)<<8),col&255);
  }
  function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
  function tree(x,y,r){
    const h=2+r,green=r>3.35?0x97b19a:0xadc19a;
    const top=[x,y,h+r],base=[x,y,1.4];
    quad([x-.3,y-.3,.21],[x+.3,y-.3,.21],[x+.3,y-.3,h],[x-.3,y-.3,h],0x918875);
    quad([x+.3,y-.3,.21],[x+.3,y+.3,.21],[x+.3,y+.3,h],[x+.3,y-.3,h],0x7d7867);
    let last,mid,prev;
    for(let j=0;j<=6;j++){
      const a=j*Math.PI/3, dx=r*Math.cos(a),dy=r*Math.sin(a);
      const q=[x+dx,y+dy,h-.4],u=[x+dx*.75,y+dy*.75,h+r*.68],
        shadow=[x+dx+r*.9,y+dy+r*.5,.205];
      if(j){
        tri(top,mid,u,tint(green,1.06-.07*Math.cos(a-1)));
        quad(mid,last,q,u,tint(green,.97-.105*Math.cos(a-1)));
        tri(base,last,q,tint(green,.84-.06*Math.cos(a-1)));
        tri([x,y,.205],prev,shadow,0xc8cebb);
      }
      last=q;mid=u;prev=shadow;
    }
  }
  for(const i of tile.ids){
    const j=i*11,x=raw[j]/2,y=raw[j+1]/2,z=raw[j+2]/2,
      u=raw[j+3]/2,v=raw[j+4]/2,w=raw[j+5]/2,
      b=raw[j+6]/2,c=raw[j+7]/2,d=raw[j+8]/2,
      red=raw[j+9]&255,green=raw[j+9]>>8&255,blue=raw[j+10]&255,
      rgb=red*65536+green*256+blue;
    if(i<layers.Streets){
      const lake=i>=layers.Lakes, h=lake?0.16:0.1;
      tri([x,y,h],[u,v,h],[b,c,h],lake?0x9ec7c1:0xc4d1ae);
    } else if(i<layers.Buildings){
      if((i-layers.Streets)%2 || red===197)continue;
      const ax=(x+u)/2,ay=(y+v)/2,dx=b-u,dy=c-v,L=Math.hypot(dx,dy);
      if(L<1)continue;
      const width=Math.min(12,Math.hypot(x-u,y-v)*0.26);
      const at=(t,r,h)=>[ax+(dx*t-dy*r)/L,ay+(dy*t+dx*r)/L,h];
      const band=(s,e,l,r,h,col)=>quad(at(s,l,h),at(s,r,h),at(e,r,h),at(e,l,h),col);
      const here=highlighted.has(streetLinks.get(i));
      band(-1,L+1,-width-2.5,width+2.5,0.22,here?0xe0bf96:0xd9d9cf);
      band(-0.3,L+0.3,-width,width,here ? .30 : .27,here?0xb6a992:0xc7cbc5);
      for(let p=2;p<L-2;p+=9)band(p,p+3.4,-.13,.13,.33,0xfffcf1);
      if(here && L>38 && width>3){
        for(let t=2;t<L-6;t+=67){
          for(let r=-width+1;r<width-1;r+=1.54)band(t,t+3.5,r,r+.66,.36,0xfff9e4);
        }
      }
      if(width>5)for(const r of [-width+0.65,width-0.65])band(0,L,r,r+0.18,0.35,0xeee6d0);
      for(let p=7;p<L-3;p+=18){
        const r=3.1+Math.sin(x+p)*0.9;
        for(const sign of [-1,1]){
          const q=at(p,sign*(width+2.5),0);
          if(Math.sin(q[0]+q[1])>-.55 && Math.hypot(q[0]-fx,q[1]-fy)>32 && standList.every(o=>Math.hypot(q[0]-o.at[0],q[1]-o.at[1])>13))tree(q[0],q[1],r);
        }
      }
    } else if(i<layers["China Resources Tower"]){
      if(rgb===0xb6baa9)continue;
      const owner=groundOwners.get(i);
      if(!heights.has(owner))heights.set(owner,builtHeight(owner));
      // Cut down adjacent buildings that would intersect the miniature.
      const h=heights.get(owner);
      if(!h)continue;
      const dist=Math.hypot(owner[0]-fx,owner[1]-fy);
      const close=dist<95;
      if(z===w && w===d){

        tri([x,y,h],[u,v,h],[b,c,h],close?0xfff9ee:0xf9f8ef);
        const sx=h*0.76,sy=h*0.45;
        tri([x+sx,y+sy,0.195],[u+sx,v+sy,0.195],[b+sx,c+sy,0.195],0xd1d1c6);
      } else if(z===w && d-z>20){
        const L=Math.hypot(u-x,v-y);
        if(!L)continue;
        const nx=(v-y)/L,ny=(x-u)/L,sun=-nx*.085-ny*.063;
        const wall=tint(close?0xf0eadc:0xeaece6,.93+sun);
        const at=(t,e,q=0)=>[x+(u-x)*t+nx*q,y+(v-y)*t+ny*q,e];
        quad(at(0,0),at(1,0),at(1,h),at(0,h),wall);
        quad([x,y,0.195],[u,v,0.195],[u+h*0.76,v+h*0.45,0.195],[x+h*0.76,y+h*0.45,0.195],0xd1d1c6);
        if(L<5||h<3)continue;
        const strip=(l,r,e,f,q,col)=>quad(at(l,e,q),at(r,e,q),at(r,f,q),at(l,f,q),col);
        strip(0,1,h-.49,h,.07,tint(0xfffdf4,.97+sun));
        if(!close)continue;
        const glass=tint(0xb8c5c5,.94+sun);
        for(let f=4;f<h-2.6;f+=4.6)strip(.06,.94,f,f+1.66,.09,glass);
        for(let k=8;k<L-2;k+=9)strip((k-1.2)/L,(k+1.2)/L,2.6,h-1,.15,wall);
        if(wallSite.has(i)&&L>10){
          strip(.07,.93,.45,2.9,.1,tint(0x8b9d99,.98+sun));
          quad(at(.04,3.2),at(.96,3.2),at(.96,2.4,1.9),at(.04,2.4,1.9),0xe2c7a5);
        }
      }
    } else {
      const tower=i<layers["Bay Stadium"];
      if((tower&&focused.p[0]===166&&focused.p[1]===-3573)||
         Math.hypot(x-fx,y-fy)<24)continue;
      const k=tower ? .032 : .078;
      tri([x,y,z*k],[u,v,w*k],[b,c,d*k],tint(rgb,.99));
    }
  }
  return new Float32Array(out);
}
// The terrain is cached as 200 m tiles. Only a changed address
// invalidates the cutaway. Year changes reuse all district geometry.
// Scouting looks at the whole district at once. Buildings are lowered to thin
// slabs, roads are widened and only recognised facilities keep some height.
let flatPart=null, flatMesh=null;
const flatView=()=>!!scouting?.flat;
function bakeFlat(){
  const raw=source,out=[],known=new Map(atlas().facilities.filter(f=>f.sure).map(f=>[f.p,f.kind]));
  const tri=(x,y,h,u,v,g,b,c,d,k)=>out.push(x*2,y*2,h*2,u*2,v*2,g*2,b*2,c*2,d*2,(k>>16)|((k>>8&255)<<8),k&255);
  for(let i=layers.Parks;i<layers["China Resources Tower"];i++){
    const j=i*11,x=raw[j]/2,y=raw[j+1]/2,z=raw[j+2]/2,u=raw[j+3]/2,v=raw[j+4]/2,w=raw[j+5]/2,b=raw[j+6]/2,c=raw[j+7]/2,d=raw[j+8]/2;
    if(i<layers.Streets){
      const lake=i>=layers.Lakes;tri(x,y,.1,u,v,.1,b,c,.1,lake?0xa9ccc7:0xd3dcc0);
    }else if(i<layers.Buildings){
      const line=streetLinks.get(i);
      if(!line)continue;
      const [ax,ay,ex,ey,r]=line,dx=ex-ax,dy=ey-ay,L=Math.hypot(dx,dy);
      if(L<1)continue;
      const width=Math.min(26,4+r*.95),nx=-dy/L*width,ny=dx/L*width,main=r>13;
      const h=main?.34:.26,k=main?0xfffdf6:0xf3efe4;
      tri(ax+nx,ay+ny,h,ax-nx,ay-ny,h,ex-nx,ey-ny,h,k);tri(ax+nx,ay+ny,h,ex-nx,ey-ny,h,ex+nx,ey+ny,h,k);
    }else{
      const owner=groundOwners.get(i),kind=known.get(owner),site=tenants.has(owner);
      const h=kind!=null?Math.max(9,topAt.get(owner)*1.2):site?3:1.6;
      const rgb=kind!=null?zones[kind].color:null;
      const tone=rgb?(((rgb[0]+510)/3|0)<<16)|(((rgb[1]+510)/3|0)<<8)|((rgb[2]+510)/3|0):site?0xfaf6ea:0xefece1;
      if(z===w&&w===d){
        tri(x,y,h,u,v,h,b,c,h,tone);
        if(h>2)tri(x+h*.9,y+h*.5,.36,u+h*.9,v+h*.5,.36,b+h*.9,c+h*.5,.36,0xcfcbbb);
      }else if(h>2&&z===w&&d-z>20){
        const L=Math.hypot(u-x,v-y);
        if(L<4)continue;
        const k=tint(tone,.86-(v-y)/L*.05-(x-u)/L*.05);
        tri(x,y,0,u,v,0,u,v,h,k);tri(x,y,0,u,v,h,x,y,h,k);
      }
    }
  }
  return new Float32Array(out);
}
function showFlat(){
  if(!source)source=indexCity();
  if(!flatPart)flatPart=bakeFlat();
  if(m===flatPart)return;
  showExtras(false);
  m=flatPart;len=m.length;lastBounds=null;paintYear=-1;walkers.length=0;
  if(!gl)return;
  startRenderer();
  if(!flatMesh)flatMesh=meshOf(m);
  if(mesh&&mesh!==flatMesh){scene.remove(mesh);mesh.geometry.dispose()}
  mesh=flatMesh;scene.add(mesh);
}
function startRenderer(){
  if(renderer)return;
  renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  scene=new T.Scene();
  cam=new T.OrthographicCamera(-1,1,1,-1,1,6000);
  cam.up.set(0,0,1);
  material=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    vertexShader:"varying vec3 v;void main(){v=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}"
  });
}
function meshOf(data){
  const xyz=new Float32Array(data.length/11*9),colors=new Uint8Array(xyz.length);
  for(let i=0,p=0;i<data.length;i+=11)for(let j=0;j<9;j++,p++){
    xyz[p]=data[i+j]*0.5;colors[p]=j%3===0?data[i+9]&255:j%3===1?data[i+9]>>8:data[i+10];
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.BufferAttribute(xyz,3));
  g.setAttribute("color",new T.BufferAttribute(colors,3,true));
  const o=new T.Mesh(g,material);
  // The flat district is larger than its bounding sphere check is worth.
  o.frustumCulled=false;
  return o;
}
let lastBounds, shopStart=0, shopGeometry, shopOffset=0, shopScale=1;
function liftShop(scale){
  shopScale=scale;
  const pos=gl?mesh.geometry.getAttribute("position"):null;
  for(let i=shopStart;i<shopGeometry.length;i+=11){
    for(let j=2;j<9;j+=3){
      const z=2.74+(shopGeometry[i+j]-2.74)*scale;
      m[shopOffset+i+j]=z;
      if(pos)pos.array[(shopOffset+i)/11*9+j]=z/2;
    }
  }
  if(pos){
    const first=(shopOffset+shopStart)/11*9;
    pos.clearUpdateRanges();
    pos.addUpdateRange(first,pos.array.length-first);
    pos.needsUpdate=true;
  }
}
function prepareMesh(){
  if(flatView())return showFlat();
  if(!source)source=indexCity();
  const moved=renderedSite!==focused;
  if(moved){currentStreet();renderedSite=focused}
  const rearranged=updateStands();
  const r=Math.min(1360,Math.hypot(W,H/Math.sin(view.t))/unit/2+80);
  if(!moved && !rearranged && paintYear===year && lastBounds && Math.hypot(view.x-lastBounds.x,view.y-lastBounds.y)+r<lastBounds.r)return;
  lastBounds={x:view.x,y:view.y,r:r+84};
  const parts=[];paintYear=year;
  let total=0;
  for(const tile of tiles.values()){
    const reach=lastBounds.r;
    if(tile.r<view.x-reach || tile.l>view.x+reach || tile.t>view.y+reach || tile.b<view.y-reach){
      tile.part=null;continue;
    }
    if(moved||!tile.part)tile.part=bake(tile);
    total+=tile.part.length;parts.push(tile.part);
  }
  const shop=shopGeometry=miniature(focused);
  shopOffset=total;
  len=total+shop.length;m=new Float32Array(len);
  let offset=0;
  for(const part of parts){m.set(part,offset);offset+=part.length}
  m.set(shop,offset);
  if(!gl){refreshStands();if(opening)liftShop(shopScale);moveGuests(guestTime);return}
  startRenderer();showExtras(true);
  for(const o of standList)if(o.part&&!o.mesh)buildStand(o);
  refreshStands();
  if(mesh){scene.remove(mesh);if(mesh!==flatMesh)mesh.geometry.dispose()}
  mesh=meshOf(m);scene.add(mesh);
  if(opening)liftShop(shopScale);
  moveGuests(guestTime);
}

const backend = gl ? "Three.js · WebGL 2" : "CPU · 软件光栅化";
let scouting = null;
const view = { x: 0, y: 0, a: 0.68, t: 0.6, z: 1 };
let unit, base, W, H;
let sx,
  sy,
  ca,
  sa,
  st,
  ct,
  frame = 0,
  last;
function prepare() {
  W = canvas.clientWidth;
  H = canvas.clientHeight;
  sx = W * (venture && H<=500 ? .296 : .5);
  sy = venture ? tradeCenter() : H * (scouting ? .566 + (scoutMiddle() - .566) * altitude() : .566);
  base = Math.max(W/1500, H/940, .63);
  unit = view.z * base;
  ca = Math.cos(view.a);
  sa = Math.sin(view.a);
  st = Math.sin(view.t);
  ct = Math.cos(view.t);
}
function project(x, y, z = 0) {
  x -= view.x;
  y -= view.y;
  return [sx + (ca * x + sa * y) * unit, sy - ((-sa * x + ca * y) * st + z * ct) * unit];
}
function pan(dx, dy) {
  view.x -= (dx * ca + (dy * sa) / st) / unit;
  view.y -= (dx * sa - (dy * ca) / st) / unit;
}
function redraw(update, fast = false) {
  prepare();
  prepareMesh();
  update();
  if (frame) cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    frame = 0;
    let r = fast ? (gl ? 1 : 0.62) : Math.min(gl ? 2 : 1.4, Math.sqrt(3200000 / (W * H)));
    let w = Math.round(W * r),
      h = Math.round(H * r);
    if (gl) {
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
      cam.left = -sx / unit;
      cam.right = (W - sx) / unit;
      cam.top = sy / unit;
      cam.bottom = -(H - sy) / unit;
      cam.position.set(view.x + sa * ct * 3000, view.y - ca * ct * 3000, st * 3000);
      cam.lookAt(view.x, view.y, 0);
      cam.updateProjectionMatrix();
      renderer.render(scene, cam);
    } else {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        last = null;
      }
      if (!last) last = { img: cx.createImageData(w, h), zz: new Float32Array(w * h) };
      let { img, zz } = last,
        out = new Uint32Array(img.data.buffer);
      out.fill(0);
      zz.fill(-1e7);
      let f = unit * r * 0.5,
        bx = (sx - unit * (ca * view.x + sa * view.y)) * r,
        by = (sy + unit * st * (-sa * view.x + ca * view.y)) * r;
      let xx = f * ca,
        xy = f * sa,
        yx = xy * st,
        yy = -xx * st,
        yz = -f * ct,
        zx = sa * ct,
        zy = -ca * ct,
        main = m,
        mainLen = len;
      for (const [m, len] of [[main, mainLen], ...extraParts().map((part) => [part, part.length])]) for (let i = 0; i < len; i += 11) {
        let a = m[i],
          b = m[i + 1],
          c = m[i + 2],
          d = m[i + 3],
          e = m[i + 4],
          g = m[i + 5],
          j = m[i + 6],
          k = m[i + 7],
          l = m[i + 8];
        let x1 = bx + xx * a + xy * b,
          x2 = bx + xx * d + xy * e,
          x3 = bx + xx * j + xy * k;
        let u = Math.max(0, Math.ceil(Math.min(x1, x2, x3))),
          v = Math.min(w - 1, Math.floor(Math.max(x1, x2, x3)));
        if (u > v) continue;
        let y1 = by + yx * a + yy * b + yz * c,
          y2 = by + yx * d + yy * e + yz * g,
          y3 = by + yx * j + yy * k + yz * l;
        let p = Math.max(0, Math.ceil(Math.min(y1, y2, y3))),
          q = Math.min(h - 1, Math.floor(Math.max(y1, y2, y3)));
        if (p > q) continue;
        let dx = x2 - x1,
          dy = y2 - y1,
          ex = x3 - x1,
          ey = y3 - y1,
          area = dx * ey - dy * ex;
        if (Math.abs(area) < 0.00001) continue;
        let fx = ey / area,
          fy = -ex / area,
          gx = -dy / area,
          gy = dx / area;
        let z1 = zx * a + zy * b + st * c,
          z2 = zx * d + zy * e + st * g - z1,
          z3 = zx * j + zy * k + st * l - z1;
        let rgb = (m[i + 9] & 65535) | ((m[i + 10] & 255) << 16) | 0xff000000;
        for (let y = p; y <= q; y++) {
          let F = (u - x1) * fx + (y - y1) * fy,
            G = (u - x1) * gx + (y - y1) * gy,
            idx = y * w + u;
          for (let x = u; x <= v; x++, F += fx, G += gx, idx++) {
            if (F < -0.000001 || G < -0.000001 || F + G > 1.000001) continue;
            let z = z1 + F * z2 + G * z3;
            if (z > zz[idx]) {
              out[idx] = rgb;
              zz[idx] = z;
            }
          }
        }
      }
      cx.putImageData(img, 0, 0);
    }
  });
}
prepare();
