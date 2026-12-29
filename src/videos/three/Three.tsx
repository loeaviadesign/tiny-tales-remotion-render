import React, {useMemo} from "react";
import * as THREE from "three";
import {AbsoluteFill, useCurrentFrame, interpolate, spring, useVideoConfig} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";

// ---------- helpers ----------
const M=(c:string,r=0.75,e=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:0.05,emissive:c,emissiveIntensity:e});
function box(p:THREE.Object3D,w:number,h:number,d:number,c:string,x=0,y=0,z=0,ry=0,e=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M(c,0.8,e));m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;p.add(m);return m;}
function cyl(p:THREE.Object3D,rt:number,rb:number,h:number,c:string,x=0,y=0,z=0,e=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,20),M(c,0.7,e));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;p.add(m);return m;}
function sph(p:THREE.Object3D,r:number,c:string,x=0,y=0,z=0,e=0){const m=new THREE.Mesh(new THREE.SphereGeometry(r,18,14),M(c,0.6,e));m.position.set(x,y,z);m.castShadow=true;p.add(m);return m;}
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const seg=(t:number,a:number,b:number)=>clamp((t-a)/(b-a));
const ease=(x:number)=>x*x*(3-2*x);
const lerp=(a:number,b:number,x:number)=>a+(b-a)*x;

