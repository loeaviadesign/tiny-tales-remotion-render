// Natural cinematic town set — 8-step place: shapes→colour→texture→shading→
// lighting(wow)→fog→rain→post. Natural colours, purple only as light accent.
import {THREE,M,mesh,box,cyl,sph,canvasTex,glowTex} from './core.js';
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const winWarm=M(0xffd98a,.35,{emissive:0xffa63d,emissiveIntensity:1.9});
const winCool=M(0xbccbe0,.3,{emissive:0x54688c,emissiveIntensity:.5});
function wallTex(base,brick){return canvasTex(256,256,x=>{x.fillStyle=base;x.fillRect(0,0,256,256);
 for(let i=0;i<2200;i++){x.fillStyle=`rgba(70,58,44,${Math.random()*.13})`;x.fillRect(Math.random()*256,Math.random()*256,3,3)}
 if(brick){x.strokeStyle='rgba(80,52,42,.45)';x.lineWidth=2;for(let j=0;j<13;j++){x.beginPath();x.moveTo(0,j*20);x.lineTo(256,j*20);x.stroke();
  for(let i=0;i<5;i++){const ox=(j%2)*26+i*52;x.beginPath();x.moveTo(ox,j*20);x.lineTo(ox,j*20+20);x.stroke()}}}})}
function prism(w,h,d,col,x,y,z,p){const geo=new THREE.BufferGeometry();
 const v=new Float32Array([-w/2,0,-d/2,w/2,0,-d/2,0,h,-d/2,-w/2,0,d/2,0,h,d/2,w/2,0,d/2]);
 geo.setAttribute('position',new THREE.BufferAttribute(v,3));geo.setIndex([0,2,1,3,4,5,0,3,4,0,4,2,1,2,4,1,4,5,0,1,5,0,5,3]);geo.computeVertexNormals();
 return mesh(geo,M(col,.85,{side:THREE.DoubleSide}),x,y,z,p)}
export function makeSky(scene){scene.fog=new THREE.FogExp2(0x35435e,0.014);
 // Sky WITH clouds + sun/moon (Loge correction 2026-12-28): nice puffy clouds
 // and a glowing sun/moon disc in the background, like the TikTok reference.
 scene.add(new THREE.Mesh(new THREE.SphereGeometry(150,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 v;void main(){float h=normalize(v).y*.5+.5;vec3 top=vec3(.05,.09,.22),mid=vec3(.16,.26,.42),hor=vec3(.85,.52,.30);vec3 col=mix(hor,mid,smoothstep(.42,.60,h));col=mix(col,top,smoothstep(.60,.92,h));gl_FragColor=vec4(col,1.);}'})));
 const sun=sph(3.0,new THREE.MeshBasicMaterial({color:0xfff3d6,fog:false}),15,27,-66,scene);sun.castShadow=false;
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffd9a0,transparent:true,opacity:.85,depthWrite:false,fog:false}));
 halo.scale.set(26,26,1);halo.position.copy(sun.position);scene.add(halo);
 // Puffy layered clouds: clusters of flattened spheres, soft blue-white,
 // high in the background so they never cover heroes/houses.
 const cloudMat=new THREE.MeshStandardMaterial({color:0xdfe8f5,roughness:1,transparent:true,opacity:.92,emissive:0x8fa8c8,emissiveIntensity:.35,fog:false});
 const cloudMat2=new THREE.MeshStandardMaterial({color:0xb9c9e2,roughness:1,transparent:true,opacity:.85,emissive:0x6d84a8,emissiveIntensity:.3,fog:false});
 const cloud=(cx,cy,cz,sc)=>{const g=new THREE.Group();g.position.set(cx,cy,cz);g.scale.setScalar(sc);scene.add(g);
  [[0,0,0,3.2],[-3,-.4,.4,2.3],[3,-.3,-.3,2.5],[-1.4,.9,-.4,2.1],[1.6,.8,.3,2.0],[0,-.8,.6,2.6]].forEach((p,i)=>{
   const m=sph(p[3],i%2?cloudMat2:cloudMat,p[0],p[1],p[2],g,1,.55,1);m.castShadow=false;m.receiveShadow=false})};
 cloud(-22,34,-70,1.5);cloud(2,38,-76,1.9);cloud(26,33,-68,1.4);
 cloud(-34,27,-62,1.1);cloud(38,28,-64,1.15);cloud(-6,31,-72,1.2);cloud(14,40,-80,1.6);
 const n=90,pos=new Float32Array(n*3);for(let i=0;i<n;i++)pos.set([(Math.random()-.5)*180,24+Math.random()*60,-50-Math.random()*50],i*3);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
 scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xe8efff,size:.45,fog:false,transparent:true,opacity:.4})))}
