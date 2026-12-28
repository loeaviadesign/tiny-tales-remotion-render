// Free Roblox library v1 — core helpers (three.js). No paid kits, no ripped assets.
import * as THREE from 'three';
export { THREE };
export const M=(col,rough=.8,extra={})=>new THREE.MeshStandardMaterial({color:col,roughness:rough,metalness:0,...extra});
export function mesh(geo,mat,x=0,y=0,z=0,p){const m=new THREE.Mesh(geo,typeof mat==='number'?M(mat):mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;if(p)p.add(m);return m}
export const box=(w,h,d,col,x,y,z,p)=>mesh(new THREE.BoxGeometry(w,h,d),col,x,y,z,p);
export const cyl=(rt,rb,h,col,x,y,z,p,seg=24)=>mesh(new THREE.CylinderGeometry(rt,rb,h,seg),col,x,y,z,p);
export const sph=(rad,col,x,y,z,p,sx=1,sy=1,sz=1)=>{const m=mesh(new THREE.SphereGeometry(rad,28,20),col,x,y,z,p);m.scale.set(sx,sy,sz);return m};
export const cap=(rad,len,col,x,y,z,p)=>mesh(new THREE.CapsuleGeometry(rad,len,6,14),col,x,y,z,p);
export function canvasTex(w,h,draw){const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
export const glowTex=()=>canvasTex(256,256,x=>{const g=x.createRadialGradient(128,128,8,128,128,128);
 g.addColorStop(0,'rgba(255,220,160,.9)');g.addColorStop(.4,'rgba(255,190,110,.28)');g.addColorStop(1,'rgba(255,180,90,0)');x.fillStyle=g;x.fillRect(0,0,256,256)});
// Beautiful anime face on transparent canvas: big eyes, lashes, blush, glossy lips.
export function faceTex({iris='#6b3a22',mouth='worried',brow='worried'}={}){return canvasTex(512,512,x=>{
 x.clearRect(0,0,512,512);
 const eye=cx=>{x.fillStyle='#fff';x.beginPath();x.ellipse(cx,238,52,62,0,0,7);x.fill();
  const g=x.createRadialGradient(cx,225,6,cx,242,46);g.addColorStop(0,'#a06840');g.addColorStop(.55,iris);g.addColorStop(1,'#2a160c');
  x.fillStyle=g;x.beginPath();x.ellipse(cx,242,40,50,0,0,7);x.fill();
  x.fillStyle='#160b06';x.beginPath();x.ellipse(cx,246,19,26,0,0,7);x.fill();
  x.fillStyle='#fff';x.beginPath();x.arc(cx-14,222,11,0,7);x.fill();x.beginPath();x.arc(cx+15,262,6,0,7);x.fill();
  x.strokeStyle='#241016';x.lineWidth=13;x.lineCap='round';x.beginPath();x.ellipse(cx,232,54,60,0,Math.PI*1.08,Math.PI*1.95);x.stroke();
  x.lineWidth=9;x.beginPath();x.moveTo(cx+(cx<256?-50:50),212);x.lineTo(cx+(cx<256?-78:78),192);x.stroke()};
 eye(158);eye(354);
 x.strokeStyle='#4a2a1c';x.lineWidth=11;x.lineCap='round';
 const by=brow==='worried'?[158,138,162]:[150,132,148];
 x.beginPath();x.moveTo(104,by[0]);x.quadraticCurveTo(158,by[1],214,by[2]);x.stroke();
 x.beginPath();x.moveTo(298,by[2]);x.quadraticCurveTo(354,by[1],408,by[0]);x.stroke();
 [[118,322],[394,322]].forEach(p=>{const g=x.createRadialGradient(p[0],p[1],4,p[0],p[1],52);
  g.addColorStop(0,'rgba(244,130,140,.55)');g.addColorStop(1,'rgba(244,130,140,0)');x.fillStyle=g;
  x.beginPath();x.ellipse(p[0],p[1],54,30,0,0,7);x.fill()});
 x.strokeStyle='rgba(170,105,80,.8)';x.lineWidth=6;x.beginPath();x.moveTo(258,292);x.quadraticCurveTo(250,312,260,318);x.stroke();
 if(mouth==='smile'){x.fillStyle='#c65a68';x.beginPath();x.ellipse(256,362,42,20,0,0,Math.PI);x.fill();
  x.fillStyle='rgba(255,255,255,.75)';x.beginPath();x.ellipse(242,356,16,6,-.3,0,7);x.fill()}
 else{x.fillStyle='#b84f5e';x.beginPath();x.ellipse(256,366,34,13,0,0,7);x.fill();
  x.fillStyle='rgba(255,255,255,.8)';x.beginPath();x.ellipse(244,361,13,5,-.3,0,7);x.fill();
  x.strokeStyle='rgba(120,45,55,.8)';x.lineWidth=5;x.beginPath();x.moveTo(224,366);x.lineTo(288,366);x.stroke()}})}
export function contactShadow(scene,x,z,rx,rz,op=.42){const m=mesh(new THREE.CircleGeometry(1,26),
 new THREE.MeshBasicMaterial({color:0x0a0e18,transparent:true,opacity:op,depthWrite:false}),x,.025,z,scene);
 m.rotation.x=-Math.PI/2;m.scale.set(rx,rz,1);m.castShadow=false;m.receiveShadow=false;return m}
// Step-8 post: vignette + film grain drawn over renderer canvas.
export function postGrade(canvas,renderer,W,H){const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
 const vg=x.createRadialGradient(W/2,H*.46,H*.28,W/2,H*.52,H*.78);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(6,8,20,.42)');x.fillStyle=vg;x.fillRect(0,0,W,H);
 for(let i=0;i<7000;i++){x.fillStyle=`rgba(255,255,255,${Math.random()*.05})`;x.fillRect(Math.random()*W,Math.random()*H,1.4,1.4)}
 const ctx=canvas.getContext('2d');ctx.drawImage(renderer.domElement,0,0);ctx.drawImage(cv,0,0)}