type Char={g:THREE.Group,armL:THREE.Group,armR:THREE.Group,legL:THREE.Group,legR:THREE.Group,head:THREE.Group,mouth:THREE.Mesh,teeth?:THREE.Mesh};
function character(o:{skin?:string,hair:string,top:string,bottom:string,skirt?:boolean,hat?:boolean,glasses?:boolean,beard?:boolean,twin?:boolean,longHair?:boolean,scarf?:string}):Char{
 const g=new THREE.Group();const skin=o.skin||"#ffd9c2";
 const legL=new THREE.Group(),legR=new THREE.Group();legL.position.set(-0.16,0.95,0);legR.position.set(0.16,0.95,0);g.add(legL,legR);
 box(legL,0.24,0.95,0.28,o.bottom,0,-0.45,0);box(legR,0.24,0.95,0.28,o.bottom,0,-0.45,0);
 box(legL,0.28,0.14,0.42,"#ffffff",0,-0.92,0.06);box(legR,0.28,0.14,0.42,"#ffffff",0,-0.92,0.06);
 if(o.skirt){const s=cyl(g,0.34,0.62,0.55,o.bottom,0,1.18,0);s.scale.z=0.8;}
 box(g,0.78,0.95,0.46,o.top,0,1.55,0);
 if(o.scarf)box(g,0.62,0.28,0.52,o.scarf,0,2.02,0);
 const armL=new THREE.Group(),armR=new THREE.Group();armL.position.set(-0.48,1.92,0);armR.position.set(0.48,1.92,0);g.add(armL,armR);
 box(armL,0.22,0.85,0.26,o.top,0,-0.36,0);box(armR,0.22,0.85,0.26,o.top,0,-0.36,0);
 box(armL,0.2,0.22,0.22,skin,0,-0.85,0);box(armR,0.2,0.22,0.22,skin,0,-0.85,0);
 const head=new THREE.Group();head.position.set(0,2.45,0);g.add(head);
 box(head,0.72,0.78,0.68,skin,0,0,0);
 // eyes / blush / mouth (front = +z)
 box(head,0.11,0.17,0.03,"#241726",-0.17,0.03,0.36);box(head,0.11,0.17,0.03,"#241726",0.17,0.03,0.36);
 box(head,0.04,0.05,0.035,"#ffffff",-0.14,0.08,0.37);box(head,0.04,0.05,0.035,"#ffffff",0.2,0.08,0.37);
 box(head,0.16,0.07,0.02,"#ffb3c2",-0.27,-0.14,0.36);box(head,0.16,0.07,0.02,"#ffb3c2",0.27,-0.14,0.36);
 const mouth=box(head,0.2,0.05,0.03,"#a34a5e",0,-0.22,0.36);
 const teeth=box(head,0.34,0.14,0.03,"#ffffff",0,-0.22,0.365);teeth.visible=false;
 if(o.glasses){box(head,0.3,0.24,0.03,"#241726",-0.18,0.03,0.37);box(head,0.3,0.24,0.03,"#241726",0.18,0.03,0.37);box(head,0.22,0.15,0.035,skin,-0.18,0.03,0.375);box(head,0.22,0.15,0.035,skin,0.18,0.03,0.375);box(head,0.11,0.17,0.04,"#241726",-0.17,0.03,0.39);box(head,0.11,0.17,0.04,"#241726",0.17,0.03,0.39);}
 if(o.beard)box(head,0.62,0.42,0.2,"#e8e8f0",0,-0.34,0.28);
 // hair
 box(head,0.8,0.3,0.76,o.hair,0,0.42,-0.02);box(head,0.8,0.42,0.18,o.hair,0,0.22,-0.32);
 if(o.twin){for(const s of[-1,1]){for(let i=0;i<5;i++)box(head,0.3,0.34,0.34,o.hair,s*0.52,0.25-i*0.32,-0.05+Math.sin(i)*0.03);}}
 if(o.longHair){box(head,0.84,1.25,0.22,o.hair,0,-0.35,-0.34);box(head,0.2,0.95,0.2,o.hair,-0.42,-0.25,0.12);box(head,0.2,0.95,0.2,o.hair,0.42,-0.25,0.12);}
 if(o.hat){cyl(head,0.42,0.46,0.22,"#ffffff",0,0.58,0);cyl(head,0.5,0.42,0.55,"#ffffff",0,0.95,0);sph(head,0.42,"#ffffff",0,1.22,0);}
 return{g,armL,armR,legL,legR,head,mouth,teeth};
}
function walk(c:Char,t:number,amp=0.55){const s=Math.sin(t*7);c.legL.rotation.x=s*amp;c.legR.rotation.x=-s*amp;c.armL.rotation.x=-s*amp*0.8;c.armR.rotation.x=s*amp*0.8;c.g.position.y=Math.abs(Math.cos(t*7))*0.06;}
function idle(c:Char,t:number){c.g.position.y=Math.sin(t*2)*0.02;c.armL.rotation.x=Math.sin(t*2)*0.06;c.armR.rotation.x=-Math.sin(t*2)*0.06;}
function hugPose(c:Char,k:number){c.armL.rotation.x=lerp(c.armL.rotation.x,-1.25,k);c.armR.rotation.x=lerp(c.armR.rotation.x,-1.25,k);c.armL.rotation.z=0.35*k;c.armR.rotation.z=-0.35*k;}
function wave(c:Char,t:number){c.armR.rotation.z=-2.6;c.armR.rotation.x=Math.sin(t*9)*0.45;c.armL.rotation.x=0.1;}
function dance(c:Char,t:number){const s=Math.sin(t*5.2);c.g.position.y=Math.abs(Math.sin(t*5.2))*0.16;c.g.rotation.y=s*0.35;c.armL.rotation.z=2.4+Math.sin(t*5.2)*0.5;c.armR.rotation.z=-2.4-Math.cos(t*5.2)*0.5;c.legL.rotation.x=s*0.5;c.legR.rotation.x=-s*0.5;c.head.rotation.z=s*0.12;}
function lights(g:THREE.Group,sky:string,amb=0.75,sun="#ffe3b3",si=2.2){g.add(new THREE.HemisphereLight(sky,"#3a2a4a",amb));const d=new THREE.DirectionalLight(sun,si);d.position.set(5,9,6);d.castShadow=true;d.shadow.mapSize.set(1024,1024);g.add(d);const p=new THREE.PointLight("#ffb36b",18,20);p.position.set(0,4,3);g.add(p);}
function building(g:THREE.Group,x:number,z:number,w:number,h:number,c:string,lit=true){box(g,w,h,1.6,c,x,h/2,z);box(g,w+0.3,0.3,1.9,"#2c2440",x,h+0.15,z);for(let i=0;i<Math.floor(h/1.1);i++)for(let j=0;j<Math.floor(w/0.85);j++){box(g,0.42,0.55,0.06,lit&&(i+j)%2?"#ffd98a":"#8fb7d9",x-w/2+0.55+j*0.85,0.8+i*1.1,z+0.84,0,lit&&(i+j)%2?0.55:0.05);}}
function lamp(g:THREE.Group,x:number,z:number){cyl(g,0.05,0.07,2.6,"#241726",x,1.3,z);sph(g,0.2,"#ffd98a",x,2.75,z,0.9);}
function bubbles(g:THREE.Group,t:number,n=14,cx=0){for(let i=0;i<n;i++){const ph=((t*0.14+i/n)%1);const s=sph(g,0.09+ (i%3)*0.05,i%2?"#ffe28a":"#aee9ff",cx+Math.sin(i*2.4+t)*1.4,1+ph*4.2,Math.cos(i*1.7)*0.7,0.8);s.material=(s.material as THREE.MeshStandardMaterial).clone();(s.material as THREE.MeshStandardMaterial).transparent=true;(s.material as THREE.MeshStandardMaterial).opacity=1-ph*0.7;}}
function clockTower(g:THREE.Group,x:number,z:number){box(g,2.2,7.5,2.2,"#4a5a8a",x,3.75,z);const roof=new THREE.Mesh(new THREE.ConeGeometry(1.9,2.4,4),M("#2c3560"));roof.position.set(x,8.7,z);roof.rotation.y=Math.PI/4;g.add(roof);const face=cyl(g,0.82,0.82,0.14,"#fff3d6",x,6.4,z+1.12,0.25);face.rotation.x=Math.PI/2;box(g,0.09,0.62,0.06,"#241726",x,6.62,z+1.22);const hand=box(g,0.5,0.09,0.06,"#241726",x+0.2,6.4,z+1.22);hand.rotation.z=-0.6;for(let i=0;i<4;i++)box(g,0.45,0.7,0.06,"#ffd98a",x,1.2+i*1.3,z+1.12,0,0.6);}

