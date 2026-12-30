// DOORWAY EXPLAINER — "Why you forget why you walked into a room"
// Approved still (Loge حلو): teal-hoodie girl, bun, warm sunset living room,
// doorway foreground, thought cloud with charger dissolving into sparkles,
// glowing brain bubbles. Real animation (NOT still-shake): she walks through
// the doorway, bubble dissolves ON the word "gone" (~2.6s), brain bubbles
// pulse, doorway glows as a "new chapter", hero like/subscribe wave mid-story,
// she walks BACK and the thought reforms, charger reveal, 1/2 vote ending.
// Strong modules paint/shade/lights/grade/ink/lensblur (ink -> lens DOF ->
// bloom -> Neutral tonemap -> grade, MSAA4). Scene built ONCE, transforms only.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { ctex, rep, rng, jit } from "./paint";
import { twoTone, TONE, untone } from "./shade";
import { LIGHTS } from "./lights";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;

const matCache = new Map<string, THREE.Material>();
function lam(color: string, map?: THREE.Texture | null, emissive = 0): THREE.MeshLambertMaterial {
  const key = color + "|" + (map?.uuid ?? "") + "|" + emissive;
  let m = matCache.get(key) as THREE.MeshLambertMaterial;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial({
      color, map: map ?? null,
      emissive: new THREE.Color(color), emissiveIntensity: emissive,
      emissiveMap: emissive > 0 ? (map ?? null) : null,
    }));
    matCache.set(key, m);
  }
  return m;
}
function rbox(p: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material,
  x = 0, y = 0, z = 0, r = 0.03): THREE.Mesh {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) / 2.01)), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
}
function box(p: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
}
function cyl(p: THREE.Object3D, rt: number, rb: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, n = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, n), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
}
function sph(p: THREE.Object3D, r: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mat);
  m.position.set(x, y, z); m.castShadow = true; p.add(m); return m;
}