export function makeMountains(scene){ // layered ridges + snow peaks behind town (Loge 2026-12-28)
 const ridge=(z,baseH,amp,col,snow)=>{
  const pts=[];for(let x=-95;x<=95;x+=7.6){const h=baseH+amp*(.55+.45*Math.sin(x*.11+z))*(0.7+rnd()*.6);pts.push([x,h])}
  const sh=new THREE.Shape();sh.moveTo(-95,-2);pts.forEach(p=>sh.lineTo(p[0],p[1]));sh.lineTo(95,-2);sh.closePath();
  const m=mesh(new THREE.ShapeGeometry(sh),new THREE.MeshStandardMaterial({color:col,roughness:1,flatShading:true,fog:false}),0,0,z,scene);
  m.castShadow=false;m.receiveShadow=false;
  if(snow)pts.forEach((p,i)=>{if(i%2||p[1]<baseH+amp*.75)return; // snow cap on high peaks
   const s=new THREE.Shape();const w=2.6+rnd()*1.6,d=1.5+rnd();
   s.moveTo(p[0]-w,p[1]-d);s.lineTo(p[0],p[1]+.15);s.lineTo(p[0]+w,p[1]-d);
   s.lineTo(p[0]+w*.4,p[1]-d*.62);s.lineTo(p[0],p[1]-d*.95);s.lineTo(p[0]-w*.45,p[1]-d*.6);s.closePath();
   const cap=mesh(new THREE.ShapeGeometry(s),new THREE.MeshStandardMaterial({color:0xeaf2fb,roughness:.85,emissive:0x5a6d8c,emissiveIntensity:.35,fog:false}),0,0,z+.3,scene);
   cap.castShadow=false;cap.receiveShadow=false});
  return pts};
 ridge(-88,27,16,0x6d82a8,true);   // far ridge, hazier blue, snow caps
 ridge(-72,16,11,0x46597a,true);    // near ridge, darker
 // pine silhouette band at mountain foot
 for(let i=0;i<46;i++){const x=-62+rnd()*124,z=-50-rnd()*9,h=2.4+rnd()*2.2;
  if(Math.abs(x)<9)continue; // keep clock-tower vista clear
  const t=mesh(new THREE.ConeGeometry(.9+rnd()*.5,h,7),M(0x24382c,.95),x,h/2,z,scene);
  t.castShadow=false;t.receiveShadow=false}}
export function makeLighting(scene){ // warm practical key vs cold dusk + cool rim
 scene.add(new THREE.HemisphereLight(0x8fb0d8,0x3a4632,0.85));
 const moonL=new THREE.DirectionalLight(0xcfe0ff,1.5);moonL.position.set(-12,18,-8);moonL.castShadow=true;
 moonL.shadow.mapSize.set(2048,2048);Object.assign(moonL.shadow.camera,{left:-22,right:22,top:22,bottom:-22});moonL.shadow.bias=-0.0004;scene.add(moonL);
 const key=new THREE.PointLight(0xffb45e,55,30,1.7);key.position.set(4.5,4.2,6.5);scene.add(key);
 const rim=new THREE.DirectionalLight(0x9fc4ff,1.6);rim.position.set(-6,7,-14);scene.add(rim);
 const fill=new THREE.PointLight(0xffe2b8,12,18,1.8);fill.position.set(-3,3,8);scene.add(fill)}