// ---------- 1 Blue Teeth ----------
function sceneBlue(t:number){const g=new THREE.Group();lights(g,"#ffe0c2",0.85,"#ffcf9e",2.4);
 if(t<7){ // overhead kitchen like still
  box(g,11,0.3,14,"#5a3420",0,-0.15,0);
  const pan=cyl(g,1.6,1.42,0.35,"#1c1c22",-0.85,0.2,-1.5);
  cyl(g,1.42,1.42,0.16,"#2456d6",-0.85,0.42,-1.5,0.08);
  for(let i=0;i<220;i++){const a=i*2.399,r=Math.sqrt((i%97)/97)*1.38;const gr=box(g,0.16,0.05,0.05,i%9?"#2f6bff":"#ffd23f",-0.85+Math.cos(a)*r*0.9,0.53,-1.5+Math.sin(a)*r,a);}
  const spoon=new THREE.Group();spoon.position.set(-0.85,0.75,-1.5);g.add(spoon);
  const handle=cyl(spoon,0.05,0.05,2.4,"#8a5a34",0.8,0.25,0);handle.rotation.z=1.15;sph(spoon,0.3,"#a06a3c",0,0,0).scale.set(1,0.35,1.3);
  spoon.rotation.y=t*2.6;spoon.position.x=-0.85+Math.cos(t*2.6)*0.5;spoon.position.z=-1.5+Math.sin(t*2.6)*0.55;
  // veg board
  box(g,2.1,0.14,3.4,"#7a4a28",-2.9,0.08,1.7,0.12);
  for(let i=0;i<7;i++){const c=cyl(g,0.3,0.3,0.09,"#bfe8a8",-3.25,0.2,0.45+i*0.38);c.rotation.x=0.2;}
  for(let i=0;i<6;i++)box(g,0.16,0.12,0.85,"#ff7a2f",-2.45,0.2,0.6+i*0.4,0.3);
  for(let i=0;i<5;i++)sph(g,0.22,"#e83a3a",-2.9,0.25,3.1-i*0.35);
  // red lunchbox + hands sealing
  const lidK=ease(seg(t,4.6,6.2));
  box(g,2.15,0.55,2.9,"#d81f36",1.55,0.3,1.55);
  const lid=box(g,2.3,0.3,3.05,"#f02840",1.55,lerp(1.7,0.72,lidK),1.55);lid.rotation.x=lerp(-0.5,0,lidK);
  for(const sx of[-0.55,0.55]){const hand=new THREE.Group();hand.position.set(1.55+sx,lerp(2.15,1.0,lidK),1.55+(sx>0?0.5:-0.4));g.add(hand);
   box(hand,0.75,0.2,1.05,"#f2c4a4",0,0,0);for(let f=0;f<4;f++){box(hand,0.14,0.14,0.75,"#f2c4a4",-0.27+f*0.18,-0.02,0.82);box(hand,0.12,0.16,0.18,"#241726",-0.27+f*0.18,0.02,1.2);}}
  bubbles(g,t*0.7,10,-1.1); // steam-ish sparkle
 } else if(t<12.6){ // office eat
  box(g,12,0.2,12,"#cbb79e",0,-0.1,0);box(g,12,7,0.3,"#e8eef4",0,3.5,-3.4);
  building(g,-4,-3.1,2.4,4.5,"#b9c9d9",false);building(g,4,-3.1,2.4,4.5,"#b9c9d9",false);
  box(g,3.6,0.18,1.5,"#8a5a34",0,1.05,0.7);box(g,0.18,1.05,1.3,"#6a4226",-1.6,0.5,0.7);box(g,0.18,1.05,1.3,"#6a4226",1.6,0.5,0.7);
  box(g,1.15,0.4,1.15,"#d81f36",0,1.35,0.65);cyl(g,0.42,0.42,0.12,"#2456d6",0,1.6,0.65,0.1);
  const c=character({hair:"#3a2418",longHair:true,top:"#7a4a9e",bottom:"#2c3560"});g.add(c.g);
  const wk=ease(seg(t,7,9));c.g.position.set(lerp(-3.4,0,wk),0,-0.55);c.g.rotation.y=lerp(1.2,0,wk);
  if(t<9)walk(c,t);else{idle(c,t);const bite=Math.max(0,Math.sin((t-9)*3.2));c.armR.rotation.x=-0.7-bite*0.9;c.head.rotation.x=bite*0.18;if(c.teeth){c.teeth.visible=t>11.4;(c.teeth.material as THREE.MeshStandardMaterial).color.set("#2f6bff");}}
 } else { // meeting blue teeth
  box(g,12,0.2,12,"#b8a88e",0,-0.1,0);box(g,12,7,0.3,"#dfe9f2",0,3.5,-3.6);
  box(g,5.6,0.2,1.8,"#6a4226",0,1.0,1.15);
  const hero=character({hair:"#3a2418",longHair:true,top:"#7a4a9e",bottom:"#2c3560"});hero.g.position.set(0,0,-0.35);hero.g.scale.setScalar(1.18);g.add(hero.g);
  const smile=ease(seg(t,12.9,13.7));if(hero.teeth){hero.teeth.visible=smile>0.2;hero.teeth.scale.set(1,smile*1.5,1);(hero.teeth.material as THREE.MeshStandardMaterial).color.set("#1e6bff");(hero.teeth.material as THREE.MeshStandardMaterial).emissiveIntensity=0.35;}
  const cover=ease(seg(t,15.2,16));hero.armR.rotation.x=lerp(0,-2.15,cover);hero.head.rotation.x=cover*0.25;hero.g.position.y=Math.sin(t*9)*0.02*(1-cover);
  for(const sx of[-1.95,1.95]){const o=character({hair:sx<0?"#241726":"#8a5a34",top:sx<0?"#2f7a8a":"#c25a3a",bottom:"#333a4a"});o.g.position.set(sx,0,-0.5);o.g.rotation.y=sx<0?0.5:-0.5;g.add(o.g);const react=ease(seg(t,14,14.7));o.g.position.y=react*Math.abs(Math.sin(t*8))*0.14;o.armL.rotation.z=react*2.2;o.armR.rotation.z=-react*2.2;o.head.rotation.z=react*0.18*(sx<0?1:-1);}
 }
 return g;}

