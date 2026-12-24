// A miniature on the selected building's centroid. All dimensions here are
// illustrative. Neither the footprint nor the sign is a surveyed frontage.
const shopInks=[0xb4492c,0x20605b,0x9f3531,0xcc7441,0x8a5a2b,0xb98a3a,0x3f6b4f,0x5b3a33,0x5f8a45,0x7a4a5e,0xb85573,0x335984];
const walkers=[];
let shutter=1;                                    // 0 open, 1 fully down, own shops only.
const shopStyle=s=>tradeFace(s)||s.h[year]||historyOf(s,year).at(-1);
const shopInk=s=>tradeFace(s)?tint(parseInt(inks[venture.color].slice(1),16),venture.closed?.62:1):shopInks[shopStyle(s)?.type]??0xb04b30;
function miniature(s){
  walkers.length=0;
  const out=[], [X,Y]=s.p, own=tradeFace(s),open=own?!own.closed:!!s.h[year], ink=shopInk(s);
  const low=own&&strapped(own);                  // Lamps go off one by one before the money does.
  const paper=0xffefd0, wood=0x69432e, dark=0x293b36;
  function face(a,b,c,k){
    out.push(2*(X+a[0]),2*(Y+a[1]),2*a[2],2*(X+b[0]),2*(Y+b[1]),2*b[2],
      2*(X+c[0]),2*(Y+c[1]),2*c[2],(k>>16)|((k>>8&255)<<8),k&255);
  }
  function quad(a,b,c,d,k){face(a,b,c,k);face(c,d,a,k)}
  function rect(x,y,z,u,v){return [[x,y,z],[u,y,z],[u,v,z],[x,v,z]]}
  function box(x,y,z,u,v,h,k,shadow=false){
    const bot=rect(x,y,z,u,v),top=rect(x,y,h,u,v);
    quad(...top,tint(k,1.09));
    for(let j=0;j<4;j++){
      const n=(j+1)%4;
      quad(bot[j],bot[n],top[n],top[j],tint(k,[1,.73,.78,.9][j]));
    }
    if(shadow)quad(...rect(x+.7,y+.35,z+.025,u+1.35,v+1.25),0xb8ad94);
  }
  function crown(x,y,z,r,color){
    function ring(k,h){
      return Array.from({length:9},(_,j)=>[x+r*k*Math.cos(j*Math.PI/4),y+r*k*Math.sin(j*Math.PI/4),z+h*r]);
    }
    const rings=[ring(.48,-.79),ring(1,-.09),ring(.84,.55),ring(.41,.96)];
    for(let i=0;i<8;i++){
      for(let j=0;j<3;j++){
        const a=rings[j],b=rings[j+1];
        quad(a[i],a[i+1],b[i+1],b[i],tint(color,.7+.15*j-.17*Math.cos(i*.785)));
      }
      face(rings[3][i],rings[3][i+1],[x,y,z+r*1.07],tint(color,1.19));
    }
  }
  // Furniture around the display model is decorative, not a mapped road.
  const lawn=0xa5b995;
  const paving=0xe7dfcb;
  const pavingCorners=[[-30,-22],[-24,-27],[24,-27],[30,-21],[30,14],[24,20],[-23,20],[-30,13]];
  for(let j=0;j<8;j++){
    const a=pavingCorners[j],b=pavingCorners[(j+1)%8];
    face([0,0,.17],[...a,.17],[...b,.17],paving);
    quad([...a,.171],[...b,.171],[b[0]*1.025,b[1]*1.03,.171],[a[0]*1.025,a[1]*1.03,.171],0xd2cdb9);
  }
  for(let j=-22;j<=22;j+=5.5)quad(...rect(j,-26.8,.177,j+.09,19.95),0xd9d0bb);
  for(let y=-22;y<=18;y+=5)quad(...rect(-27,y,.177,27,y+.085),0xd9d0bb);
  function bench(x,y){
    for(const k of [1,7])box(x+k,y,.38,x+k+.48,y+2.4,1.65,0x565849);
    for(let k=0;k<4;k++)box(x,y+k*.65,1.65,x+8.6,y+k*.65+.53,1.94,0xb68658);
    for(let k=0;k<2;k++)box(x,y+2.24,2+k*.85,x+8.6,y+2.54,2.7+k*.85,0xb68658);
  }
  bench(-17,-20.1);
  bench(8,-20.1);
  for(const [x,y,r] of [[-23,-17,4.1],[-24,4,5.4],[23,-14,3.5],[23,8,5.3]]){
    box(x-3.5,y-3.5,.38,x+3.5,y+3.5,1.02,0xc6b995,true);
    box(x-3.05,y-3.05,1.05,x+3.05,y+3.05,1.18,lawn);
    box(x-.44,y-.44,1.16,x+.44,y+.44,6.8,0x8a6844);
    crown(x,y,5+r*.7,r,x<0?0x809b67:0x75956a);
    crown(x+r*.57,y-.7,5.6,r*.61,0x91aa6c);
    crown(x-1.6,y+.8,2.16,1.53,0x8da65f);
    for(let j=0;j<9;j++){
      const a=j*2*Math.PI/9,b=(j+1)*2*Math.PI/9;
      const q=t=>[x+4+Math.cos(t)*r*1.32,y+2+Math.sin(t)*r,.19];
      face([x+4,y+2,.19],q(a),q(b),0xc7c7ae);
    }
  }
  for(const x of [-5,5]){
    box(x-.62,-20.8,.38,x+.62,-19.6,.85,0x585344);
    box(x-.18,-20.4,.85,x+.18,-20,3.36,0x3b5149);
    box(x-.35,-20.55,2.7,x+.35,-19.85,3.35,0xffe59e);
  }
  for(const x of [-17,17]){
    box(x-.65,14,.37,x+.65,15.3,1.1,0x636451);
    box(x-.25,14.4,1.1,x+.25,14.9,10.7,0x4d5646);
    box(x-.85,13.8,10.7,x+.85,15.5,12.8,0xffdda0);
    box(x-1,13.6,12.8,x+1,15.7,13.15,0x455148);
  }

  // Stone pavement, a contact shadow and two entrance steps.
  quad(...rect(-16,-13,.56,24,19),0xb5b5a5);
  box(-19,-15,.59,19,13,1.12,0xd5c9af);
  box(-18.7,-14.7,1.12,18.7,12.7,1.34,0xe5d7ba);
  for(let i=-15;i<19;i+=5)quad(...rect(i,-14.7,1.35,i+.07,12.7),0xc9bda6);
  for(let i=-11;i<13;i+=4)quad(...rect(-18.7,i,1.35,18.7,i+.07),0xc9bda6);
  quad(...rect(-11,-4,1.37,18,12),0xbfb39a);
  // Keep paving and trees fixed as the shop rises from the foundation.
  if(own)shopStart=out.length;
  box(-12,-8.4,1.37,12,9,1.76,0xb9a88c);
  box(-11.6,-7.9,1.76,11.6,9,2.04,0xe6cfae);
  box(-11.4,-6.5,2,11.4,9,13.2,0xffe3ae);
  box(-11.6,-6.65,2,11.6,9.15,2.95,wood);
  // Shop window and shutter. An empty plot retains the previous sign.
  box(-10,-6.89,2.1,10,-6.54,9,dark);
  const falling=own?.closed&&shutter<1;
  if(open||falling){
    for(let i=0;i<5;i++){
      const x=-9.65+i*3.95;
      box(x,-7,2.8,x+3.55,-6.9,8.5,i===3?0x4e6250:low?0x9c7a50:0xfabb68);
      box(x,-7.08,7,x+3.55,-7,8.5,low?(i===1?0xd9b36f:0x8a7a5c):0xffdc88);
      box(x,-7.17,6.9,x+3.55,-7,7.17,wood);
    }
    box(-9.8,-7.6,2.1,1.9,-7.08,4.5,0xb37042);
    box(-10,-7.8,4.5,2,-7.14,4.85,wood);
    for(let i=0;i<6;i++)box(-9+i*1.7,-7.48,4.85,-8.35+i*1.7,-7.1,5.6,0xffefd0);
    box(2.7,-7.2,4.4,3.1,-7,5.7,0xf1c675);
    if(falling){
      const low=8.8-6.7*shutter;
      box(-9.8,-8.02,low,9.8,-7.92,8.8,0x7d8177);
      for(let z=low+.3;z<8.6;z+=.56)box(-9.7,-8.1,z,9.7,-8.02,z+.18,0x9c9c8d);
    }
  }else{
    box(-9.65,-7,2.1,9.65,-6.9,8.8,0x7d8177);
    if(own)box(-4.9,-7.42,2.3,4.9,-7.3,5.5,0xf3e6c4);
    for(let i=0;i<11;i++)box(-9.6,-7.12,2.5+i*.56,9.6,-7,2.68+i*.56,0x9c9c8d);
    box(-1,-7.25,2.4,1,-7.06,2.75,0x494b41);
    box(4,-7.25,4.45,7,-7.1,6.55,0xeed9ac);
    for(let i=0;i<3;i++)box(4.5,-7.32,4.9+i*.48,6.4,-7.25,5+i*.48,ink);
  }
  for(const x of [-11.3,10.05])box(x,-7.2,2,x+1.25,-6.4,10,ink);
  for(let j=0;j<3;j++){
    const y=-4.5+j*3.65;
    box(11.42,y,3.7,11.58,y+3.12,8.32,wood);
    box(11.6,y+.28,4,11.66,y+2.86,7.94,open?0xf1b660:0x506560);
    box(11.68,y+.2,6.9,11.77,y+2.9,7.15,wood);
  }
  // Retain the same air conditioning unit through all five years.
  box(11.4,6.6,5,12.7,8.75,7.2,0xece6d4);
  for(let j=0;j<4;j++)box(12.7,6.85,5.44+.36*j,12.79,8.5,5.61+.36*j,0x746e60);
  box(-12,-7.2,8.9,12,9.5,9.7,wood);
  box(-11.7,-7.4,9.65,11.7,9.4,13.55,ink);
  box(-11.3,-7.49,9.98,11.3,-7.4,13.26,tint(ink,.92));
  // Striped canvas, with individual valances and a lower edge.
  const depth=open?3.55:2.28;
  for(let i=0;i<17;i++){
    const x=-12+i*24/17,u=x+24/17,col=i%2?paper:ink;
    quad([x,-7.55,9.75],[u,-7.55,9.75],[u,-7.55-depth,8.04],[x,-7.55-depth,8.04],tint(col,1.1));
    box(x,-7.55-depth,7.12,u,-7.45-depth,8.04,tint(col,.9));
    face([x,-7.55-depth,7.13],[u,-7.55-depth,7.13],[(x+u)/2,-7.55-depth,6.85],tint(col,.9));
  }
  box(-12,-7.7,13.55,12,9.75,14.08,0x50392a);
  box(-12.2,-7.9,14.08,12.2,10,14.58,0xffdb9e);
  // Hipped roof, terracotta ridges.
  const eave=rect(-12.7,-8.35,14.6,12.7,10.3),ridge=rect(-8,.4,18,8,2);
  for(let j=0;j<4;j++){
    const k=(j+1)%4;
    quad(eave[j],eave[k],ridge[k],ridge[j],[0xb65d3e,0x864532,0xa85537,0xcb7350][j]);
    for(let n=0;n<11;n++){
      const f=n/11;
      const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t+(i===2 ? .045 : 0));
      quad(lerp(eave[j],eave[k],f),lerp(eave[j],eave[k],f+.026),lerp(ridge[j],ridge[k],f+.026),lerp(ridge[j],ridge[k],f),j===1?0x723b2d:0x994b33);
    }
  }
  box(-8.5,.32,17.8,8.5,2.12,18.34,0xc97650);
  // Hanging blade and plants, deliberately asymmetric to aid orientation.
  box(11,-6.5,12.42,15,-6.15,12.92,0x392919);
  box(12.35,-6.5,8.4,15.55,-5.98,12.5,ink);
  box(12.8,-6.57,8.8,15.12,-6.51,12.1,paper);
  for(const [x,y,r] of [[-14,-10,2.15],[13.8,-9,1.52],[15,7,2.5],[-15,6,3.2]]){
    box(x-1.06,y-1,1.38,x+1.06,y+1,3,0xa55539,true);
    box(x-.24,y-.24,3,x+.24,y+.24,r+3.5,wood);
    crown(x,y,r+3.2,r,0x5d8256);
  }
  if(open){
    for(const x of [-7,-2]){
      box(x,-12,1.38,x+1.6,-10.5,2.72,ink,true);
      box(x-.2,-12.2,2.72,x+1.8,-10.3,3.12,0xe28a4b);
    }
  }
  box(7,-12,1.38,10.2,-11.35,5.5,wood,true);
  box(7.26,-12.08,1.82,9.94,-12,5.23,0x2a4638);
  for(const h of [2.52,3.14,4.26])box(7.7,-12.13,h,9.42,-12.09,h+.15,paper);
  if(own&&!own.closed){
    // Porch lamps and a crew wearing the shop colours.
    for(const x of [-10,10]){
      box(x-.08,-10.6,6.1,x+.08,-10.45,7.5,wood);
      box(x-.56,-11.1,5.1,x+.56,-10.03,6.42,0xffb841);
      box(x-.34,-10.92,4.88,x+.34,-10.22,5.13,ink);
    }
    for(let i=0;i<=own.crew;i++){
      const x=[3.8,-4.2,6.4,-8][i],y=i===0?-9:-9.4;
      for(const a of [-.4,.1])box(x+a,y,1.37,x+a+.3,y+.43,2.4,dark);
      box(x-.62,y-.1,2.22,x+.62,y+.58,3.6,paper,true);
      box(x-.44,y-.14,2.25,x+.44,y,3.4,ink);
      box(x-.48,y-.18,3.61,x+.48,y+.69,4.61,0xe9ae79);
      box(x-.55,y-.36,4.4,x+.55,y+.77,4.95,ink);
    }
    if(!preview)for(const [i,coat] of [0xe8a842,0x487d8c,0xb75339,0x657842].entries()){
      const start=out.length;
      box(-.85,-.35,.01,.94,.65,.03,0xb5ae9a);
      box(-.4,-.19,0,-.08,.23,1.21,dark);
      box(.08,-.19,0,.4,.23,1.21,dark);
      box(-.61,-.34,1.09,.61,.34,2.43,coat);
      box(-.44,-.36,2.44,.44,.45,3.36,0xe0ab77);
      box(-.49,-.42,3.17,.49,.52,3.59,i%2?wood:dark);
      box(.48,-.41,.79,.98,.18,1.57,paper);
      walkers.push({start,end:out.length});
    }
  }
  return new Float32Array(out);
}
// Only update the small moving part of the vertex buffer. The software
// renderer uses the same path at a lower cadence without rebuilding tiles.
function moveGuests(time){
  if(crowdMesh)crowdMesh.visible=!filming()&&!flatView();
  if(!walkers.length)return;
  const pos=gl?mesh.geometry.getAttribute("position"):null;
  const busy=venture?.last?.demand??tradeTypes[venture?.k??1][8];
  // The street crowd includes the shop's guests, so the porch loop rests.
  const count=crowdOn()?0:Math.min(4,Math.ceil(busy/24));
  walkers.forEach(({start,end},i)=>{
    const phase=(time/16500+i*.263)%1;
    const u=phase<.45?phase/.45:phase>.55?(1-phase)/.45:1;
    const turn=Math.min(1,u*1.6);
    const x=(phase<.5?-1:1)*(26*(1-turn)+1.4*Math.min(1,Math.abs(phase-.5)*20));
    const y=-24+11*Math.max(0,(u-.625)/.375);
    const z=y<-15?.39:1.38;
    const stride=u===1?0:Math.sin(phase*44*Math.PI);
    const fade=Math.min(1,phase*30,(1-phase)*30);
    for(let n=start;n<end;n+=11){
      const part=Math.floor((n-start)/110);
      const step=part===1?stride:part===2?-stride:0;
      for(let j=0;j<9;j+=3){
        const k=shopOffset+n+j;
        m[k]=shopGeometry[n+j]+2*x+(turn<1?.45*step:0);
        m[k+1]=shopGeometry[n+j+1]+2*y+(turn===1?.45*step:0);
        m[k+2]=shopGeometry[n+j+2]*fade+2*z+(part>2?.19*Math.abs(stride):0);
        if(i>=count){m[k]=m[k+1]=m[k+2]=0}
        if(pos){
          const v=(shopOffset+n)/11*9+j;
          for(let c=0;c<3;c++)pos.array[v+c]=m[k+c]/2;
        }
      }
    }
  });
  if(pos){
    const first=(shopOffset+(opening?shopStart:walkers[0].start))/11*9;
    pos.clearUpdateRanges();pos.addUpdateRange(first,pos.array.length-first);pos.needsUpdate=true;
  }
}
// Draw the lettering in the projected plane of the 3D fascia. The reverse
// face is never labelled. The name above the roof stays legible at all scales.
function fascia(s){
  if(Math.cos(view.a)<.32||Math.cos(view.t)<.28||unit<2.7||opening)return;
  const [x,y]=s.p, tenant=shopStyle(s);
  pen.save();
  const [px,py]=project(x,y-7.56,11.65);
  const k=unit/12;
  pen.transform(ca*k,sa*st*k,0,ct*k,px,py);
  pen.fillStyle=venture?.closed||strapped(venture)?"#b7a483":"#fff3d2";pen.textAlign="center";pen.textBaseline="middle";
  pen.font='900 31px "Microsoft YaHei",sans-serif';
  pen.fillText(Array.from(tenant?.name||"待 租").join(" "),0,0,228);
  pen.restore();
  if(venture?.closed&&shutter===1){
    // A handwritten lease notice, only on a shop the player has closed.
    const [u,v]=project(x,y-7.44,4);
    pen.save();pen.transform(ca*k,sa*st*k,0,ct*k,u,v);
    pen.textAlign="center";pen.textBaseline="middle";pen.fillStyle="#9f3322";
    pen.font='900 21px "Microsoft YaHei",sans-serif';pen.fillText("旺铺转让",0,-4);
    pen.font='600 10px "Microsoft YaHei",sans-serif';pen.fillStyle="#5b4636";pen.fillText("虚拟经营 · 空转免谈",0,13);
    pen.restore();
  }
  const [a,b]=project(x+13.95,y-6.62,10.46);
  pen.save();pen.transform(ca*k,sa*st*k,0,ct*k,a,b);
  pen.font='bold 23px "Microsoft YaHei",sans-serif';
  pen.textAlign="center";pen.textBaseline="middle";pen.fillStyle="#35291f";
  pen.fillText(tradeFace(s)?venture.closed?"休":tradeTypes[tenant.k][2]:s.h[year]?signs[tenant.type]:"休",0,0);
  pen.restore();
}