export function makeHouse(scene,x,z,w,h,base,roof,ry,brick=false){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 const wt=wallTex(base,brick);wt.wrapS=wt.wrapT=THREE.RepeatWrapping;wt.repeat.set(2,2);
 mesh(new THREE.BoxGeometry(w,h,w*.85),new THREE.MeshStandardMaterial({map:wt,roughness:.92}),0,h/2,0,g);
 box(w+.16,.7,w*.85+.16,0x7d7466,0,.35,0,g);
 [-w/2+.13,w/2-.13].forEach(bx=>box(.25,h,.1,0x4c3826,bx,h/2,w*.43,g));
 box(w,.25,.1,0x4c3826,0,h-.35,w*.43,g);box(w,.2,.1,0x4c3826,0,h*.55,w*.43,g);
 prism(w+1,w*.6,w*.98,roof,0,h,0,g);
 cyl(.09,.09,w*.98,0x3c2c20,0,h+w*.6,0,g).rotation.x=Math.PI/2;
 box(.55,1.5,.55,0x8a5a48,w*.28,h+w*.5,-w*.15,g);box(.72,.22,.72,0x6e4638,w*.28,h+w*.5+.82,-w*.15,g);
 const cols=Math.max(2,Math.round(w/1.8)),rows=Math.max(2,Math.round(h/2.2));
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const wx=(i-(cols-1)/2)*(w/(cols+.2)),wy=1.6+j*(h-2.4)/Math.max(1,rows-1);
  if(j===0&&Math.abs(wx)<.85)continue;
  box(.8,1.08,.09,0xf2e8d4,wx,wy,w*.435,g);
  box(.63,.92,.06,rnd()<.8?winWarm:winCool,wx,wy,w*.46,g).castShadow=false;
  box(.06,.92,.05,0x5a4632,wx,wy,w*.485,g);box(.63,.06,.05,0x5a4632,wx,wy,w*.485,g);
  [-1,1].forEach(sd=>box(.3,.98,.05,[0x5c6e52,0x74504a,0x4e6070][Math.floor(rnd()*3)],wx+sd*.57,wy,w*.44,g));
  if(rnd()<.55){box(.82,.22,.3,0x5a4230,wx,wy-.64,w*.52,g);
   for(let f=0;f<5;f++){sph(.11,[0xc94f5e,0xe8e3f0,0xe0a13e][f%3],wx-.3+f*.15,wy-.47,w*.56,g);sph(.13,0x3f6b35,wx-.22+f*.15,wy-.54,w*.51,g)}}}
 box(1.05,2.0,.12,0x54382a,0,1.0,w*.44,g);cyl(.52,.52,.12,0x54382a,0,2.0,w*.44,g).rotation.x=Math.PI/2;
 sph(.07,M(0xf2c14e,.3,{metalness:.7}),.35,1.02,w*.54,g);box(1.55,.22,.85,0x8a8278,0,.11,w*.66,g);
 sph(.14,new THREE.MeshBasicMaterial({color:0xffd98a}),.88,2.35,w*.56,g).castShadow=false;return g}
export function makeClockTower(scene,x=-1,z=-36){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const st=wallTex('#cfc0a4',true);st.wrapS=st.wrapT=THREE.RepeatWrapping;st.repeat.set(2,5);
 mesh(new THREE.BoxGeometry(4.4,16,4.4),new THREE.MeshStandardMaterial({map:st,roughness:.95}),0,8,0,g);
 box(5.1,.8,5.1,0x8a7c66,0,16.2,0,g);
 const sp=mesh(new THREE.ConeGeometry(3.8,6,4),M(0x3f4c63,.8),0,19.6,0,g);sp.rotation.y=Math.PI/4;
 cyl(.06,.06,2.4,0xf2c14e,0,23.6,0,g);sph(.25,M(0xf2c14e,.3,{metalness:.7}),0,24.9,0,g);
 const ct=canvasTex(256,256,c=>{c.fillStyle='#f9e9c0';c.beginPath();c.arc(128,128,118,0,7);c.fill();
  c.strokeStyle='#4a3826';c.lineWidth=10;c.beginPath();c.arc(128,128,112,0,7);c.stroke();c.fillStyle='#4a3826';
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;c.beginPath();c.arc(128+Math.sin(a)*94,128-Math.cos(a)*94,7,0,7);c.fill()}
  c.lineWidth=13;c.lineCap='round';c.beginPath();c.moveTo(128,128);c.lineTo(178,72);c.stroke();
  c.lineWidth=9;c.beginPath();c.moveTo(128,128);c.lineTo(114,40);c.stroke()});
 mesh(new THREE.CircleGeometry(1.65,40),new THREE.MeshStandardMaterial({map:ct,emissive:0xffc766,emissiveIntensity:.85,emissiveMap:ct}),0,13.6,2.24,g).castShadow=false;
 for(let j=0;j<4;j++){box(.72,1.25,.08,0xf2e8d4,0,3.2+j*2.5,2.22,g);box(.54,1.06,.06,winWarm,0,3.2+j*2.5,2.26,g).castShadow=false}
 box(1.6,2.9,.14,0x4c3424,0,1.45,2.23,g);return g}