// ---------- 2 Hug Dreams ----------
function town(g:THREE.Group,morning=false){lights(g,morning?"#ffe9c9":"#8a7ae0",morning?0.95:0.7,morning?"#fff0c9":"#ffb3d9",2.1);
 box(g,16,0.2,18,morning?"#8a9ab8":"#4a4a7a",0,-0.1,0);
 for(let i=0;i<90;i++){const x=-4+(i%10)*0.9,z=-4+Math.floor(i/10)*0.95;box(g,0.78,0.08,0.82,(i%3)?(morning?"#aab8cc":"#5d5d96"):"#7a7ab0",x,0.02,z);}
 clockTower(g,-1.7,-6.2);building(g,-4.6,-4.5,2.6,4.6,"#6a5a9e");building(g,4.4,-4.6,2.8,5.2,"#8a5a7a");building(g,3.2,-2.2,2,3.2,"#5a7aa8");building(g,-4.2,-1.6,2,3,"#7a6ab0");
 lamp(g,-3.1,0.6);lamp(g,3.1,0.2);lamp(g,-3.4,-3);lamp(g,3.5,-3.2);
 for(let i=0;i<26;i++)sph(g,0.05,"#ffffff",-5+((i*37)%100)/10,5.5+((i*53)%30)/10,-7,0.7);
}
function sceneHug(t:number){const g=new THREE.Group();const morning=t>=19.5;town(g,morning);
 const mina=character({hair:"#4fe3d0",twin:true,top:"#ffffff",bottom:"#2c3a8a",skirt:true});
 const grandpa=character({hair:"#d8d8e8",beard:true,glasses:true,top:"#26335e",bottom:"#1e2748",scarf:"#3550a8"});
 const young=character({hair:"#241726",top:"#26335e",bottom:"#1e2748",scarf:"#3550a8"});
 g.add(mina.g,grandpa.g);
 if(t<11){grandpa.g.position.set(0.95,0,-0.55);grandpa.g.rotation.y=-0.25;
  const wk=ease(seg(t,0.2,3.2));mina.g.position.set(lerp(-3.6,-0.25,wk),0,lerp(1.6,0.15,wk));mina.g.rotation.y=lerp(1.1,0.55,wk);
  if(t<3.2)walk(mina,t);else idle(mina,t);
  const hug1=ease(seg(t,3.4,4.1))*(1-ease(seg(t,5.4,6.1)));const hug2=ease(seg(t,6.8,7.5));
  const hug=Math.max(hug1,hug2);mina.g.position.x=lerp(mina.g.position.x,-0.05,hug);mina.g.position.z=lerp(mina.g.position.z,-0.05,hug);
  hugPose(mina,hug);hugPose(grandpa,hug);grandpa.g.position.y=Math.sin(t*3)*0.02;
  if(t>5.4&&t<6.8){mina.g.position.y=Math.abs(Math.sin(t*9))*0.13;mina.head.rotation.z=Math.sin(t*9)*0.14;} // laugh
  if(t>7.5)bubbles(g,t,18,0.4);
  if(t>9.6){mina.g.position.x=lerp(mina.g.position.x,-0.7,ease(seg(t,9.6,10.2)));mina.g.rotation.y=0;wave(mina,t);}
 } else if(t<16.5){ // dream young grandpa dance
  grandpa.g.visible=false;g.add(young.g);young.g.position.set(0.7,0,-0.6);dance(young,t);
  mina.g.position.set(-1.5,0,0.3);mina.g.rotation.y=0.7;idle(mina,t);mina.armL.rotation.x=-1.1;mina.armR.rotation.x=-1.1;mina.head.rotation.z=0.14;
  bubbles(g,t,22,0);
 } else { // morning dance together + vote pose
  grandpa.g.position.set(1.05,0,-0.3);grandpa.g.rotation.y=-0.3;
  const wk=ease(seg(t,16.5,18.6));mina.g.position.set(lerp(-3.8,-0.85,wk),0,lerp(1.8,0.1,wk));mina.g.rotation.y=lerp(1.1,0.25,wk);
  if(t<18.6)walk(mina,t,0.7);else if(t<23.5){dance(mina,t);dance(grandpa,t+0.4);}else{idle(mina,t);idle(grandpa,t);wave(mina,t);grandpa.armL.rotation.z=2.5;}
  bubbles(g,t,12,0);
 }
 return g;}

