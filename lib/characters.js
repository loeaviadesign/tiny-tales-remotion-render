// Modern Roblox avatars: R15-style segmented blocky limbs (visible joints/gaps,
// block hands, boxy torso/head) + layered hair/clothes + beautiful anime face.
// Rig joints exposed so Remotion can pose per-frame as a pure function of frame.
import {THREE,M,mesh,box,cyl,sph,cap,faceTex,glowTex} from './core.js';
const SKIN=M(0xf6c9a8,.55);
function limbSegment(parent,x,y,z,w,len,d,col){ // joint group at pivot, segment hangs below
 const j=new THREE.Group();j.position.set(x,y,z);parent.add(j);
 box(w,len,d,col,0,-len/2,0,j);return j}
export function makeAvatar(o={}){const {hairCol=0x2a1610,topCol=0x7a1f2e,skirtCol=0x6d1a29,legCol=0x2b2026,
 shoeCol=0x3a1420,face={},skirt=true,fringe=true}=o;
 const g=new THREE.Group();const hair=M(hairCol,.3);
 // LEGS: hip -> upper leg -> knee gap -> lower leg -> block shoe (Roblox segments)
 const hips={};
 [-1,1].forEach(sd=>{const hip=limbSegment(g,sd*.21,1.58,0,.29,.62,.34,M(legCol,.7));
  const knee=limbSegment(hip,0,-.7,0,.26,.58,.3,M(legCol,.7));
  box(.3,.16,.5,M(shoeCol,.35),0,-.68,.09,knee);box(.32,.06,.52,M(0xf2ead8,.6),0,-.79,.09,knee);
  hips[sd<0?'L':'R']={hip,knee}});
 if(skirt){cyl(.44,.58,.58,M(skirtCol,.75),0,1.42,0,g,14); // faceted skirt = blocky read
  cyl(.58,.6,.09,M(skirtCol,.75),0,1.14,0,g,14)}
 // TORSO: boxy Roblox torso with layered jacket panels
 box(.88,1.08,.5,M(topCol,.72),0,2.18,0,g);
 box(.92,.18,.54,M(topCol,.72),0,2.66,0,g); // shoulder bar
 [-1,1].forEach(sd=>box(.1,.92,.06,M(topCol,.6),sd*.42,2.16,.3,g)); // jacket edges
 // ARMS: shoulder -> upper arm -> elbow gap -> forearm -> BLOCK hand (no fingers)
 const arms={};
 [-1,1].forEach(sd=>{const sh=limbSegment(g,sd*.58,2.62,0,.27,.56,.32,M(topCol,.72));
  sph(.16,M(topCol,.72),0,0,0,sh); // shoulder ball joint
  const el=limbSegment(sh,0,-.64,0,.24,.5,.28,M(topCol,.72));
  box(.25,.28,.27,SKIN,0,-.64,0,el); // blocky Roblox hand
  arms[sd<0?'L':'R']={sh,el}});
 // HEAD: boxy Roblox head, face plane, layered sculpted hair
 const headG=new THREE.Group();headG.position.set(0,2.78,0);g.add(headG);
 cyl(.16,.18,.22,SKIN,0,.02,0,headG);
 box(.84,.8,.8,SKIN,0,.48,0,headG);
 const fp=mesh(new THREE.PlaneGeometry(.84,.84),new THREE.MeshStandardMaterial({map:faceTex(face),transparent:true,roughness:.55}),0,.46,.41,headG);
 fp.castShadow=false;
 // hair: top cap wider than the head box (no corner poke-through, no forehead
 // blob) + thin swoop fringe above the brows + side locks that start INSIDE
 // the cap so they read as one hairstyle, not detached tubes.
 // Head box: centre y+.48, top y+.88, half-width .42, face plane z+.41, brows ~y+.63.
 const capY=fringe?.83:.92,capH=fringe?.3:.22; // no-fringe (under beanie): cap sits higher
 // under a beanie the cap must be narrower so its corners stay inside the dome
 box(fringe?.9:.84,capH,fringe?.88:.8,hair,0,capY,-.02,headG); // hairline y+.68 / y+.81
 sph(.44,hair,0,.9,-.04,headG,.98,.45,.92); // rounded crown, top ~y+1.1
 if(fringe){const fr=sph(.4,hair,-.05,.86,.26,headG,1.05,.3,.4);fr.rotation.z=.12; // swoop
  [-.27,0,.27].forEach(x=>sph(.15,hair,x,.74,.36,headG,1.1,.6,.55)); // scalloped hairline
  [-1,1].forEach(sd=>sph(.16,hair,sd*.42,.82,-.02,headG,1,.8,2.2))} // rounded top corners
 [-1,1].forEach(sd=>{
  const main=cap(.155,.95,hair,sd*.47,.18,.06,headG);main.rotation.z=sd*.05;main.scale.set(1.25,1,.75);
  const rear=cap(.13,.8,hair,sd*.46,.2,-.22,headG);rear.rotation.z=sd*.07;rear.scale.set(1.2,1,.75);
  const front=cap(.09,.55,hair,sd*.44,.28,.3,headG);front.rotation.z=sd*.04;front.scale.set(1.2,1,.7)});
 const back=cap(.34,1.0,hair,0,-.15,-.38,headG);back.scale.z=.55;
 const faceCache={};
 const rig={group:g,head:headG,arms,hips,
  // Face swaps (shock/worried/smile/soft): cached canvas textures, pure swap.
  setFace(f={}){const k=JSON.stringify(f);
   if(!faceCache[k])faceCache[k]=faceTex({...face,...f});
   if(fp.material.map!==faceCache[k]){fp.material.map=faceCache[k];fp.material.needsUpdate=true}
   return rig},
  // pose(t seconds, mode, style) — pure function, Remotion-safe (any frame order)
  // modes: idle|walk|wave|sit|drive|hug ; style: walk variant {speed,swing,lean}
  pose(t=0,mode='idle',style={}){const s=Math.sin(t*2.2);
   // Pure function: reset EVERY joint first. Branches only set some axes;
   // without this, values leak across shots (head yaw accumulated via +=
   // in scenes spun heads 360°, wave arm stayed raised, etc.).
   headG.rotation.set(0,0,0);
   [arms.L,arms.R].forEach(a=>{a.sh.rotation.set(0,0,0);a.el.rotation.set(0,0,0)});
   [hips.L,hips.R].forEach(h=>{h.hip.rotation.set(0,0,0);h.knee.rotation.set(0,0,0)});
   g.rotation.x=0; // lean reset (walk variants), never accumulates
   if(mode==='walk'){const sp=style.speed||7,sw=style.swing||1;
    const w=Math.sin(t*sp);
    hips.L.hip.rotation.x=w*.55*sw;hips.R.hip.rotation.x=-w*.55*sw;
    hips.L.knee.rotation.x=Math.max(0,-w)*.7;hips.R.knee.rotation.x=Math.max(0,w)*.7;
    arms.L.sh.rotation.x=-w*.5*sw;arms.R.sh.rotation.x=w*.5*sw;
    arms.L.el.rotation.x=-.3-Math.max(0,w)*.3;arms.R.el.rotation.x=-.3-Math.max(0,-w)*.3;
    g.position.y=Math.abs(Math.cos(t*sp))*.07;headG.rotation.z=w*.04;
    g.rotation.x=style.lean||0}
   else if(mode==='wave'){arms.R.sh.rotation.z=-2.5+Math.sin(t*6)*.35;arms.R.el.rotation.x=-.2;
    arms.L.sh.rotation.z=.22;headG.rotation.z=.08}
   else if(mode==='sit'){ // cafe chair: hips flexed, knees bent, feet down
    hips.L.hip.rotation.x=-1.45;hips.R.hip.rotation.x=-1.45;
    hips.L.knee.rotation.x=1.35;hips.R.knee.rotation.x=1.35;
    arms.L.sh.rotation.x=-.75;arms.R.sh.rotation.x=-.75; // forearms to table
    arms.L.el.rotation.x=-.55;arms.R.el.rotation.x=-.55;
    arms.L.sh.rotation.z=-.18;arms.R.sh.rotation.z=.18;
    headG.rotation.y=s*.08;g.position.y=-.92}
   else if(mode==='drive'){ // seated, both hands forward on wheel, steer sway
    hips.L.hip.rotation.x=-1.35;hips.R.hip.rotation.x=-1.35;
    hips.L.knee.rotation.x=1.15;hips.R.knee.rotation.x=1.15;
    const steer=Math.sin(t*1.7)*.14;
    arms.L.sh.rotation.x=-1.15+steer;arms.R.sh.rotation.x=-1.15-steer;
    arms.L.el.rotation.x=-.35;arms.R.el.rotation.x=-.35;
    arms.L.sh.rotation.z=-.32;arms.R.sh.rotation.z=.32;
    headG.rotation.y=Math.sin(t*1.7)*.1;g.position.y=-.78}
   else if(mode==='hug'){ // both arms forward+inward, gentle squeeze bob
    const sq=.06+Math.sin(t*3)*.03;
    arms.L.sh.rotation.x=-1.25;arms.R.sh.rotation.x=-1.25;
    arms.L.sh.rotation.z=.55+sq;arms.R.sh.rotation.z=-.55-sq;
    arms.L.el.rotation.x=-.5;arms.R.el.rotation.x=-.5;
    headG.rotation.z=.1;g.rotation.x=.07;g.position.y=Math.sin(t*3)*.02}
   else{arms.L.sh.rotation.z=-.3-s*.03;arms.R.sh.rotation.z=.3+s*.03;arms.L.sh.rotation.x=-.18;arms.R.sh.rotation.x=-.18;
    arms.L.el.rotation.x=-.35;arms.R.el.rotation.x=-.25;headG.rotation.y=s*.06;g.position.y=0}
   return rig}};
 rig.pose(0,'idle');return rig}