export function makeTree(scene,x,z,sc=1,aut=false){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(sc);scene.add(g);
 cyl(.15,.27,2.4,0x5a4230,0,1.2,0,g);
 [[0,3.7,0,1.55],[-.95,3.05,.2,1.05],[.95,3.15,-.15,1.12],[.2,4.65,-.2,1.05]].forEach((p,i)=>
  sph(p[3],M(aut?[0xb06a35,0xc07f3a,0x9a5a30,0xbd7438][i]:[0x2f5d33,0x38693a,0x2a5230,0x407040][i],.95),p[0],p[1],p[2],g,1,.92,1));return g}
export function makeFence(scene,x,z,len){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=Math.PI/2;scene.add(g);
 for(let i=0;i<len;i++){box(.14,.95,.05,0xe9e0cc,-len/2+i+.5,.48,0,g);mesh(new THREE.ConeGeometry(.11,.22,4),M(0xe9e0cc,.85),-len/2+i+.5,1.05,0,g)}
 box(len,.12,.05,0xd8cdb6,0,.72,-.05,g);box(len,.12,.05,0xd8cdb6,0,.3,-.05,g);return g}
export function makeLamp(scene,x,z){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 cyl(.05,.09,3.6,0x26262c,0,1.8,0,g);box(.34,.5,.34,new THREE.MeshBasicMaterial({color:0xffd98a}),0,3.82,0,g).castShadow=false;
 mesh(new THREE.ConeGeometry(.38,.34,4),M(0x26262c,.8),0,4.25,0,g);
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffbe6e,transparent:true,opacity:.45,depthWrite:false}));
 sp.scale.set(3,3,1);sp.position.y=3.82;g.add(sp);
 const p=new THREE.PointLight(0xffb45e,16,12,1.9);p.position.set(x,3.82,z);scene.add(p);return g}
// Feathered lamp-reflection streak: alpha strongest at lamp end (v=1), broken by
// horizontal dashes so it reads as light smeared on wet asphalt, not a rectangle.
function streakTex(){return canvasTex(128,256,x=>{const img=x.createImageData(128,256);
 for(let j=0;j<256;j++)for(let i=0;i<128;i++){const u=i/127,v=j/255; // canvas y down = v down
  const side=Math.pow(Math.max(0,1-Math.abs(u-.5)*2),1.8);
  const along=Math.pow(1-v,1.6); // bright at canvas top = far/lamp end, fading toward camera
  const breaks=.55+.45*Math.sin(j*.55+Math.sin(j*.13)*3)*Math.sin(j*.21+1.7);
  const a=Math.max(0,side*along*breaks)*255,k=(j*128+i)*4;
  img.data[k]=255;img.data[k+1]=196;img.data[k+2]=120;img.data[k+3]=a}
 x.putImageData(img,0,0)})}
// Irregular puddle outline (wobbly blob, never a perfect circle).
function puddleGeo(r){const sh=new THREE.Shape();
 for(let i=0;i<=28;i++){const a=i/28*Math.PI*2,w=1+.22*Math.sin(a*3+r*7)+.13*Math.sin(a*5+r*13);
  const px=Math.cos(a)*r*w,py=Math.sin(a)*r*.62*w;i?sh.lineTo(px,py):sh.moveTo(px,py)}
 return new THREE.ShapeGeometry(sh,4)}