// ---------- 3 Last Bite ----------
function sceneBite(t:number){const g=new THREE.Group();lights(g,"#ffdcb3",0.8,"#ffb36b",2.0);
 box(g,13,0.2,13,"#4a2e20",0,-0.1,0);box(g,13,8,0.3,"#6a4630",0,4,-3.8);
 // window + rainy town
 box(g,4.6,5.2,0.16,"#2c3a5e",2.7,3.3,-3.55,0,0.12);
 building(g,1.6,-3.35,1.5,3.4,"#3a4a72");building(g,3.9,-3.35,1.7,4.2,"#2f3f66");
 for(let i=0;i<70;i++){const y=5.6-((t*1.7+i*0.37)%5);box(g,0.025,0.34,0.02,"#aedcff",0.7+((i*61)%42)/10,y,-3.38,0,0.5);}
 box(g,4.9,0.22,0.24,"#3a2418",2.7,6,-3.45);box(g,4.9,0.22,0.24,"#3a2418",2.7,0.7,-3.45);box(g,0.22,5.4,0.24,"#3a2418",0.45,3.3,-3.45);box(g,0.22,5.4,0.24,"#3a2418",4.95,3.3,-3.45);
 // shelves + lanterns
 for(let s=0;s<3;s++){box(g,2.6,0.14,0.7,"#3a2418",-3.9,2.2+s*1.25,-3.2);for(let i=0;i<4;i++)cyl(g,0.2,0.24,0.42,["#c25a3a","#e8dcc8","#5a8a6a","#d8a03a"][(s+i)%4],-4.9+i*0.65,2.5+s*1.25,-3.2);}
 for(const lx of[-2.6,0.2,3.4]){cyl(g,0.03,0.03,1.1,"#241726",lx,6.4,-1.6);const l=cyl(g,0.42,0.42,0.75,"#ffb36b",lx,5.65,-1.6,0.85);l.scale.z=0.85;}
 // table
 box(g,2.7,0.18,1.7,"#7a4a28",1.15,1.02,0.75);box(g,0.18,1,1.4,"#5a3420",0,0.5,0.75);box(g,0.18,1,1.4,"#5a3420",2.3,0.5,0.75);
 const girl=character({hair:"#16121e",longHair:true,top:"#1e1a26",bottom:"#241726"});g.add(girl.g);
 girl.g.position.set(1.6,0.18,0.35);girl.g.rotation.y=-0.35;
 girl.legL.rotation.x=-1.35;girl.legR.rotation.x=-1.35; // seated
 const chef=character({hair:"#16121e",hat:true,top:"#f4efe6",bottom:"#3a3a44"});g.add(chef.g);
 // glowing noodle plate follows chef then table
 const serve=ease(seg(t,1.2,5.2));const plate=new THREE.Group();g.add(plate);
 cyl(plate,0.62,0.45,0.16,"#f4efe6",0,0,0);cyl(plate,0.52,0.52,0.14,"#f0a83a",0,0.12,0,0.35);
 for(let i=0;i<26;i++){const a=i*2.4;const n=new THREE.Mesh(new THREE.TorusGeometry(0.16+(i%4)*0.07,0.035,8,20),M("#ffd98a",0.55,0.3));n.position.set(Math.cos(a)*0.2,0.22+(i%3)*0.04,Math.sin(a)*0.2);n.rotation.x=Math.PI/2;plate.add(n);}
 sph(plate,0.17,"#ff9a7a",-0.3,0.26,0.15);sph(plate,0.15,"#ffffff",0.32,0.26,-0.1);sph(plate,0.08,"#ffb020",0.32,0.34,-0.1,0.4);
 if(t<5.6){const wk=ease(seg(t,0.3,4.6));chef.g.position.set(lerp(-3.8,-0.55,wk),0,lerp(-1.4,0.45,wk));chef.g.rotation.y=lerp(1.2,0.65,wk);
  if(t<4.6)walk(chef,t,0.4);chef.armL.rotation.x=-1.25;chef.armR.rotation.x=-1.25;
  plate.position.set(chef.g.position.x+Math.sin(chef.g.rotation.y)*0.85,1.55+Math.sin(t*7)*0.03,chef.g.position.z+Math.cos(chef.g.rotation.y)*0.85);
 } else {chef.g.position.set(-0.75,0,0.35);chef.g.rotation.y=0.65;idle(chef,t);chef.armL.rotation.x=-0.5;chef.armR.rotation.x=-0.5;
  plate.position.set(lerp(0.15,1.05,ease(seg(t,5.6,6.4))),lerp(1.55,1.22,ease(seg(t,5.6,6.4))),0.8);}
 bubbles(g,t*0.8,10,1.05);
 // bite + memory glow
 const bite=ease(seg(t,8.2,9.4))*(1-ease(seg(t,11,12)));
 girl.armR.rotation.x=lerp(-0.4,-1.9,bite);girl.head.rotation.x=bite*0.22;
 if(bite>0.05){for(let i=0;i<7;i++)box(g,0.045,0.85*bite,0.045,"#ffd98a",1.15+Math.sin(i)*0.12,1.55+bite*0.4,0.72+Math.cos(i*2)*0.1,0,0.5);}
 const mem=ease(seg(t,9.8,10.8))*(1-ease(seg(t,12.2,13)));
 if(mem>0.02){const warm=new THREE.Group();warm.position.set(-2.2,0.4,-1.2);warm.scale.setScalar(0.82);g.add(warm);
  const gm=character({hair:"#d8d8e8",top:"#8a4a6a",bottom:"#5a3a5e",scarf:"#d8a03a"});gm.g.position.set(-0.7,0,0);warm.add(gm.g);gm.armL.rotation.x=-1.1;gm.armR.rotation.x=-1.1;
  const kid=character({hair:"#16121e",longHair:true,top:"#e86a8a",bottom:"#8a4a6a",skirt:true});kid.g.scale.setScalar(0.62);kid.g.position.set(0.75,0,0.2);warm.add(kid.g);hugPose(kid,0.7);
  cyl(warm,0.5,0.38,0.14,"#f4efe6",0,1.45,0.55);cyl(warm,0.42,0.42,0.12,"#f0a83a",0,1.56,0.55,0.5);
  const glow=sph(g,2.5,"#ffcf8a",-2.2,2.4,-1.4,0.25);(glow.material as THREE.MeshStandardMaterial).transparent=true;(glow.material as THREE.MeshStandardMaterial).opacity=mem*0.22;}
 if(t>12.8){girl.g.rotation.y=lerp(girl.g.rotation.y,0,ease(seg(t,12.8,13.5)));wave(girl,t);girl.head.rotation.z=0.1;}
 else if(t>12){girl.armL.rotation.x=-1.5;girl.head.rotation.z=0.12;} // hand to cheek wonder
 return g;}