// ---------- painted textures ----------
function clothTex(key: string, base: string, line: string, rib = false) {
  return ctex("dcloth" + key, 512, 512, (g, r) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { g.fillStyle = jit(r, base, 0.07, 4, 0.1);
      g.fillRect(r() * 512, r() * 512, 3 + r() * 9, 2 + r() * 5); }
    g.strokeStyle = line; g.globalAlpha = 0.32;
    if (rib) { g.lineWidth = 5; for (let x = 8; x < 512; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } }
    else { g.lineWidth = 3; for (let y = 10; y < 512; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } }
    g.globalAlpha = 1;
  });
}
function woodTex() {
  return ctex("dwood", 1024, 1024, (g, r) => {
    g.fillStyle = "#a86a3e"; g.fillRect(0, 0, 1024, 1024);
    for (let p = 0; p < 8; p++) {
      g.fillStyle = jit(r, "#b57645", 0.1, 8, 0.16); g.fillRect(0, p * 128, 1024, 128);
      g.strokeStyle = "rgba(90,50,25,.55)"; g.lineWidth = 4;
      g.beginPath(); g.moveTo(0, p * 128); g.lineTo(1024, p * 128); g.stroke();
      for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(120,70,35,${0.12 + r() * 0.2})`; g.lineWidth = 2 + r() * 3;
        const y = p * 128 + r() * 128; g.beginPath(); g.moveTo(0, y);
        g.bezierCurveTo(300, y + (r() - 0.5) * 16, 700, y + (r() - 0.5) * 16, 1024, y); g.stroke(); }
    }
  });
}
function rugTex() {
  return ctex("drug", 1024, 640, (g, r) => {
    g.fillStyle = "#e8d9c2"; g.fillRect(0, 0, 1024, 640);
    const cols = ["#c96a4a", "#d9a05a", "#8a9a7a", "#b85a6a"];
    for (let i = 0; i < 7; i++) { g.fillStyle = cols[i % 4]; g.globalAlpha = 0.75;
      g.fillRect(40 + i * 8, 40 + i * 8, 1024 - 80 - i * 16, 640 - 80 - i * 16);
      g.fillStyle = "#e8d9c2"; g.fillRect(58 + i * 8, 58 + i * 8, 1024 - 116 - i * 16, 640 - 116 - i * 16); }
    g.globalAlpha = 1;
    for (let i = 0; i < 260; i++) { g.fillStyle = cols[i % 4];
      const x = 90 + r() * 844, y = 90 + r() * 460;
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-9, -9, 18, 18); g.restore(); }
  });
}
function sunsetTex() {
  return ctex("dsunset", 1024, 768, (g, r) => {
    const grad = g.createLinearGradient(0, 0, 0, 768);
    grad.addColorStop(0, "#f2a8c8"); grad.addColorStop(0.45, "#ffb36b");
    grad.addColorStop(0.75, "#ffd98a"); grad.addColorStop(1, "#ffe9b8");
    g.fillStyle = grad; g.fillRect(0, 0, 1024, 768);
    const sun = g.createRadialGradient(700, 470, 20, 700, 470, 260);
    sun.addColorStop(0, "rgba(255,250,220,1)"); sun.addColorStop(0.25, "rgba(255,220,150,.85)");
    sun.addColorStop(1, "rgba(255,200,120,0)");
    g.fillStyle = sun; g.fillRect(0, 0, 1024, 768);
    g.fillStyle = "#fff6da"; g.beginPath(); g.arc(700, 470, 72, 0, 7); g.fill();
    g.fillStyle = "rgba(255,190,170,.8)";
    for (let i = 0; i < 9; i++) { const y = 90 + r() * 300, x = r() * 900;
      g.beginPath(); g.ellipse(x, y, 120 + r() * 130, 22 + r() * 18, 0, 0, 7); g.fill(); }
    g.fillStyle = "#7a5a6e"; // rooftops silhouette
    g.beginPath(); g.moveTo(0, 768); g.lineTo(0, 620); g.lineTo(150, 540); g.lineTo(310, 620);
    g.lineTo(470, 560); g.lineTo(640, 640); g.lineTo(820, 570); g.lineTo(1024, 650); g.lineTo(1024, 768);
    g.closePath(); g.fill();
    g.fillStyle = "#5e4460";
    for (const [x, y] of [[210, 600], [560, 620], [880, 630]]) g.fillRect(x, y, 26, 90);
    g.fillStyle = "#ffd98a";
    for (let i = 0; i < 26; i++) g.fillRect(r() * 1000, 630 + r() * 110, 12, 16);
  });
}
function brainTex() {
  return ctex("dbrain", 256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = "#ffe9b8"; g.lineWidth = 7; g.lineCap = "round";
    g.shadowColor = "#ffb36b"; g.shadowBlur = 16;
    g.beginPath(); // brain outline-ish cloud of arcs
    g.arc(128, 128, 78, Math.PI * 0.95, Math.PI * 1.95);
    g.arc(168, 108, 46, Math.PI * 1.5, Math.PI * 0.35);
    g.arc(150, 168, 44, Math.PI * 1.9, Math.PI * 0.9);
    g.arc(96, 172, 42, Math.PI * 0.4, Math.PI * 1.35);
    g.stroke();
    g.lineWidth = 5;
    for (const [x, y, r2, a0, a1] of [[100, 105, 26, 0.4, 2.6], [152, 96, 22, 2.8, 5.4],
      [128, 140, 28, 3.4, 6.0], [96, 152, 18, 0.2, 2.4], [162, 146, 18, 2.6, 5.2]] as const) {
      g.beginPath(); g.arc(x, y, r2, a0, a1); g.stroke(); }
    g.beginPath(); g.moveTo(128, 58); g.quadraticCurveTo(118, 128, 128, 196); g.stroke();
  });
}
function glowTex() {
  return ctex("dglow", 256, 256, (g) => {
    const grad = g.createRadialGradient(128, 128, 4, 128, 128, 128);
    grad.addColorStop(0, "rgba(255,230,170,1)"); grad.addColorStop(0.35, "rgba(255,190,110,.55)");
    grad.addColorStop(1, "rgba(255,170,90,0)");
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  });
}
function heartTex() {
  return ctex("dheart", 256, 256, (g) => {
    g.clearRect(0, 0, 256, 256); g.fillStyle = "#ff5a7a";
    g.shadowColor = "#ff8aa8"; g.shadowBlur = 30;
    g.beginPath(); g.moveTo(128, 224);
    g.bezierCurveTo(30, 150, 42, 52, 96, 52); g.bezierCurveTo(118, 52, 128, 70, 128, 84);
    g.bezierCurveTo(128, 70, 138, 52, 160, 52); g.bezierCurveTo(214, 52, 226, 150, 128, 224);
    g.fill();
    g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.ellipse(92, 92, 20, 13, -0.6, 0, 7); g.fill();
  });
}

// ---------- girl (teal hoodie, bun, jeans — matching still) ----------
type Char = { g: THREE.Group; armL: THREE.Group; armR: THREE.Group; foreL: THREE.Group; foreR: THREE.Group;
  legL: THREE.Group; legR: THREE.Group; head: THREE.Group; torso: THREE.Group;
  jaw: THREE.Mesh; mouthCavity: THREE.Mesh; mouthTongue: THREE.Mesh; mouthTeeth: THREE.Mesh;
  mouthClosed: THREE.Mesh };
function girl(): Char {
  const g = new THREE.Group();
  const skin = lam("#f6c9a8");
  const hoodie = lam("#ffffff", clothTex("hoodie", "#2f9aa8", "#1f7a88"));
  const hoodieDark = lam("#ffffff", clothTex("hoodied", "#278794", "#1a6a78"));
  const jeans = lam("#ffffff", clothTex("jeans", "#5a7ab0", "#42609a"));
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.16, 1.14, 0); legR.position.set(0.16, 1.14, 0); g.add(legL, legR);
  for (const leg of [legL, legR]) {
    rbox(leg, 0.26, 1.04, 0.3, jeans, 0, -0.5, 0, 0.07);
    rbox(leg, 0.27, 0.14, 0.3, lam("#4a6a9e"), 0, -0.98, 0, 0.04); // cuff
    rbox(leg, 0.27, 0.14, 0.46, lam("#f2ede6"), 0, -1.08, 0.08, 0.05); // sneaker
    rbox(leg, 0.28, 0.05, 0.48, lam("#d8cfc2"), 0, -1.14, 0.08, 0.02);
  }
  const torso = new THREE.Group(); g.add(torso);
  rbox(torso, 0.66, 0.9, 0.48, hoodie, 0, 1.72, 0, 0.12); // hoodie body
  rbox(torso, 0.68, 0.16, 0.5, hoodieDark, 0, 1.32, 0, 0.05); // hem
  rbox(torso, 0.44, 0.3, 0.08, hoodieDark, 0, 1.52, 0.26, 0.04); // kangaroo pocket
  const hood = cyl(torso, 0.3, 0.38, 0.3, hoodieDark, 0, 2.1, -0.17); hood.scale.z = 0.8;
  for (const sx of [-1, 1]) { // drawstrings
    const s = cyl(torso, 0.022, 0.022, 0.42, lam("#bfe8ec"), sx * 0.11, 1.94, 0.27);
    s.rotation.z = sx * 0.1; sph(torso, 0.04, lam("#bfe8ec"), sx * 0.13, 1.72, 0.27);
  }
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 28, Math.PI), lam("#d8a03a", null, 0.35));
  chain.position.set(0, 2.14, 0.24); chain.rotation.set(0.35, 0, Math.PI); torso.add(chain);
  sph(torso, 0.045, lam("#ffd23f", null, 0.5), 0, 1.94, 0.28);
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(-0.42, 2.06, 0); armR.position.set(0.42, 2.06, 0); torso.add(armL, armR);
  const foreL = new THREE.Group(), foreR = new THREE.Group();
  for (const [arm, fore] of [[armL, foreL], [armR, foreR]] as const) {
    sph(arm, 0.15, hoodie, 0, 0, 0).scale.set(1, 0.9, 1); // shoulder ball
    rbox(arm, 0.24, 0.58, 0.28, hoodie, 0, -0.27, 0, 0.09); // upper sleeve
    fore.position.set(0, -0.55, 0); arm.add(fore); // elbow pivot (hand-to-head pose)
    rbox(fore, 0.22, 0.42, 0.26, hoodie, 0, -0.18, 0, 0.08); // forearm sleeve
    rbox(fore, 0.23, 0.14, 0.27, hoodieDark, 0, -0.4, 0, 0.05); // cuff
    const hand = sph(fore, 0.11, skin, 0, -0.56, 0.02); hand.scale.set(0.85, 1.15, 0.55);
    for (let fi = 0; fi < 4; fi++) { // simple fingers, no mitten slab
      const fg = cyl(fore, 0.02, 0.016, 0.11, skin, -0.055 + fi * 0.037, -0.68, 0.03);
      fg.rotation.x = 0.25;
    }
  }
  // smartwatch on left wrist (still detail)
  rbox(foreL, 0.19, 0.08, 0.23, lam("#f2ede6"), 0, -0.46, 0, 0.04);
  rbox(foreL, 0.12, 0.04, 0.15, lam("#241726", null, 0.4), 0, -0.46, 0.13, 0.02);
  cyl(torso, 0.11, 0.13, 0.3, skin, 0, 2.26, 0.02); // neck (head must not float)
  const head = new THREE.Group(); head.position.set(0, 2.66, 0); torso.add(head);
  // OVAL Pixar-style head (still), NOT a flat-faced box: skull + jaw + cheeks,
  // real 3D eyes/brows/nose/mouth so the face survives camera moves.
  const skull = sph(head, 0.37, skin, 0, 0.02, 0); skull.scale.set(0.88, 1.08, 0.92);
  const jaw = sph(head, 0.27, skin, 0, -0.24, 0.04); jaw.scale.set(0.8, 0.78, 0.82);
  for (const sx of [-1, 1]) {
    const cheek = sph(head, 0.085, lam("#efa58e", null, 0.08), sx * 0.19, -0.13, 0.27);
    cheek.scale.set(1, 0.52, 0.35); // blush
    const ear = sph(head, 0.11, skin, sx * 0.32, -0.06, 0); ear.scale.set(0.35, 0.62, 0.5);
    const earring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 20), lam("#d8a03a", null, 0.4));
    earring.position.set(sx * 0.33, -0.2, 0.03); head.add(earring);
    // big brown eye looking up-right (still gaze), layered spheres
    const white = sph(head, 0.088, lam("#ffffff", null, 0.18), sx * 0.135, 0.03, 0.3);
    white.scale.set(0.86, 1.28, 0.42);
    const iris = sph(head, 0.05, lam("#6a3a22", null, 0.1), sx * 0.135 + 0.022, 0.062, 0.335);
    iris.scale.set(0.92, 1.3, 0.4);
    const pupil = sph(head, 0.026, lam("#140a04"), sx * 0.135 + 0.024, 0.062, 0.355);
    pupil.scale.set(0.9, 1.3, 0.4);
    sph(head, 0.016, lam("#ffffff", null, 0.9), sx * 0.135 + 0.005, 0.1, 0.365);
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 8, 24, Math.PI * 0.92),
      lam("#241208"));
    lash.position.set(sx * 0.135, 0.045, 0.335); lash.scale.set(0.9, 1.3, 1);
    lash.rotation.z = Math.PI * 0.04; head.add(lash);
    // worried brow: inner end raised
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.017, 8, 24, Math.PI * 0.72),
      lam("#3a2418"));
    brow.position.set(sx * 0.14, 0.2, 0.315); brow.scale.set(1, 0.72, 1);
    brow.rotation.z = sx < 0 ? Math.PI * 0.2 : Math.PI * 0.08; head.add(brow);
  }
  const nose = sph(head, 0.045, lam("#eab08c"), 0.01, -0.1, 0.345); nose.scale.set(0.8, 1.15, 0.7);
  // Animated mouth (Loge 2026-12-30: "الفم ما يتحرك"): dark open cavity +
  // tongue + upper teeth, scaled by the narration envelope in update();
  // the small frown arc shows only when the mouth is (nearly) closed.
  const mouthCavity = sph(head, 0.075, lam("#6e2430"), 0.01, -0.285, 0.305);
  mouthCavity.scale.set(0.95, 0.18, 0.34);
  const mouthTongue = sph(head, 0.045, lam("#c65a6a", null, 0.12), 0.01, -0.325, 0.325);
  mouthTongue.scale.set(1, 0.45, 0.35); mouthTongue.visible = false;
  const mouthTeeth = rbox(head, 0.085, 0.028, 0.02, lam("#ffffff", null, 0.35), 0.01, -0.238, 0.335, 0.008);
  mouthTeeth.visible = false;
  const mouthClosed = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 8, 24, Math.PI * 0.85),
    lam("#9a4a52"));
  mouthClosed.position.set(0.01, -0.27, 0.315); mouthClosed.scale.set(1, 0.72, 1);
  mouthClosed.rotation.z = Math.PI * 0.08; head.add(mouthClosed); // small frown arc
  // dark-brown hair: rounded cap + back volume + swept fringe + messy offset bun.
  // NO side slabs / helmet (that was the wrong-head look Loge rejected).
  const hair = lam("#ffffff", clothTex("hair", "#4a2c1c", "#2e1a10"));
  const backHair = sph(head, 0.36, hair, 0, -0.08, -0.2); backHair.scale.set(0.88, 1.12, 0.6);
  const cap = sph(head, 0.39, hair, 0, 0.2, -0.11); cap.scale.set(0.92, 0.94, 0.95);
  for (const [fx, fy, fr] of [[-0.18, 0.34, 0.5], [0.02, 0.39, 0.18], [0.2, 0.33, -0.35]] as const) {
    const sweep = sph(head, 0.145, hair, fx, fy + 0.03, 0.17); // swept fringe clumps
    sweep.scale.set(1.15, 0.42, 0.55); sweep.rotation.z = fr;
  }
  const bun = sph(head, 0.185, hair, -0.16, 0.55, -0.14); bun.scale.set(1.05, 0.88, 1);
  const bun2 = sph(head, 0.13, hair, -0.03, 0.62, -0.1); bun2.scale.set(1, 0.82, 1);
  const bun3 = sph(head, 0.12, hair, -0.3, 0.44, -0.06); bun3.scale.set(1, 0.9, 1);
  for (const sx of [-1, 1]) { // loose wavy strands framing cheeks, behind jaw line
    const s1 = cyl(head, 0.023, 0.017, 0.32, hair, sx * 0.315, -0.12, 0.03);
    s1.rotation.z = sx * 0.14;
    const s2 = cyl(head, 0.017, 0.01, 0.28, hair, sx * 0.335, -0.4, 0.0);
    s2.rotation.z = sx * -0.1;
    const sidePuff = sph(head, 0.17, hair, sx * 0.3, 0.12, -0.16);
    sidePuff.scale.set(0.55, 1.05, 0.8);
  }
  return { g, armL, armR, foreL, foreR, legL, legR, head, torso, jaw,
    mouthCavity, mouthTongue, mouthTeeth, mouthClosed };
}

// ---------- props: charger / keys ----------
function charger(): THREE.Group {
  const c = new THREE.Group(); const white = lam("#ffffff", null, 0.25);
  rbox(c, 0.34, 0.42, 0.2, white, 0, 0, 0, 0.06);
  for (const sx of [-1, 1]) box(c, 0.045, 0.22, 0.03, lam("#c8ccd8", null, 0.4), sx * 0.09, 0.32, 0);
  const cable = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 10, 24, Math.PI * 1.25), white);
  cable.position.set(0.05, -0.36, 0); cable.rotation.z = Math.PI * 0.95; cable.castShadow = true; c.add(cable);
  const plug = rbox(c, 0.11, 0.2, 0.07, white, 0.3, -0.28, 0, 0.03); plug.rotation.z = -0.3;
  box(c, 0.07, 0.09, 0.035, lam("#9aa4b8", null, 0.4), 0.34, -0.15, 0).rotation.z = -0.3;
  return c;
}
function keys(): THREE.Group {
  const k = new THREE.Group(); const gold = lam("#d8a03a", null, 0.45);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 10, 28), gold);
  ring.castShadow = true; k.add(ring);
  for (const [a, len] of [[-0.5, 0.44], [0.15, 0.52], [0.75, 0.4]] as const) {
    const key = new THREE.Group(); key.position.set(Math.sin(a) * 0.14, -Math.cos(a) * 0.14, 0);
    key.rotation.z = a; k.add(key);
    cyl(key, 0.055, 0.055, 0.05, gold, 0, -0.05, 0).rotation.x = Math.PI / 2;
    box(key, 0.07, len, 0.035, gold, 0, -0.08 - len / 2, 0);
    box(key, 0.13, 0.07, 0.035, gold, 0.05, -0.08 - len + 0.05, 0);
    box(key, 0.11, 0.06, 0.035, gold, 0.04, -0.08 - len + 0.18, 0);
  }
  return k;
}
function thoughtCloud(withProp: THREE.Group): { g: THREE.Group; puffs: THREE.Mesh[] } {
  const g = new THREE.Group(); const puffs: THREE.Mesh[] = [];
  const mat = new THREE.MeshLambertMaterial({ color: "#f4f8ff", transparent: true, opacity: 0.96,
    emissive: new THREE.Color("#cfe4ff"), emissiveIntensity: 0.35 });
  const blobs: [number, number, number, number][] = [
    [0, 0, 0, 0.62], [-0.55, -0.12, 0, 0.46], [0.55, -0.1, 0, 0.48], [-0.3, 0.34, 0, 0.44],
    [0.34, 0.36, 0, 0.46], [0, -0.34, 0, 0.44], [-0.72, 0.18, -0.1, 0.34], [0.74, 0.2, -0.1, 0.36],
  ];
  for (const [x, y, z, r] of blobs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 18), mat);
    m.position.set(x, y, z); m.scale.z = 0.72; g.add(m); puffs.push(m);
  }
  for (const [x, y, r] of [[-0.55, -0.95, 0.16], [-0.78, -1.3, 0.11]] as const) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat);
    m.position.set(x, y, 0); g.add(m); puffs.push(m);
  }
  withProp.position.set(0, 0.02, 0.42); withProp.rotation.z = -0.12; g.add(withProp);
  return { g, puffs };
}

// ---------- room (warm sunset living room, matching still) ----------
type World = { root: THREE.Group; girl: Char; cloud: THREE.Group; cloudPuffs: THREE.Mesh[];
  cloudProp: THREE.Group; keysCloud: THREE.Group; brains: THREE.Group[]; sparkles: THREE.Points;
  hearts: THREE.Group; door: THREE.Group; frameGlow: THREE.Mesh[]; fog: THREE.Fog };
function buildWorld(): World {
  const root = new THREE.Group();
  const preset = LIGHTS.golden;
  const wall = lam("#ffffff", clothTex("wall", "#e8d3b8", "#d4ba98"));
  const wallSide = lam("#ffffff", clothTex("wall2", "#dfc4a4", "#c8a882"));
  // floor + rug
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 20),
    twoTone(new THREE.MeshPhongMaterial({ map: rep(woodTex(), 3, 4), color: "#c89878",
      specular: new THREE.Color("#ffd9a8"), shininess: 42 })));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -1; floor.receiveShadow = true; root.add(floor);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.2), lam("#ffffff", rugTex()));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.02, -1.6); rug.receiveShadow = true; root.add(rug);
  // back + side walls, ceiling
  box(root, 13, 7.2, 0.3, wall, 0, 3.6, -5.4).castShadow = false;
  box(root, 0.3, 7.2, 14, wallSide, -5.6, 3.6, -0.5).castShadow = false;
  box(root, 0.3, 7.2, 14, wallSide, 5.6, 3.6, -0.5).castShadow = false;
  box(root, 13, 0.3, 14, lam("#f2e2cc"), 0, 7.1, -0.5).castShadow = false;
  // window with sunset (left-back, like still)
  const win = new THREE.Group(); win.position.set(-2.3, 3.9, -5.2); root.add(win);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.9),
    new THREE.MeshBasicMaterial({ map: sunsetTex() }));
  (glass.material as THREE.MeshBasicMaterial).color.copy(untone("#ffffff")).multiplyScalar(1.35);
  win.add(glass);
  const frameM = lam("#f6ead6");
  box(win, 3.85, 0.18, 0.14, frameM, 0, 2.02, 0.06); box(win, 3.85, 0.18, 0.14, frameM, 0, -2.02, 0.06);
  box(win, 0.18, 4.2, 0.14, frameM, -1.88, 0, 0.06); box(win, 0.18, 4.2, 0.14, frameM, 1.88, 0, 0.06);
  box(win, 0.1, 3.9, 0.1, frameM, 0, 0, 0.06); box(win, 3.6, 0.1, 0.1, frameM, 0, 0.4, 0.06);
  const curtain = lam("#ffffff", clothTex("curtain", "#e8b88a", "#c89868", true));
  for (const sx of [-1, 1]) {
    const c = rbox(win, 0.75, 4.4, 0.22, curtain, sx * 2.15, -0.1, 0.18, 0.1);
    c.scale.x = 1; cyl(win, 0.05, 0.05, 0.9, lam("#8a5a34"), sx * 2.15, 2.25, 0.18).rotation.z = Math.PI / 2;
  }
  const winGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }));
  winGlow.scale.set(7, 6, 1); winGlow.position.set(-2.3, 3.9, -4.7); root.add(winGlow);
  // sofa (cream, cushions, throw)
  const sofa = new THREE.Group(); sofa.position.set(-1.95, 0, -3.5); sofa.rotation.y = 0.14; root.add(sofa);
  const sofaM = lam("#ffffff", clothTex("sofa", "#efe0cc", "#d8c2a4"));
  rbox(sofa, 3.4, 0.75, 1.5, sofaM, 0, 0.62, 0, 0.14);
  rbox(sofa, 3.4, 1.25, 0.42, sofaM, 0, 1.35, -0.58, 0.14);
  for (const sx of [-1, 1]) rbox(sofa, 0.45, 0.95, 1.5, sofaM, sx * 1.62, 0.95, 0, 0.14);
  rbox(sofa, 0.72, 0.72, 0.24, lam("#ffffff", clothTex("cush1", "#8a9a7a", "#6e7f62")), -0.95, 1.25, -0.3, 0.12).rotation.z = 0.1;
  rbox(sofa, 0.72, 0.72, 0.24, lam("#ffffff", clothTex("cush2", "#c96a4a", "#a85238")), 0.15, 1.25, -0.3, 0.12).rotation.z = -0.08;
  rbox(sofa, 0.9, 0.14, 1.3, lam("#ffffff", clothTex("throw", "#d9a05a", "#b88244", true)), 1.25, 1.05, 0.05, 0.05).rotation.z = 0.06;
  // coffee table + mug + book
  const table = new THREE.Group(); table.position.set(1.65, 0, -2.9); root.add(table);
  cyl(table, 1.05, 1.05, 0.1, lam("#ffffff", woodTex()), 0, 0.72, 0, 28);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2;
    cyl(table, 0.06, 0.08, 0.72, lam("#8a5a34"), Math.cos(a) * 0.8, 0.36, Math.sin(a) * 0.8); }
  cyl(table, 0.16, 0.13, 0.26, lam("#f6ead6"), -0.4, 0.9, 0.2);
  rbox(table, 0.62, 0.09, 0.46, lam("#b85a6a"), 0.35, 0.82, -0.15, 0.02).rotation.y = 0.4;
  rbox(table, 0.56, 0.05, 0.4, lam("#fff6e8"), 0.35, 0.88, -0.15, 0.01).rotation.y = 0.4;
  // lamp (right, warm) + sideboard + plant
  const lampG = new THREE.Group(); lampG.position.set(2.1, 0, -4.5); root.add(lampG);
  cyl(lampG, 0.07, 0.1, 2.5, lam("#6a4a2e"), 0, 1.25, 0);
  const shade = cyl(lampG, 0.52, 0.68, 0.85, lam("#ffe2b0", null, 1.15), 0, 2.85, 0, 24);
  shade.castShadow = false;
  const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  lampGlow.scale.setScalar(3.4); lampGlow.position.set(0, 2.85, 0.3); lampG.add(lampGlow);
  const lampLight = new THREE.PointLight("#ffb36b", 30, 14, 1.8); lampLight.position.set(0, 2.85, 0.6); lampG.add(lampLight);
  const board = new THREE.Group(); board.position.set(2.85, 0, -3.2); board.rotation.y = -0.1; root.add(board);
  rbox(board, 1.9, 1.15, 0.85, lam("#ffffff", woodTex()), 0, 0.62, 0, 0.05);
  // monstera
  const plant = new THREE.Group(); plant.position.set(2.45, 1.2, -3.6); root.add(plant);
  cyl(plant, 0.42, 0.34, 0.62, lam("#c96a4a"), 0, 0.31, 0);
  const leafM = lam("#3f7a4e", clothTex("leaf", "#3f7a4e", "#2c5c38"));
  const pr = rng(31);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + pr() * 0.4;
    const stem = cyl(plant, 0.03, 0.045, 1.15, lam("#2c5c38"), Math.cos(a) * 0.3, 1.0, Math.sin(a) * 0.3);
    stem.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
    const leaf = sph(plant, 0.42, leafM, Math.cos(a) * 0.72, 1.55 + pr() * 0.5, Math.sin(a) * 0.72);
    leaf.scale.set(1, 0.22, 1.25); leaf.rotation.y = -a; leaf.rotation.x = 0.5;
  }
  // picture frames + shelf
  for (const [x, y, w, h, col] of [[1.15, 4.9, 1.1, 1.4, "#d9a05a"], [2.45, 5.2, 0.85, 1.05, "#8a9a7a"]] as const) {
    box(root, w + 0.14, h + 0.14, 0.08, lam("#8a5a34"), x, y, -5.2);
    box(root, w, h, 0.09, lam(col, clothTex("pic" + col, col, "#ffffff")), x, y, -5.19);
  }
  box(root, 2.2, 0.12, 0.55, lam("#8a5a34"), 2.6, 3.6, -5.05);
  for (let i = 0; i < 4; i++) rbox(root, 0.16, 0.62, 0.4,
    lam(["#b85a6a", "#2f9aa8", "#d9a05a", "#8a9a7a"][i]), 1.9 + i * 0.22, 3.97, -5.05, 0.02);
  cyl(root, 0.2, 0.16, 0.34, lam("#c96a4a"), 3.35, 3.83, -5.05);
  sph(root, 0.3, leafM, 3.35, 4.25, -5.05).scale.y = 0.8;
  // doorway foreground frame (she walks through it) + open door left
  const frameM2 = lam("#ffffff", clothTex("doorframe", "#f0e0ca", "#d8c2a4"));
  const frameGlow: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    box(root, 0.4, 7.0, 0.7, frameM2, sx * 1.18, 3.5, 2.6).castShadow = false;
    const glowStrip = box(root, 0.07, 6.4, 0.07, lam("#ffd98a", null, 0), sx * 0.96, 3.4, 2.45);
    glowStrip.castShadow = false; frameGlow.push(glowStrip);
  }
  box(root, 2.85, 0.6, 0.7, frameM2, 0, 6.35, 2.6).castShadow = false;
  const topGlow = box(root, 1.95, 0.07, 0.07, lam("#ffd98a", null, 0), 0, 6.0, 2.45);
  topGlow.castShadow = false; frameGlow.push(topGlow);
  // hall walls beside doorway (foreground depth, like still edges)
  box(root, 3.4, 7.2, 0.35, wallSide, -2.98, 3.6, 2.75).castShadow = false;
  box(root, 3.4, 7.2, 0.35, wallSide, 2.98, 3.6, 2.75).castShadow = false;
  const door = new THREE.Group(); door.position.set(-0.98, 0, 2.6); root.add(door);
  const doorPanel = rbox(door, 1.6, 6.3, 0.14, lam("#ffffff", clothTex("door", "#e4cdb0", "#c8a882")), 0.8, 3.15, 0, 0.03);
  doorPanel.castShadow = false;
  for (const py of [4.9, 2.9, 1.1]) rbox(door, 1.15, 1.5, 0.06, lam("#dcc2a0"), 0.8, py, 0.09, 0.03).castShadow = false;
  sph(door, 0.1, lam("#3a2c22", null, 0.2), 1.42, 3.0, 0.16);
  cyl(door, 0.04, 0.04, 0.36, lam("#3a2c22"), 1.32, 3.0, 0.2).rotation.z = Math.PI / 2;
  door.rotation.y = 2.35; // open toward hall-left, out of her path
  // lights
  const hemi = new THREE.HemisphereLight(preset.sky, preset.ground, preset.hemiI * 1.15); root.add(hemi);
  const sun = new THREE.DirectionalLight("#ffb36b", preset.sunI);
  sun.position.set(-6, 7, -2); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -9; sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 10; sun.shadow.camera.bottom = -3;
  sun.shadow.camera.far = 40; sun.shadow.bias = preset.bias; sun.shadow.normalBias = preset.normalBias;
  sun.target.position.set(1.5, 1, 3); root.add(sun); root.add(sun.target);
  const fill = new THREE.PointLight("#ffd9ae", 22, 20, 1.9); fill.position.set(0.5, 4.2, 7); root.add(fill);
  TONE.uLitCol.value.set(1.45, 1.08, 0.88);
  TONE.uShadeCol.value.set(0.42, 0.34, 0.5);
  TONE.uShadeLift.value.set(0.05, 0.03, 0.05);
  TONE.uLambert.value = 0.36; TONE.uSideK.value = 0.85; TONE.uTerm.value = 0.16;
  TONE.uBounce.value.set(0.12, 0.05, 0.04); TONE.uSat.value = 1.22;
  // girl + thought clouds
  const girlC = girl(); root.add(girlC.g);
  const chargerProp = charger();
  const cloud = thoughtCloud(chargerProp); root.add(cloud.g);
  const keysCloud = thoughtCloud(keys()); keysCloud.g.visible = false; root.add(keysCloud.g);
  // brain bubbles (left, glowing)
  const brains: THREE.Group[] = [];
  const bubbleMat = new THREE.MeshPhongMaterial({ color: "#a8d4ff", transparent: true, opacity: 0.34,
    specular: new THREE.Color("#ffffff"), shininess: 140, depthWrite: false });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Group();
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.42 - i * 0.05, 22, 18), bubbleMat);
    b.add(s);
    const brain = new THREE.Sprite(new THREE.SpriteMaterial({ map: brainTex(), transparent: true, depthWrite: false,
      color: new THREE.Color(1.7, 1.15, 0.55) }));
    brain.scale.setScalar(0.88 - i * 0.1); b.add(brain);
    b.userData.i = i; root.add(b); brains.push(b);
  }
  // sparkles (dissolve particles)
  const sparkGeo = new THREE.BufferGeometry(); const sp: number[] = []; const sr = rng(77);
  for (let i = 0; i < 260; i++) {
    const a = sr() * Math.PI * 2, rad = sr() * 1.1;
    sp.push(Math.cos(a) * rad, (sr() - 0.5) * 1.5, Math.sin(a) * rad * 0.5);
  }
  sparkGeo.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  const sparkles = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: "#ffd98a", size: 0.055,
    transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  root.add(sparkles);
  // hearts for CTA
  const hearts = new THREE.Group(); root.add(hearts);
  for (let i = 0; i < 7; i++) {
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex(), transparent: true, depthWrite: false }));
    h.userData.i = i; hearts.add(h);
  }
  const fog = new THREE.Fog(new THREE.Color("#e8c8a8"), 26, 60);
  return { root, girl: girlC, cloud: cloud.g, cloudPuffs: cloud.puffs, cloudProp: chargerProp,
    keysCloud: keysCloud.g, brains, sparkles, hearts, door, frameGlow, fog };
}

// ---------- animation (motion on narration word) ----------
// Arm sign convention: right arm raises with +rotation.z, left with -rotation.z
// (the old signs crossed arms over the body — part of the rejected look).
function walkPose(c: Char, t: number, amp = 0.5) {
  const s = Math.sin(t * 7.4);
  c.legL.rotation.x = s * amp; c.legR.rotation.x = -s * amp;
  c.armL.rotation.x = -s * amp * 0.7; c.armR.rotation.x = s * amp * 0.7;
  c.armL.rotation.z = -0.1; c.armR.rotation.z = 0.1;
  c.foreL.rotation.x = -0.35 - Math.max(0, s) * 0.3;
  c.foreR.rotation.x = -0.35 - Math.max(0, -s) * 0.3;
  c.g.position.y = Math.abs(Math.cos(t * 7.4)) * 0.05;
  c.torso.rotation.z = s * 0.04; c.head.rotation.z = -s * 0.03;
}
function idlePose(c: Char, t: number) {
  c.g.position.y = Math.sin(t * 2.1) * 0.016;
  c.torso.scale.y = 1 + Math.sin(t * 2.1) * 0.011;
  c.legL.rotation.x = 0.04; c.legR.rotation.x = -0.04;
  c.armL.rotation.z = -0.12; c.armR.rotation.z = 0.12;
  c.foreL.rotation.x = -0.18; c.foreR.rotation.x = -0.18;
}
// Narration segments (audio/timeline.json starts+durs). Mouth opens only
// while a segment is speaking (incl. hero CTA + vote), closed in pauses.
const SPEECH: [number, number][] = [
  [0.15, 3.225], [3.555, 2.529], [6.264, 3.401], [9.845, 1.57],
  [11.595, 2.205], [13.98, 2.872], [17.032, 2.242], [19.454, 5.336],
];
function mouthOpen(t: number): number {
  for (const [s, d] of SPEECH) {
    if (t >= s && t < s + d) {
      const env = Math.max(0, Math.min(1, (t - s) / 0.08, (s + d - t) / 0.1));
      // syllable-like oscillation (~4.3Hz, phase-warped so it is not metronomic)
      const osc = 0.22 + 0.78 * Math.pow(Math.abs(Math.sin(t * 27 + Math.sin(t * 4.1) * 1.6)), 1.4);
      return env * osc;
    }
  }
  return 0;
}
function update(w: World, t: number) {
  const c = w.girl;
  c.torso.rotation.set(0, 0, 0); c.head.rotation.set(0, 0, 0); c.g.rotation.y = 0;
  c.armL.rotation.set(0, 0, -0.12); c.armR.rotation.set(0, 0, 0.12);
  c.foreL.rotation.set(-0.18, 0, 0); c.foreR.rotation.set(-0.18, 0, 0);
  // path: back room -> doorway threshold (z 1.85, framed by foreground jambs,
  // like the still) -> walk BACK into room -> threshold again for vote
  let z: number, walking = false, faceY = 0;
  const x = 0.05;
  if (t < 2.6) { const k = ease(seg(t, 0.1, 2.6)); z = lerp(-2.2, 1.85, k); walking = t > 0.15; }
  else if (t < 13.98) { z = 1.85; }
  else if (t < 16.6) { const k = ease(seg(t, 14.1, 16.6)); z = lerp(1.85, -0.7, k);
    faceY = Math.PI * ease(seg(t, 13.98, 14.35)) * (1 - ease(seg(t, 16.35, 16.85)));
    walking = t > 14.35 && t < 16.35; }
  else if (t < 19.45) { z = -0.7; }
  else { const k = ease(seg(t, 19.45, 20.6)); z = lerp(-0.7, 1.55, k); walking = t < 20.6; }
  c.g.position.set(x, 0, z); c.g.rotation.y = faceY;
  if (walking) walkPose(c, t); else idlePose(c, t);
  // arms / head acting per beat (elbow bends, hands never cross the face)
  if (t >= 2.6 && t < 6.26) { // "gone" — still pose: right hand to temple, left palm up
    const k = ease(seg(t, 2.6, 3.1));
    c.armR.rotation.z = lerp(0.12, 1.7, k); c.armR.rotation.x = lerp(0, -0.28, k);
    c.foreR.rotation.z = lerp(0, 2.28, k); c.foreR.rotation.x = lerp(-0.18, -0.2, k);
    c.armL.rotation.z = lerp(-0.12, -0.34, k); c.armL.rotation.x = lerp(0, -0.48, k);
    c.foreL.rotation.x = lerp(-0.18, -1.28, k);
    c.head.rotation.z = 0.13 * k; c.head.rotation.y = 0.34 * k; c.head.rotation.x = -0.14 * k;
  } else if (t >= 6.26 && t < 9.85) { // doorway chapter — thumb/point back at frame
    const k = ease(seg(t, 6.26, 6.8));
    c.armR.rotation.z = lerp(1.7, 0.55, k); c.armR.rotation.x = lerp(-0.32, 0.85, k);
    c.foreR.rotation.z = lerp(2.28, 0.25, k); c.foreR.rotation.x = -0.2;
    c.armL.rotation.z = lerp(-0.34, -0.2, k); c.armL.rotation.x = lerp(-0.48, -0.25, k);
    c.foreL.rotation.x = lerp(-1.28, -0.3, k);
    c.head.rotation.y = lerp(0.34, -0.45, k); c.head.rotation.z = lerp(0.13, 0.04, k);
    c.g.rotation.y = -0.32 * k;
  } else if (t >= 9.85 && t < 11.6) { // doorway effect — finger up, nod
    const k = ease(seg(t, 9.85, 10.3));
    c.armR.rotation.z = lerp(0.55, 2.72, k); c.armR.rotation.x = lerp(0.85, -0.15, k);
    c.foreR.rotation.z = lerp(0.25, 0.08, k);
    c.armL.rotation.z = -0.2; c.armL.rotation.x = -0.25; c.foreL.rotation.x = -0.3;
    c.head.rotation.x = Math.sin((t - 9.85) * 7) * 0.09 * k;
    c.g.rotation.y = lerp(-0.32, 0, k);
  } else if (t >= 11.6 && t < 13.98) { // hero CTA wave to camera (arm up, forearm waves)
    c.armR.rotation.z = 1.98; c.armR.rotation.x = -0.1;
    c.foreR.rotation.z = 1.22 + Math.sin(t * 9.5) * 0.24; c.foreR.rotation.x = -0.1;
    c.armL.rotation.z = -0.5; c.armL.rotation.x = -0.55; c.foreL.rotation.x = -0.8;
    c.head.rotation.z = Math.sin(t * 4.5) * 0.07;
    c.g.position.y = Math.abs(Math.sin(t * 5)) * 0.06;
  } else if (t >= 17.03 && t < 19.45) { // charger! point up at cloud + happy hop
    const k = ease(seg(t, 17.03, 17.5));
    c.armR.rotation.z = lerp(0.12, 2.62, k); c.armR.rotation.x = lerp(0, -0.3, k);
    c.foreR.rotation.z = 0.1;
    c.armL.rotation.z = lerp(-0.12, -1.15, k); c.armL.rotation.x = lerp(0, -0.5, k);
    c.foreL.rotation.x = -0.5;
    c.head.rotation.x = -0.24 * k; c.head.rotation.y = 0.3 * k;
    c.g.position.y = Math.abs(Math.sin((t - 17.03) * 6.5)) * 0.14 * k;
  } else if (t >= 20.6) { // vote shrug, palms up toward both bubbles
    const s2 = Math.sin(t * 2.6);
    c.armL.rotation.z = -0.52 + s2 * 0.08; c.armL.rotation.x = -0.6; c.foreL.rotation.x = -1.05;
    c.armR.rotation.z = 0.52 + s2 * 0.08; c.armR.rotation.x = -0.6; c.foreR.rotation.x = -1.05;
    c.head.rotation.y = s2 * 0.38; c.head.rotation.z = s2 * 0.06;
  }
  // Lip-sync: cavity/tongue/teeth scale with speech, jaw drops a little,
  // closed frown arc returns in pauses. Sized to read at phone size.
  const mo = mouthOpen(t);
  c.mouthCavity.visible = mo > 0.05;
  c.mouthCavity.scale.set(0.95 - mo * 0.14, 0.1 + mo * 1.1, 0.34);
  c.mouthCavity.position.y = -0.285 - mo * 0.022;
  c.mouthTongue.visible = mo > 0.3;
  c.mouthTongue.scale.set(1, 0.3 + mo * 0.35, 0.35);
  c.mouthTongue.position.y = -0.325 - mo * 0.03;
  c.mouthTeeth.visible = mo > 0.35;
  c.mouthClosed.visible = mo <= 0.32;
  c.jaw.position.y = -0.24 - mo * 0.035;
  c.head.rotation.x += mo * 0.035 * Math.sin(t * 27 + Math.sin(t * 4.1) * 1.6);
  // Thought cloud: SMALLER than doorway opening and kept INSIDE it on screen
  // (old cloud crossed/clipped the jamb — "clouds entering the door").
  // Solid -> dissolve on "gone" (2.55) -> reform on walk-back (15.0) -> vote left.
  const dissolve = ease(seg(t, 2.55, 3.6)) * (1 - ease(seg(t, 15.0, 16.4)));
  const voteK = ease(seg(t, 19.45, 20.4));
  const cloudScale = 0.4 * (1 - dissolve * 0.92) * lerp(1, 0.95, voteK);
  w.cloud.visible = cloudScale > 0.03;
  w.cloud.position.set(
    lerp(x + 0.44, -0.54, voteK),
    lerp(3.94 + Math.sin(t * 1.8) * 0.05, 3.98, voteK),
    lerp(z + 0.15, 1.75, voteK));
  w.cloud.scale.setScalar(Math.max(0.001, cloudScale));
  w.cloud.rotation.z = Math.sin(t * 1.4) * 0.04 + dissolve * 0.35;
  (w.cloudPuffs[0].material as THREE.MeshLambertMaterial).opacity = 0.96 - dissolve * 0.55;
  w.cloudProp.rotation.y = Math.sin(t * 1.6) * 0.25;
  // sparkles burst while dissolving + charger reveal (stay around cloud, inside frame)
  const sparkK = Math.max(
    ease(seg(t, 2.55, 2.9)) * (1 - ease(seg(t, 3.8, 5.2))),
    ease(seg(t, 16.2, 16.6)) * (1 - ease(seg(t, 18.2, 19.4))));
  (w.sparkles.material as THREE.PointsMaterial).opacity = sparkK * 0.95;
  w.sparkles.position.copy(w.cloud.position);
  w.sparkles.rotation.y = t * 0.7;
  w.sparkles.scale.setScalar(0.55 + ease(seg(t, 2.55, 4.6)) * 0.5 * (t < 10 ? 1 : 0));
  // keys cloud for vote (mirror inside opening)
  w.keysCloud.visible = voteK > 0.03;
  w.keysCloud.position.set(0.56, 3.98 + Math.sin(t * 1.8 + 2) * 0.05, 1.75);
  w.keysCloud.scale.setScalar(Math.max(0.001, voteK * 0.39));
  // brain bubbles: descending diagonal inside left of opening (still), pulse on "brain"
  const brainPulse = 1 + Math.max(0, Math.sin((t - 3.55) * 5)) * 0.16 * seg(t, 3.55, 4.1) * (1 - seg(t, 5.9, 6.4));
  w.brains.forEach((b, i) => {
    b.position.set(-0.56 - i * 0.04 + Math.sin(t * 0.9 + i * 1.7) * 0.05,
      3.98 - i * 0.6 + Math.sin(t * 1.3 + i) * 0.06, 1.7 - i * 0.35);
    b.scale.setScalar(0.82 * brainPulse * (t >= 19.45 ? 1 - voteK * 0.9 : 1));
    b.visible = b.scale.x > 0.05;
  });
  // doorway frame glow on "new chapter" + walk-back crossing
  const glowK = Math.max(
    ease(seg(t, 6.5, 7.4)) * (1 - ease(seg(t, 9.2, 10.0))),
    ease(seg(t, 14.9, 15.4)) * (1 - ease(seg(t, 16.2, 17.0))));
  for (const m of w.frameGlow)
    (m.material as THREE.MeshLambertMaterial).emissiveIntensity = glowK * 1.8;
  w.door.rotation.y = 2.35 + Math.sin(t * 0.8) * 0.03 + glowK * 0.12;
  // hearts during CTA — beside her, never over the face
  const heartK = ease(seg(t, 11.7, 12.2)) * (1 - ease(seg(t, 13.5, 14.0)));
  w.hearts.visible = heartK > 0.03;
  if (w.hearts.visible) w.hearts.children.forEach((h, i) => {
    const ph = ((t * 0.35 + i / 7) % 1);
    h.position.set(x + (i % 2 ? 1 : -1) * (0.78 + Math.sin(i * 2.3 + t) * 0.14), 2.75 + ph * 1.5, z + 0.45);
    (h as THREE.Sprite).scale.setScalar(heartK * (0.22 + ph * 0.2));
  });
}
// Cinematic camera: eye-level (y~3.0), CLOSE (girl ~75% of frame height like the
// still), slow dolly-in + gentle arcs for doorway parallax. Old camera was far
// and high — girl tiny in a tall empty frame.
const CAM = (t: number): { p: readonly [number, number, number]; l: readonly [number, number, number] } => {
  if (t < 6.26) { const k = ease(seg(t, 0, 6.26));
    return { p: [lerp(0.55, 0.25, k), lerp(3.15, 2.95, k), lerp(9.1, 8.45, k)] as const,
      l: [0.05, 2.32, 1.2] as const }; }
  if (t < 11.6) { const k = ease(seg(t, 6.26, 11.6));
    return { p: [lerp(0.25, -1.0, k), lerp(2.95, 3.05, k), lerp(8.45, 8.8, k)] as const,
      l: [0.0, 2.42, 1.2] as const }; }
  if (t < 16.85) { const k = ease(seg(t, 11.6, 16.85));
    return { p: [lerp(-1.0, 0.9, k), 3.0, lerp(8.8, 8.95, k)] as const,
      l: [0.05, 2.38, 0.9] as const }; }
  const k = ease(seg(t, 16.85, 25.5));
  return { p: [lerp(0.9, 0.05, k), lerp(3.0, 2.92, k), lerp(8.95, 8.45, k)] as const,
    l: [0.02, 2.38, 1.1] as const };
};
// Captions (Loge 2026-12-30: "الكلام صغير ما ينشاف"): BIG bold short chunks,
// max 4 words, one chunk at a time, current spoken word yellow. Chunk and
// word timings derived proportionally (by character count) from each
// narration segment in audio/timeline.json — no word-level timings exist.
const CAP_SEGS: { start: number; dur: number; chunks: string[] }[] = [
  { start: 0.15, dur: 3.225, chunks: ["You walked in here", "for a reason.", "It's gone."] },
  { start: 3.555, dur: 2.529, chunks: ["Your brain files", "memories by room."] },
  { start: 6.264, dur: 3.401, chunks: ["A doorway starts", "a new chapter,", "and closes", "the old one."] },
  { start: 9.845, dur: 1.57, chunks: ["That's the", "doorway effect."] },
  { start: 11.595, dur: 2.205, chunks: ["Like and subscribe", "if this happens", "to you!"] },
  { start: 13.98, dur: 2.872, chunks: ["Walk back, and", "the room gives", "your thought back."] },
  { start: 17.032, dur: 2.242, chunks: ["Charger!", "There it is."] },
  { start: 19.454, dur: 5.336, chunks: ["Comment one, charger.", "Comment two, keys.", "What do you forget?"] },
];
type CapNow = { words: string[]; wordIdx: number; chunkStart: number };
function captionAt(t: number): CapNow | null {
  for (const s of CAP_SEGS) {
    if (t < s.start || t >= s.start + s.dur) continue;
    const totalChars = s.chunks.reduce((a, c) => a + c.length, 0);
    let acc = s.start;
    for (const chunk of s.chunks) {
      const cdur = (s.dur * chunk.length) / totalChars;
      if (t < acc + cdur) {
        const words = chunk.split(" ");
        const wChars = words.reduce((a, w) => a + w.length + 1, 0);
        let wacc = acc, wordIdx = words.length - 1;
        for (let i = 0; i < words.length; i++) {
          const wdur = (cdur * (words[i].length + 1)) / wChars;
          if (t < wacc + wdur) { wordIdx = i; break; }
          wacc += wdur;
        }
        return { words, wordIdx, chunkStart: acc };
      }
      acc += cdur;
    }
  }
  return null;
}
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.62 });
  const mip = b.mipmapBlurPass; const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame(); const t = f / 30;
  const { camera, scene } = useThree();
  const world = useMemo(buildWorld, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 15, nearScale: 1.1 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.golden, GRADE_STRENGTH.golden),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      <primitive object={fx.ink} dispose={null} />
      <primitive object={fx.lens.pre} dispose={null} />
      <primitive object={fx.lens.main} dispose={null} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  ), [fx]);
  scene.fog = world.fog;
  update(world, t);
  noInkFallback(world.root);
  const cam = camera as THREE.PerspectiveCamera;
  const c = CAM(t); cam.position.set(...c.p); cam.lookAt(...c.l);
  cam.getWorldDirection(fwd); fpt.set(...c.l);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = 8;
  gradeFor(fx.grade, "golden");
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};

export const DoorwayStrong: React.FC = () => {
  const f = useCurrentFrame(); const t = f / 30; const { fps } = useVideoConfig();
  const cap = captionAt(t);
  const capText = cap ? cap.words.join(" ") : "";
  const capPop = cap ? Math.min(1, (t - cap.chunkStart) / 0.12) : 0;
  const voteAt = 19.6;
  return (
    <AbsoluteFill style={{ background: "#e8c8a8" }}>
      <ThreeCanvas width={1080} height={1920} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 120 }}>
        <Inner />
      </ThreeCanvas>
      {cap ? <div style={{ position: "absolute", left: 36, right: 36, bottom: 272,
        textAlign: "center", pointerEvents: "none" }}>
        <div style={{ display: "inline-block", maxWidth: 1008, padding: "16px 30px 20px",
          borderRadius: 30, background: "rgba(24,12,6,0.42)",
          transform: `scale(${0.92 + capPop * 0.08})`, opacity: 0.35 + capPop * 0.65,
          // No WebkitTextStroke: on Linux runners (no Arial Black) the stroke
          // ate the thin fallback font's fill -> hollow unreadable letters.
          // Layered shadows give the dark outline instead.
          fontFamily: "'DejaVu Sans', Arial, Helvetica, sans-serif", fontWeight: 900,
          fontSize: capText.length > 16 ? 62 : capText.length > 12 ? 70 : 82,
          lineHeight: 1.08, letterSpacing: 0.5,
          textShadow: "4px 4px 0 #241208, -4px 4px 0 #241208, 4px -4px 0 #241208, " +
            "-4px -4px 0 #241208, 0 6px 0 #241208, 0 14px 28px rgba(0,0,0,0.55)" }}>
          {cap.words.map((w, i) => <span key={i} style={{ display: "inline-block",
            margin: "0 0.2em", color: i === cap.wordIdx ? "#ffd23f" : "#fff",
            transform: i === cap.wordIdx ? "scale(1.1)" : "scale(1)" }}>{w}</span>)}
        </div>
      </div> : null}
      {t >= voteAt ? <div style={{ position: "absolute", left: 0, right: 0, bottom: 96,
        display: "flex", justifyContent: "center", gap: 240 }}>
        {["1", "2"].map((n, i) => {
          const pop = spring({ frame: f - Math.round(voteAt * 30) - i * 14, fps,
            config: { damping: 10, stiffness: 200, mass: 0.7 } });
          return <div key={n} style={{ transform: `scale(${pop})`, width: 150, height: 150, borderRadius: 75,
            background: i ? "#7ddfe8" : "#ffd23f", border: "8px solid #241208", display: "flex",
            alignItems: "center", justifyContent: "center", fontFamily: "Arial Black, Arial",
            fontWeight: 900, fontSize: 84, color: "#241208" }}>{n}</div>;
        })}
      </div> : null}
    </AbsoluteFill>
  );
};