export function makeStreet(scene){ // wet asphalt + grass + sidewalks + puddles/reflections
 const at=canvasTex(512,512,x=>{x.fillStyle='#2b2f36';x.fillRect(0,0,512,512);
  for(let i=0;i<12000;i++){x.fillStyle=['#33383f','#24282e','#3a4048','#2f343b'][i%4];x.fillRect(Math.random()*512,Math.random()*512,2,2)}});
 at.wrapS=at.wrapT=THREE.RepeatWrapping;at.repeat.set(3,16);
 const street=mesh(new THREE.PlaneGeometry(7.4,76),
  new THREE.MeshPhysicalMaterial({map:at,roughness:.48,metalness:.05,clearcoat:.55,clearcoatRoughness:.28}),0,0,-16,scene);
 street.rotation.x=-Math.PI/2;street.castShadow=false;
 const gt=canvasTex(512,512,x=>{x.fillStyle='#39582f';x.fillRect(0,0,512,512);
  for(let i=0;i<9000;i++){x.fillStyle=['#426636','#304d29','#4c7340'][i%3];x.fillRect(Math.random()*512,Math.random()*512,2,6)}});
 gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(20,20);
 const grass=mesh(new THREE.PlaneGeometry(140,140),new THREE.MeshStandardMaterial({map:gt,roughness:1}),0,-.03,-16,scene);
 grass.rotation.x=-Math.PI/2;grass.castShadow=false;
 [-4.6,4.6].forEach(x=>{box(1.9,.16,76,0x8f8a80,x,.06,-16,scene).castShadow=false;
  box(.24,.22,76,0x6f6a60,x>0?3.78:-3.78,.08,-16,scene).castShadow=false});
 const st=streakTex(),streaks=[];
 const streak=(x,lampZ,len,op)=>{const m=mesh(new THREE.PlaneGeometry(.8,len),
  new THREE.MeshBasicMaterial({map:st,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}),
  x,.02,lampZ+len/2-.4,scene); // extends from lamp toward camera, feathered
  m.rotation.x=-Math.PI/2;m.castShadow=false;m.receiveShadow=false;streaks.push([m,op,rnd()*6])};
 streak(3.0,1.4,6.5,.62);streak(-3.0,2.6,6,.58);streak(3.0,-7.2,7,.52);streak(-3.0,-6,6.5,.5);
 streak(3.0,-15.5,6,.42);streak(-3.0,-14.5,6,.4);
 const puddles=[[-1.6,4.5,1.5],[1.9,.5,1.1],[-.6,-6,1.8],[2.2,-12,1.4],[-2,-16,1.6],[-1.4,8.5,.95]];
 puddles.forEach(p=>{
  const m=mesh(puddleGeo(p[2]),new THREE.MeshPhysicalMaterial({color:0x2c3a4c,roughness:.06,metalness:.1,
   clearcoat:.9,clearcoatRoughness:.08,transparent:true,opacity:.58}),p[0],.015,p[1],scene);
  m.rotation.x=-Math.PI/2;m.castShadow=false;
  // soft sky sheen inside puddle
  const sheen=mesh(puddleGeo(p[2]*.72),new THREE.MeshBasicMaterial({color:0x8fb0d8,transparent:true,opacity:.07,
   blending:THREE.AdditiveBlending,depthWrite:false}),p[0]+.15,.022,p[1]-.1,scene);
  sheen.rotation.x=-Math.PI/2;sheen.castShadow=false;sheen.receiveShadow=false});
 // Rain ripples: expanding rings, concentrated in puddles, pure function of t.
 const ringGeo=new THREE.RingGeometry(.93,1,26),ripples=[];
 const addRipple=(x,z,maxR)=>{const m=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:0xcfe0f5,
   transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));
  m.rotation.x=-Math.PI/2;m.position.set(x,.03,z);scene.add(m);
  ripples.push({m,phase:rnd(),maxR,period:.75+rnd()*.5})};
 for(let i=0;i<70;i++){const p=puddles[i%puddles.length];
  addRipple(p[0]+(rnd()-.5)*p[2]*1.3,p[1]+(rnd()-.5)*p[2]*.8,.2+rnd()*.22)}
 for(let i=0;i<40;i++)addRipple((rnd()-.5)*6.6,9-rnd()*27,.16+rnd()*.18);
 const update=t=>{
  for(const r of ripples){const u=((t/r.period)+r.phase)%1,rad=.04+u*r.maxR;
   r.m.scale.set(rad,rad,1);r.m.material.opacity=.3*(1-u)*(u<.12?u/.12:1)}
  for(const [m,op,ph] of streaks)m.material.opacity=op*(.88+.12*Math.sin(t*7+ph))};
 update(0);return update}