const SCENES:{[k:string]:(t:number)=>THREE.Group}={BlueTeeth:sceneBlue,HugDreams:sceneHug,LastBite:sceneBite};
const CAMS:{[k:string]:(t:number)=>{p:[number,number,number],l:[number,number,number]}}={
 BlueTeeth:(t)=>t<7?{p:[lerp(0.4,0,seg(t,0,7)),lerp(9.5,8,seg(t,0,7)),lerp(6.5,5.2,seg(t,0,7))],l:[0,0,0.2]}:t<12.6?{p:[lerp(-2.5,1.8,seg(t,7,12.6)),3.1,7.6],l:[0,1.5,0]}:{p:[0,2.9,lerp(8.6,7.4,seg(t,12.6,19))],l:[0,1.9,0]},
 HugDreams:(t)=>({p:[Math.sin(t*0.22)*2.2,3.0,8.6],l:[0,2.1,-0.8]}),
 LastBite:(t)=>({p:[lerp(-2.2,1.6,seg(t,0,18)),3.0,8.4],l:[0.2,2.0,-0.6]}),
};
const CAPS:{[k:string]:[number,number,string,string?][]}={
 BlueTeeth:[[0,3.4,"My coworker stole my lunch","stole"],[3.8,6.6,"Day 42: I packed BLUE RICE","BLUE"],[6.8,9.9,"She smiled... with blue teeth","blue"],[10.2,12.4,"She confessed!","confessed"],[12.6,14.6,"Like and subscribe!","Like"],[14.8,18.9,"1 forgive her   2 report her","1"]],
 HugDreams:[[0,4.5,"Hug twice, swap dreams","twice"],[4.5,9.5,"Mina hugged Grandpa... twice","twice"],[9.5,11.5,"Like and subscribe!","Like"],[11.5,16.5,"She dreamed his young dance","dance"],[16.5,21.5,"They danced in the morning","danced"],[21.5,26.5,"1 hug again   2 keep the dream","1"]],
 LastBite:[[0,4.4,"Her favorite meal, served once","once"],[4.4,7.6,"Then its taste is forgotten","forgotten"],[7.6,10.6,"One bite... she remembered","remembered"],[10.6,12.4,"Like and subscribe!","Like"],[12.4,18,"1 finish it   2 save the bite","1"]],
};
const Inner:React.FC<{id:string}> =({id})=>{const f=useCurrentFrame();const t=f/30;const {camera,scene}=useThree();
 const world=useMemo(()=>{const g=new THREE.Group();return g;},[]);
 // rebuild each frame (deterministic, chunk-safe)
 while(world.children.length)world.remove(world.children[0]);
 world.add(SCENES[id](t));
 scene.background=new THREE.Color(id==="HugDreams"?(t>=19.5?"#ffd9a8":"#5a4a9e"):id==="LastBite"?"#2c1e2e":"#3a2418");
 scene.fog=new THREE.Fog(scene.background as THREE.Color,14,30);
 const c=CAMS[id](t);camera.position.set(...c.p);camera.lookAt(...c.l);
 return <primitive object={world} dispose={null}/>;};