// Presets from Loge's storyboard (identity anchors, reusable across episodes)
export function makeLina(){const r=makeAvatar({hairCol:0x2a1610,topCol:0x7a1f2e,skirtCol:0x6d1a29,
 legCol:0x2b2026,shoeCol:0x3a1420,face:{mouth:'worried',brow:'worried'}});const g=r.group;
 const shirt=mesh(new THREE.CircleGeometry(.3,3),M(0xfff6e8,.7),0,2.3,.3,g);shirt.rotation.z=Math.PI;shirt.scale.set(.85,1.5,1);shirt.castShadow=false;
 [-1,1].forEach(sd=>{const col=box(.24,.34,.05,M(0xfff6e8,.7),sd*.18,2.56,.3,g);col.rotation.z=sd*-.5});
 [.3,.06,-.18].forEach(dy=>sph(.05,M(0xf2c14e,.25,{metalness:.8}),0,2.18+dy,.32,g));
 const bowM=M(0x8e2438,.5); // big burgundy bow, left side, seated on the hair crown
 // Parent bow to HEAD (headG origin y2.78) so it turns with the head.
 [-1,1].forEach(sd=>{const loop=sph(.19,bowM,-.36+sd*.19,1.10,.28,r.head,1.25,.62,.42);loop.rotation.z=sd*.45});
 sph(.12,bowM,-.35,1.08,.32,r.head);
 [-1,1].forEach(sd=>{const tail=box(.16,.36,.06,bowM,-.38+sd*.13,.80,.3,r.head);tail.rotation.z=sd*.22});
 return r}