export function makeRainFog(scene){ // falling streaks, pure function of t (parallel-render safe)
 const n=1300,pos=new Float32Array(n*6),drops=[],H=14;
 for(let i=0;i<n;i++){const z=14-rnd()*42,near=(z+28)/42; // nearer drops: longer + faster
  drops.push({x:(rnd()-.5)*28,z,phase:rnd(),speed:8.5+near*5+rnd()*2.5,len:.3+near*.38})}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const lines=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xcfe0f5,transparent:true,opacity:.27}));
 lines.frustumCulled=false;scene.add(lines);
 const fogs=[];
 for(let i=0;i<14;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xaec4e4,transparent:true,opacity:.07,depthWrite:false}));
  sp.scale.set(11+rnd()*8,3.2,1);sp.position.set((rnd()-.5)*16,.8+rnd()*1.4,-4-i*2.1);scene.add(sp);fogs.push([sp,sp.position.x,i])}
 const update=t=>{
  for(let i=0;i<n;i++){const d=drops[i];
   const y=H-(((d.phase*H+t*d.speed)%H)+H)%H; // falls, wraps to top
   const sway=Math.sin(t*.7+d.phase*9)*.15;
   pos.set([d.x+sway,y,d.z,d.x+sway+.09,y-d.len,d.z],i*6)} // slight wind slant
  g.attributes.position.needsUpdate=true;
  for(const [sp,x0,i] of fogs)sp.position.x=x0+Math.sin(t*.12+i*1.7)*1.6};
 update(0);return update}
// Full reusable set: street + houses (bigger than people) + tower + trees/fences/lamps
// Returns update(t): call every frame so rain falls and puddles ripple.
export function makeTownStreet(scene){makeSky(scene);makeMountains(scene);makeLighting(scene);const streetUp=makeStreet(scene);
 makeHouse(scene,-9,-4,5.6,7,'#f2e2bc',0x6e4a3a,.46);makeHouse(scene,9.2,-4.5,5.8,7.4,'#dfbda0',0x46536b,-.46,true);
 makeHouse(scene,-10,-10,6.2,8,'#ccd9ba',0x7a4a38,.32);makeHouse(scene,10.2,-10.5,6,7.6,'#f0dcb2',0x5d4a52,-.32);
 makeHouse(scene,-10.8,-18.5,6.8,8.6,'#e6cfae',0x64443c,.18,true);makeHouse(scene,11,-19,6.6,8.2,'#c8d8c2',0x46536b,-.18);
 makeHouse(scene,-7.5,-26,6.4,8,'#f2e2bc',0x6e4a3a,.07);makeHouse(scene,8,-26.5,6.8,8.6,'#dfbda0',0x54465a,-.06,true);
 makeClockTower(scene);
 makeTree(scene,-9.2,-7,.9);
 makeTree(scene,9.4,-7.5,.85);makeTree(scene,-10,-14.5,1.1);makeTree(scene,10.2,-15,1,true);
 makeFence(scene,-6,-.5,6);makeFence(scene,6,-.8,6);makeFence(scene,-6.2,-12,7);makeFence(scene,6.2,-12.5,7);
 [[-3.9,2.6],[3.9,1.4],[-3.9,-6],[3.9,-7.2],[-3.9,-14.5],[3.9,-15.5]].forEach(p=>makeLamp(scene,p[0],p[1]));
 const rainUp=makeRainFog(scene);
 return t=>{streetUp(t);rainUp(t)}}