export const ThreeShort:React.FC<{id:string}> =({id})=>{const f=useCurrentFrame();const t=f/30;const {fps}=useVideoConfig();
 const cap=CAPS[id].find(([a,b])=>t>=a&&t<b);
 const voteAt=id==="BlueTeeth"?14.8:id==="HugDreams"?21.5:19;
 return(<AbsoluteFill style={{background:"#241726"}}>
  <ThreeCanvas width={1080} height={1920} shadows gl={{antialias:true,stencil:false,powerPreference:"high-performance"}} camera={{fov:42,near:0.2,far:80}}>
   <Inner id={id}/>
  </ThreeCanvas>
  {cap?<div style={{position:"absolute",left:60,right:60,bottom:300,textAlign:"center",fontFamily:"Arial Black, Arial, sans-serif",fontWeight:900,fontSize:64,lineHeight:1.15,color:"#fff",WebkitTextStroke:"3px #14101e",textShadow:"0 6px 0 #14101e"}}>
   {cap[2].split(" ").map((w,i)=><span key={i} style={{color:cap[3]&&w.toLowerCase().includes(cap[3].toLowerCase())?"#ffd23f":"#fff"}}>{w} </span>)}
  </div>:null}
  {t>=voteAt?<div style={{position:"absolute",left:0,right:0,bottom:90,display:"flex",justifyContent:"center",gap:36}}>
   {["1","2"].map((n,i)=>{const pop=spring({frame:f-Math.round(voteAt*30)-i*14,fps,config:{damping:10,stiffness:200,mass:0.7}});
    return <div key={n} style={{transform:`scale(${pop})`,width:150,height:150,borderRadius:75,background:i?"#7ddfe8":"#ffd23f",border:"8px solid #14101e",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"Arial Black, Arial",fontWeight:900,fontSize:84,color:"#14101e"}}>{n}</div>;})}
  </div>:null}
 </AbsoluteFill>);};
