// Independent homepage scene; never touches map or business state.
function initHomeModel(){
 const host=document.querySelector('.home-scene');if(!host||typeof T==='undefined'||typeof ResizeObserver==='undefined')return;
 const H=T;
 const fallback=host.querySelector('img'),c=document.createElement('canvas');c.setAttribute('aria-label','可随鼠标转动的现代咖啡馆三维模型');host.prepend(c);
 let r;try{r=new H.WebGLRenderer({canvas:c,alpha:true,antialias:true})}catch(e){c.remove();return}
 r.setPixelRatio(Math.min(devicePixelRatio,2));r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.setClearColor(0,0);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15;
 const scene=new H.Scene(),cam=new H.OrthographicCamera(-8,8,7,-7,.1,100),g=new H.Group();scene.add(g);cam.position.set(12,10,15);cam.lookAt(0,1,0);
 scene.add(new H.HemisphereLight(0xffffff,0xb4ae9c,1.4));const sun=new H.DirectionalLight(0xffe6bf,3.2);sun.position.set(-6,13,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-12;sun.shadow.camera.right=12;sun.shadow.camera.top=12;sun.shadow.camera.bottom=-12;sun.shadow.normalBias=.025;scene.add(sun);
 const mat=(color,roughness=.8)=>new H.MeshStandardMaterial({color,roughness});const ivory=mat(0xf3e5d1),wood=mat(0xb48356),stone=mat(0xe1cdb4),dark=mat(0x343d37),leaf=mat(0x839363),glass=new H.MeshPhysicalMaterial({color:0xc8d2c6,transparent:true,opacity:.28,roughness:.12,metalness:.1,side:T.DoubleSide});

 const texCanvas=document.createElement('canvas');texCanvas.width=texCanvas.height=128;const ctx=texCanvas.getContext('2d'),pixels=ctx.createImageData(128,128);let seed=17;for(let i=0;i<pixels.data.length;i+=4){seed=(seed*1664525+1013904223)>>>0;const v=220+(seed%25);pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;pixels.data[i+3]=255}ctx.putImageData(pixels,0,0);const grain=new T.CanvasTexture(texCanvas);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(3,3);ivory.bumpMap=grain;ivory.bumpScale=.018;stone.bumpMap=grain;stone.bumpScale=.012;
 function box(x,y,z,w,h,d,m){const o=new H.Mesh(new H.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
 function cylinder(x,y,z,rad,h,m){const o=new H.Mesh(new H.CylinderGeometry(rad,rad,h,24),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
 box(0,-.28,0,10,.45,7,stone);box(0,-.01,0,9.7,.12,6.7,ivory);
 box(0,1.9,-2,7.6,3.8,.24,ivory);box(-3.7,1.9,-.6,.24,3.8,3,ivory);box(3.7,1.9,-.6,.24,3.8,3,ivory);
 box(0,3.86,-.55,8,.25,3.6,ivory);box(0,4.05,-1.7,8,.28,.22,stone);
 for(let x=-3.6;x<3.8;x+=1.8){box(x,1.9,1,.15,3.8,.24,wood);if(x<3.4)box(x+.85,1.8,1,1.6,3.4,.035,glass)}
 box(0,.5,1,7.5,1,.22,ivory);box(0,3.45,1.07,7.5,.36,.12,wood);

 // Slender arched frames and reveals replace the rectangular grid front.
 for(let i=g.children.length-1;i>=0;i--){const o=g.children[i];if(o.position.z===1 && o.position.y===1.9)g.remove(o)}
 function archFrame(cx){const points=[];points.push(new T.Vector3(cx-.78,.55,1.06),new T.Vector3(cx-.78,2.45,1.06));for(let k=0;k<=24;k++){const a=Math.PI-k/24*Math.PI;points.push(new T.Vector3(cx+.78*Math.cos(a),2.45+.78*Math.sin(a),1.06))}points.push(new T.Vector3(cx+.78,.55,1.06));const curve=new T.CatmullRomCurve3(points,false,'centripetal');const o=new T.Mesh(new T.TubeGeometry(curve,96,.035,8,false),wood);g.add(o);o.castShadow=true;box(cx,.57,1.06,1.6,.05,.09,wood)}
 for(const x of [-2.7,-.9,.9,2.7])archFrame(x);
 // Recessed ceiling slats, roof joints and a warm interior light.
 for(let x=-3.6;x<3.7;x+=.28)box(x,3.63,-.6,.055,.07,2.8,wood);
 for(let x=-3.7;x<3.9;x+=.65)box(x,4.0,-.6,.018,.015,2.6,stone);
 const inside=new T.PointLight(0xffcf87,18,8,2);inside.position.set(0,2.5,-.6);g.add(inside);
 for(const x of [-2.2,.4,2.6]){cylinder(x,2.9,-.6,.13,.12,wood);box(x,3.25,-.6,.018,.6,.018,dark)}
 // Built-in shelving and a counter visible through the glazing.
 for(let x=-3;x<1;x+=.85){box(x,1.7,-1.7,.08,3,.4,wood);for(let y=.5;y<3;y+=.55){box(x+.4,y,-1.7,.8,.06,.45,wood);for(let j=0;j<5;j++)box(x+.1+j*.12,y+.19,-1.65,.07,.32,.22,j%2?stone:ivory)}}
 box(2,.65,-.65,2.5,1.3,1,wood);box(2,1.35,-.65,2.65,.12,1.1,ivory);box(2,1.6,-.7,.7,.4,.5,dark);
 box(0,-.05,3.3,7.8,.16,.65,stone);box(0,-.17,3.7,8.3,.12,.45,stone);
 for(const x of [-2.1,1.1]){cylinder(x,.72,2.1,.62,.1,ivory);cylinder(x,.34,2.1,.055,.7,dark);for(const dx of [-.85,.85]){cylinder(x+dx,.38,2.1,.27,.08,wood);for(const dz of [-.14,.14])box(x+dx,.18,2.1+dz,.045,.4,.045,dark);box(x+dx,.67,2.3,.45,.5,.055,wood)}}
 box(4,.18,1.1,1.1,.45,1.1,stone);cylinder(4,1.2,1.1,.075,1.8,wood);
 for(const [x,y,z,s]of [[4,2.6,1.1,.7],[3.7,2.2,1.15,.5],[4.35,2.3,1.15,.55]]){const o=new H.Mesh(new H.SphereGeometry(s,16,12),leaf);o.scale.set(.8,1.2,.8);o.position.set(x,y,z);o.castShadow=true;g.add(o)}
 const ground=new H.Mesh(new H.PlaneGeometry(40,40),new H.ShadowMaterial({opacity:.12}));ground.rotation.x=-Math.PI/2;ground.position.y=-.52;ground.receiveShadow=true;scene.add(ground);
 if(fallback)fallback.hidden=true;host.classList.add('has-model');let tx=0,ty=0;
 host.addEventListener('pointermove',e=>{const b=host.getBoundingClientRect();tx=((e.clientX-b.left)/b.width-.5)*.5;ty=((e.clientY-b.top)/b.height-.5)*.12});host.addEventListener('pointerleave',()=>{tx=ty=0});
 const resize=()=>{const b=host.getBoundingClientRect();r.setSize(b.width,b.height,false);cam.left=-7.5*b.width/b.height;cam.right=7.5*b.width/b.height;cam.updateProjectionMatrix()};new ResizeObserver(resize).observe(host);resize();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');function tick(){requestAnimationFrame(tick);if(!document.body.classList.contains('atHome')||document.hidden)return;g.rotation.y+=( (reduced.matches?0:tx)-g.rotation.y)*.06;g.rotation.x+=((reduced.matches?0:ty)-g.rotation.x)*.06;r.render(scene,cam)}tick();
}
initHomeModel();