export function makeNora(){const r=makeAvatar({hairCol:0xe8c47e,topCol:0xf0e4cc,skirtCol:0xe6d6b8,
 legCol:0x4a3a34,shoeCol:0x5a4230,fringe:false,face:{mouth:'smile',brow:'soft',iris:'#7a5a2a'}});const g=r.group;
 const knit=M(0x8f959e,.95); // grey knit, reads grey (not white) under warm lamps
 // Beanie sits ON the head, never through it: head top y3.66, half-width .42,
 // corner radius .58. Brim is a torus ring (outer .63, bottom-front y3.53,
 // above the brows ~y3.41); dome is a lathe shell wider than the head corners.
 // Parent beanie to HEAD (headG origin y2.78) so it turns with the head.
 const brim=mesh(new THREE.TorusGeometry(.52,.11,14,36),knit,0,.86,0,r.head);brim.rotation.x=Math.PI/2;
 const domePts=[[.6,.82],[.59,.98],[.53,1.12],[.4,1.22],[.22,1.29],[.001,1.31]]
  .map(p=>new THREE.Vector2(p[0],p[1]));
 mesh(new THREE.LatheGeometry(domePts,36),knit,0,0,0,r.head);
 sph(.13,knit,0,1.35,0,r.head); // pom
 const scarf=mesh(new THREE.TorusGeometry(.3,.1,12,26),M(0xf7efdc,.95),0,2.78,.02,g);scarf.rotation.x=Math.PI/2.25;
 box(.34,.7,.08,M(0xf7efdc,.95),.22,2.32,.32,g).rotation.z=-.1;
 [.28,.02,-.24].forEach(dy=>sph(.045,M(0x8a6a44,.4),0,2.18+dy,.32,g));return r}
// Hooded stranger: distant still silhouette, glowing eyes, purple pendant only.
export function makeStranger(){const g=new THREE.Group();const cloak=M(0x1c1a26,.9);
 cyl(.42,.62,1.5,cloak,0,1.55,0,g,10);box(.78,1.0,.5,cloak,0,2.35,0,g);[-1,1].forEach(sd=>{box(.28,.95,.32,cloak,sd*.55,2.15,0,g);box(.3,1.15,.34,cloak,sd*.22,.58,0,g)});
 box(.62,.68,.62,M(0x0a0a12,.9),0,2.86,.02,g); // shadow face inside the hood
 // Rounded hood (no cone/triangle): dome over the head + rim ring framing the
 // shadow face + frustum drape flaring into the shoulders.
 sph(.5,cloak,0,3.04,-.1,g,.98,1.08,.98);
 cyl(.48,.64,.55,cloak,0,2.58,-.04,g,18); // drape to shoulders
 [-1,1].forEach(sd=>sph(.045,new THREE.MeshBasicMaterial({color:0xd8c8ff}),sd*.13,2.92,.38,g).castShadow=false);
 sph(.08,new THREE.MeshBasicMaterial({color:0xa86bff}),0,2.1,.44,g).castShadow=false;
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0x9b5cff,transparent:true,opacity:.55,depthWrite:false}));
 sp.scale.set(1.4,1.4,1);sp.position.set(0,2.1,.52);g.add(sp);
 return {group:g,pose:()=>{}}}
