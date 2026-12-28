// Cat Princess Town — cinematic three.js scene for Remotion.
// Loge's story: in this town everyone gets a cat at 18, except Mira;
// in the end her cat turns out to be the princess cat.
// New cast/place: golden-hour cat plaza with fountain, pastel houses,
// bunting, townsfolk each with their cat. Natural colours; warm sunset
// light that turns to blue night for the princess reveal.
import * as THREE from "three";
import { STARTS, TOTAL } from "./captions";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoother = (v: number) => { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const seg = (t: number, i: number) => t - STARTS[i];

export function buildScene(canvas: HTMLCanvasElement, W: number, H: number) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const s = new THREE.Scene();
  s.fog = new THREE.FogExp2(0xe8b48a, 0.008);
  const cam = new THREE.PerspectiveCamera(42, W / H, 0.1, 300);

  // sky dome (uniforms cross-faded day -> night)
  const skyUni = {
    top: { value: new THREE.Color(0x7fb2e8) },
    mid: { value: new THREE.Color(0xf2c48d) },
    bot: { value: new THREE.Color(0xffd9a8) },
  };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(140, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUni,
    vertexShader: "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 v;uniform vec3 top;uniform vec3 mid;uniform vec3 bot;" +
      "void main(){float h=normalize(v).y*.5+.5;vec3 c=mix(bot,mid,smoothstep(.42,.6,h));" +
      "c=mix(c,top,smoothstep(.6,.95,h));gl_FragColor=vec4(c,1.);}",
  })));
  const hemi = new THREE.HemisphereLight(0xffe3c0, 0x4a6b3a, 1.0); s.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd9a0, 2.0);
  sun.position.set(14, 18, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22 });
  sun.shadow.bias = -0.0004; s.add(sun);
  const rim = new THREE.DirectionalLight(0xff9a7a, 0.7); rim.position.set(-10, 6, -12); s.add(rim);
  const lampLight = new THREE.PointLight(0xffb45e, 0, 30, 1.8);
  lampLight.position.set(0, 4, 4); s.add(lampLight);

  const M = (col: number, rough = 0.85) =>
    new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: 0 });
  function box(w: number, h: number, d: number, col: number | THREE.Material,
               x = 0, y = 0, z = 0, p: THREE.Object3D = s) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
      typeof col === "number" ? M(col) : col);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
  }
  function cyl(rt: number, rb: number, h: number, col: number | THREE.Material,
               x = 0, y = 0, z = 0, p: THREE.Object3D = s, segN = 22) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segN),
      typeof col === "number" ? M(col) : col);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
  }
  function sph(rad: number, col: number | THREE.Material, x = 0, y = 0, z = 0,
               p: THREE.Object3D = s, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 28, 20),
      typeof col === "number" ? M(col, 0.68) : col);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; p.add(m); return m;
  }
  function cone(rad: number, h: number, col: number, x = 0, y = 0, z = 0,
                p: THREE.Object3D = s, segN = 14) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, segN), M(col, 0.75));
    m.position.set(x, y, z); m.castShadow = true; p.add(m); return m;
  }
  function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    draw(cv.getContext("2d")!);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  const haloTex = canvasTex(256, 256, (x) => {
    const g = x.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, "rgba(255,240,210,.85)"); g.addColorStop(0.35, "rgba(255,200,140,.28)");
    g.addColorStop(1, "rgba(255,190,120,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  });
  const sunBall = sph(3, new THREE.MeshBasicMaterial({ color: 0xffe9bb, fog: false }), -16, 13, -70);
  sunBall.castShadow = false;
  const moonBall = sph(2.2, new THREE.MeshBasicMaterial({ color: 0xf6efdb, fog: false, transparent: true, opacity: 0 }), 15, 19, -70);
  moonBall.castShadow = false;
  const starMat = new THREE.PointsMaterial({ color: 0xe4dcff, size: 0.55, fog: false, transparent: true, opacity: 0 });
  {
    const n = 420, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, e = Math.random() * 0.85 + 0.18, rad = 110;
      pos.set([Math.cos(a) * Math.cos(e) * rad, Math.sin(e) * rad, Math.sin(a) * Math.cos(e) * rad - 25], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    s.add(new THREE.Points(g, starMat));
  }

  // ---- ground: green grass ring + warm stone plaza ----
  const grassTex = canvasTex(512, 512, (x) => {
    x.fillStyle = "#4a7a3c"; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      x.fillStyle = ["#558549", "#3f6d34", "#5f8f4c", "#38602e"][i % 4];
      x.fillRect(Math.random() * 512, Math.random() * 512, 2, 5 + Math.random() * 6);
    }
  });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(16, 16);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(130, 130),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.position.y = -0.03; grass.receiveShadow = true; s.add(grass);
  const plazaTex = canvasTex(512, 512, (x) => {
    x.fillStyle = "#c9a982"; x.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      x.fillStyle = ["#d4b58e", "#c2a078", "#dcbf9a", "#c9a982"][(i * 3 + j) % 4];
      x.beginPath(); x.ellipse(i * 64 + 32, j * 64 + 32, 33, 33, 0, 0, 7); x.fill();
      x.strokeStyle = "rgba(120,90,60,.35)"; x.stroke();
    }
    // paw prints in the stone
    x.fillStyle = "rgba(140,100,70,.5)";
    for (let k = 0; k < 14; k++) {
      const px = 40 + (k * 97) % 440, py = 40 + (k * 61) % 440;
      x.beginPath(); x.ellipse(px, py, 11, 9, 0, 0, 7); x.fill();
      [-13, -4, 5, 13].forEach((o) => { x.beginPath(); x.ellipse(px + o, py - 13, 4.5, 6, 0, 0, 7); x.fill(); });
    }
  });
  plazaTex.wrapS = plazaTex.wrapT = THREE.RepeatWrapping; plazaTex.repeat.set(5, 5);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(13.5, 48),
    new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.9 }));
  plaza.rotation.x = -Math.PI / 2; plaza.receiveShadow = true; s.add(plaza);

  // ---- pastel houses around the plaza, bigger than people ----
  const winWarm = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffa63d, emissiveIntensity: 0.9, roughness: 0.35 });
  function prism(w: number, h: number, d: number, col: number, x: number, y: number, z: number, p: THREE.Object3D) {
    const geo = new THREE.BufferGeometry();
    const v = new Float32Array([-w / 2, 0, -d / 2, w / 2, 0, -d / 2, 0, h, -d / 2,
                                -w / 2, 0, d / 2, 0, h, d / 2, w / 2, 0, d / 2]);
    geo.setAttribute("position", new THREE.BufferAttribute(v, 3));
    geo.setIndex([0, 2, 1, 3, 4, 5, 0, 3, 4, 0, 4, 2, 1, 2, 4, 1, 4, 5, 0, 1, 5, 0, 5, 3]);
    geo.computeVertexNormals();
    const rm = M(col, 0.8); rm.side = THREE.DoubleSide;
    const m = new THREE.Mesh(geo, rm); m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
  }
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  function house(x: number, z: number, w: number, h: number, wall: number, roof: number, ry: number) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; s.add(g);
    box(w, h, w * 0.85, wall, 0, h / 2, 0, g);
    box(w + 0.15, 0.6, w * 0.85 + 0.15, 0x9a8a76, 0, 0.3, 0, g);
    prism(w + 0.9, w * 0.58, w * 0.95, roof, 0, h, 0, g);
    box(0.5, 1.3, 0.5, 0x9a6a55, w * 0.26, h + w * 0.45, -w * 0.14, g);
    const cols = Math.max(2, Math.round(w / 1.7)), rows = Math.max(2, Math.round(h / 2.2));
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const wx = (i - (cols - 1) / 2) * (w / (cols + 0.2)), wy = 1.6 + j * (h - 2.4) / Math.max(1, rows - 1);
      if (j === 0 && Math.abs(wx) < 0.8) continue;
      box(0.78, 1.05, 0.09, 0xf7efdd, wx, wy, w * 0.435, g);
      const win = box(0.62, 0.9, 0.06, winWarm, wx, wy, w * 0.46, g); win.castShadow = false;
      box(0.06, 0.9, 0.05, 0x6a5138, wx, wy, w * 0.485, g);
      if (rnd() < 0.65) {
        box(0.8, 0.22, 0.3, 0x6a4a30, wx, wy - 0.62, w * 0.52, g);
        for (let f = 0; f < 5; f++) sph(0.11, [0xe86a8a, 0xf5e9f5, 0xf2b84b][f % 3], wx - 0.3 + f * 0.15, wy - 0.45, w * 0.55, g);
      }
      // tiny cat silhouette in some windows
      if (rnd() < 0.3) {
        sph(0.16, 0x3a2c34, wx, wy - 0.28, w * 0.5, g, 1, 1.15, 0.5);
        cone(0.07, 0.14, 0x3a2c34, wx - 0.1, wy - 0.08, w * 0.5, g, 6);
        cone(0.07, 0.14, 0x3a2c34, wx + 0.1, wy - 0.08, w * 0.5, g, 6);
      }
    }
    box(1.0, 1.95, 0.12, 0x6a4630, 0, 0.98, w * 0.44, g);
    cyl(0.5, 0.5, 0.12, 0x6a4630, 0, 1.95, w * 0.44, g).rotation.x = Math.PI / 2;
    sph(0.07, 0xf2c14e, 0.34, 1.0, w * 0.53, g);
    // cat flap in the door
    box(0.42, 0.42, 0.05, 0x4c3424, 0, 0.32, w * 0.5, g);
    return g;
  }
  house(-10.5, -6, 5.6, 6.6, 0xf6e3c2, 0xb05a4a, 0.65);
  house(10.5, -6, 5.8, 7.0, 0xf2d3d8, 0x7a5a8a, -0.65);
  house(-11.5, -13, 6.2, 7.6, 0xd8e6c8, 0xa85a44, 0.4);
  house(11.5, -13, 6.0, 7.2, 0xf6e8c8, 0x5f7a8a, -0.4);
  house(-6.5, -19, 6.4, 8.0, 0xf2ddba, 0x9a5240, 0.16);
  house(6.8, -19.5, 6.6, 8.4, 0xe4d8ee, 0x6a4a72, -0.14);
  house(0, -23, 7.2, 9.2, 0xf8ecd2, 0xb05a4a, 0);
  house(-15, -17, 6.4, 8.0, 0xdde8d2, 0x8a5a48, 0.5);
  house(15.2, -17, 6.4, 7.8, 0xf4e2c4, 0x54687e, -0.5);

  // ---- fountain (centre-back) with cat statue ----
  const fountain = new THREE.Group(); fountain.position.set(0, 0, -9.5); s.add(fountain);
  cyl(3.1, 3.4, 0.85, 0xd8c8ae, 0, 0.42, 0, fountain, 36);
  const water = cyl(2.85, 2.85, 0.16,
    new THREE.MeshStandardMaterial({ color: 0x7fc4de, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.9 }),
    0, 0.8, 0, fountain, 36);
  water.castShadow = false;
  cyl(0.42, 0.6, 1.9, 0xcbb694, 0, 1.6, 0, fountain);
  cyl(1.25, 0.85, 0.42, 0xd8c8ae, 0, 2.65, 0, fountain, 30);
  const jets: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const j = cyl(0.035, 0.06, 1.5,
      new THREE.MeshBasicMaterial({ color: 0xbfe6f5, transparent: true, opacity: 0.75 }),
      Math.cos(a) * 1.55, 2.15, Math.sin(a) * 1.55, fountain, 8);
    j.rotation.z = Math.cos(a) * 0.62; j.rotation.x = -Math.sin(a) * 0.62; j.castShadow = false;
    jets.push(j);
  }
  // golden cat statue on top
  const statue = new THREE.Group(); statue.position.set(0, 2.9, 0); fountain.add(statue);
  sph(0.52, 0xd9a83e, 0, 0.55, 0, statue, 1, 1.25, 0.9);
  sph(0.4, 0xd9a83e, 0, 1.42, 0.05, statue);
  cone(0.15, 0.34, 0xd9a83e, -0.24, 1.82, 0.02, statue, 8);
  cone(0.15, 0.34, 0xd9a83e, 0.24, 1.82, 0.02, statue, 8);
  const stTail = cyl(0.09, 0.12, 1.15, 0xd9a83e, 0.62, 0.75, -0.25, statue, 10);
  stTail.rotation.z = -0.5;

  // trees, lamps, bunting, bushes
  function tree(x: number, z: number, sc = 1, blossom = false) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(sc); s.add(g);
    cyl(0.17, 0.28, 2.3, 0x6a4a30, 0, 1.15, 0, g);
    const cols = blossom ? [0xf2b8cc, 0xeaa4c0, 0xf6cbd8, 0xe89ab4] : [0x3a7038, 0x448044, 0x326636, 0x4c8a48];
    [[0, 3.5, 0, 1.55], [-0.95, 2.9, 0.2, 1.05], [0.95, 3.0, -0.15, 1.1], [0.2, 4.4, -0.2, 1.05]]
      .forEach((p, i) => sph(p[3], cols[i], p[0], p[1], p[2], g, 1, 0.92, 1));
  }
  tree(-7.6, 1.5, 0.95, true); tree(7.7, 0.8, 0.9); tree(-8.2, -5.5, 1.1);
  tree(8.3, -6, 1.05, true); tree(-6.2, -13.5, 1.25); tree(6.4, -14, 1.2);
  const lampBulbs: THREE.Mesh[] = [];
  function lamp(x: number, z: number) {
    const g = new THREE.Group(); g.position.set(x, 0, z); s.add(g);
    cyl(0.055, 0.09, 3.4, 0x3a3a42, 0, 1.7, 0, g);
    box(0.36, 0.52, 0.36, 0x44444e, 0, 3.62, 0, g);
    const bulb = sph(0.18, new THREE.MeshBasicMaterial({ color: 0xffe2b0 }), 0, 3.62, 0, g);
    bulb.castShadow = false; lampBulbs.push(bulb);
    cone(0.38, 0.34, 0x3a3a42, 0, 4.04, 0, g, 4);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xffbe6e, transparent: true, opacity: 0.35, depthWrite: false }));
    sp.scale.set(2.7, 2.7, 1); sp.position.y = 3.62; g.add(sp);
  }
  lamp(-5.2, 3.4); lamp(5.2, 3.4); lamp(-5.6, -4.5); lamp(5.6, -4.5); lamp(-4.4, -11); lamp(4.4, -11);
  // bunting strings across plaza
  const flagCols = [0xe86a8a, 0xf2b84b, 0x5fb8a6, 0x7a9ae0, 0xf6e3c2];
  function bunting(a: THREE.Vector3, b: THREE.Vector3) {
    for (let i = 0; i <= 14; i++) {
      const k = i / 14;
      const p = a.clone().lerp(b, k); p.y -= Math.sin(k * Math.PI) * 0.85;
      if (i > 0 && i < 14) {
        const f = cone(0.21, 0.52, flagCols[i % 5], p.x, p.y - 0.26, p.z, s, 4);
        f.rotation.x = Math.PI; f.scale.z = 0.25;
      }
    }
  }
  bunting(new THREE.Vector3(-7.6, 5.6, 1.5), new THREE.Vector3(7.7, 5.6, 0.8));
  bunting(new THREE.Vector3(-8.2, 6.2, -5.5), new THREE.Vector3(8.3, 6.2, -6));
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1, x = side * (6.4 + rnd() * 3.4), z = 4.5 - rnd() * 17;
    sph(0.36 + rnd() * 0.26, [0x3f7a42, 0x356b38, 0x4c8a48][i % 3], x, 0.3, z, s, 1, 0.75, 1);
    if (rnd() < 0.7) sph(0.09, [0xe86a8a, 0xf5e9f5, 0xf2b84b][i % 3], x + 0.2, 0.56, z + 0.15, s);
  }
  // welcome sign
  {
    const g = new THREE.Group(); g.position.set(5.4, 0, 4.6); g.rotation.y = -0.55; s.add(g);
    cyl(0.09, 0.11, 2.4, 0x6a4a30, -0.8, 1.2, 0, g);
    cyl(0.09, 0.11, 2.4, 0x6a4a30, 0.8, 1.2, 0, g);
    const signTex = canvasTex(512, 384, (x) => {
      x.fillStyle = "#7a5638"; x.fillRect(0, 0, 512, 384);
      x.strokeStyle = "#f0dcb0"; x.lineWidth = 8; x.strokeRect(18, 18, 476, 348);
      x.fillStyle = "#f7eac6"; x.textAlign = "center";
      x.font = "italic 600 52px Georgia,serif"; x.fillText("Welcome to", 256, 100);
      x.font = "700 76px Georgia,serif"; x.fillText("CAT TOWN", 256, 205);
      x.font = "italic 600 40px Georgia,serif"; x.fillText("every cat chooses you", 256, 290);
    });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.65, 0.1),
      [M(0x7a5638), M(0x7a5638), M(0x7a5638), M(0x7a5638),
       new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.9 }), M(0x6a4a30)]);
    sign.position.y = 2.2; sign.castShadow = true; g.add(sign);
  }
  // birthday cake table + empty cushion (the cat that didn't come)
  const cakeTable = new THREE.Group(); cakeTable.position.set(-2.6, 0, -1.6); s.add(cakeTable);
  cyl(0.95, 0.95, 0.1, 0xf7efdd, 0, 1.02, 0, cakeTable, 28);
  cyl(0.09, 0.13, 1.0, 0x8a6a4a, 0, 0.5, 0, cakeTable);
  cyl(0.58, 0.62, 0.42, 0xf6cbd8, 0, 1.28, 0, cakeTable, 28);
  cyl(0.42, 0.46, 0.36, 0xfff2f6, 0, 1.67, 0, cakeTable, 28);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    sph(0.09, 0xe84a6a, Math.cos(a) * 0.48, 1.52, Math.sin(a) * 0.48, cakeTable);
  }
  const flames: THREE.Mesh[] = [];
  [-0.16, 0.16].forEach((cx) => {
    cyl(0.035, 0.035, 0.34, 0xf2b84b, cx, 2.02, 0, cakeTable, 10);
    const fl = sph(0.055, new THREE.MeshBasicMaterial({ color: 0xffc94d }), cx, 2.26, 0, cakeTable, 0.8, 1.5, 0.8);
    fl.castShadow = false; flames.push(fl);
  });
  const cushion = new THREE.Group(); cushion.position.set(1.9, 0, -0.9); s.add(cushion);
  cyl(0.72, 0.8, 0.3, 0x8a5a9e, 0, 0.16, 0, cushion, 26);
  cyl(0.58, 0.66, 0.18, 0xa87ab8, 0, 0.36, 0, cushion, 26);

  // ---------- people (soft blocky, simple faces) ----------
  function faceTex(kind: string) {
    return canvasTex(512, 256, (x) => {
      x.fillStyle = "#f0c49a"; x.fillRect(0, 0, 512, 256);
      x.fillStyle = "#241610";
      [-48, 48].forEach((o) => { x.beginPath(); x.ellipse(256 + o, 112, 13, 21, 0, 0, 7); x.fill(); });
      x.fillStyle = "rgba(255,255,255,.85)";
      [-44, 52].forEach((o) => { x.beginPath(); x.ellipse(256 + o, 104, 4.5, 6, 0, 0, 7); x.fill(); });
      x.fillStyle = "rgba(240,140,140,.5)";
      [-92, 92].forEach((o) => { x.beginPath(); x.ellipse(256 + o, 152, 24, 13, 0, 0, 7); x.fill(); });
      x.strokeStyle = "#7a4632"; x.lineWidth = 6; x.lineCap = "round";
      if (kind === "sad") { x.beginPath(); x.arc(256, 188, 18, Math.PI * 1.2, Math.PI * 1.8); x.stroke(); }
      else { x.beginPath(); x.arc(256, 152, 21, 0.35, Math.PI - 0.35); x.stroke(); }
      x.strokeStyle = "rgba(70,44,28,.8)"; x.lineWidth = 5;
      x.beginPath(); x.moveTo(186, 74); x.lineTo(226, 66); x.stroke();
      x.beginPath(); x.moveTo(326, 74); x.lineTo(286, 66); x.stroke();
    });
  }
  interface PersonOpts {
    x: number; z: number; ry?: number; scale?: number; hair: number; coat: number;
    legs: number; skin?: number; skirt?: boolean; bun?: boolean; hat?: number; scarf?: number;
  }
  function person(o: PersonOpts) {
    const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.ry || 0;
    if (o.scale) g.scale.setScalar(o.scale); s.add(g);
    const skin = o.skin ?? 0xf0c49a;
    const legs = [-0.23, 0.23].map((lx) => {
      const hip = new THREE.Group(); hip.position.set(lx, 1.02, 0); g.add(hip);
      box(0.4, 0.95, 0.46, o.legs, 0, -0.5, 0, hip);
      box(0.44, 0.2, 0.7, 0x4a3444, 0, -0.92, 0.1, hip);
      return hip;
    });
    box(1.04, 1.24, 0.6, o.coat, 0, 1.68, 0, g);
    box(1.1, 0.3, 0.64, o.coat, 0, 2.26, 0, g);
    if (o.skirt) { const sk = cyl(0.6, 0.92, 0.62, o.coat, 0, 0.98, 0, g, 4); sk.rotation.y = Math.PI / 4; sk.scale.z = 0.74; }
    if (o.scarf !== undefined) {
      const sc = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.16, 12, 24), M(o.scarf, 0.95));
      sc.position.set(0, 2.42, 0); sc.rotation.x = Math.PI / 2; sc.castShadow = true; g.add(sc);
    }
    const arms: Record<string, THREE.Group> = {};
    [-1, 1].forEach((side) => {
      const arm = new THREE.Group(); arms[side < 0 ? "L" : "R"] = arm;
      arm.position.set(side * 0.7, 2.26, 0); arm.rotation.z = side * 0.16; g.add(arm);
      box(0.36, 1.0, 0.42, o.coat, 0, -0.48, 0, arm);
      box(0.36, 0.36, 0.4, skin, 0, -1.2, 0, arm); // blocky hand, no fingers
    });
    const headG = new THREE.Group(); headG.position.set(0, 2.55, 0); g.add(headG);
    cyl(0.16, 0.18, 0.24, skin, 0, -0.03, 0, headG);
    const faceMat = new THREE.MeshStandardMaterial({ map: faceTex("happy"), roughness: 0.6 });
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.98, 36),
      [faceMat, M(skin, 0.6), M(skin, 0.6)]);
    head.position.set(0, 0.59, 0); head.scale.z = 0.94; head.rotation.y = Math.PI;
    head.castShadow = true; headG.add(head);
    // hair: cap + sweep fringe + long side/back masses
    sph(0.6, o.hair, 0, 0.95, -0.16, headG, 1.06, 0.88, 1.06);
    const sweep = sph(0.52, o.hair, 0.14, 1.11, 0.18, headG, 1.18, 0.55, 0.9); sweep.rotation.z = -0.22;
    [-1, 1].forEach((side) => {
      const lock = sph(0.32, o.hair, side * 0.58, 0.05, -0.14, headG, 0.72, 2.3, 0.85);
      lock.rotation.z = side * 0.06;
      const tip = cone(0.2, 0.8, o.hair, side * 0.6, -1.15, -0.14, headG, 12);
      tip.rotation.x = Math.PI; tip.scale.z = 0.8;
    });
    sph(0.54, o.hair, 0, -0.05, -0.42, headG, 1.05, 2.0, 0.6);
    if (o.bun) sph(0.3, o.hair, 0, 1.42, -0.3, headG);
    if (o.hat !== undefined) {
      cyl(0.72, 0.76, 0.1, o.hat, 0, 1.18, 0, headG, 28);
      cyl(0.46, 0.5, 0.42, o.hat, 0, 1.42, 0, headG, 28);
    }
    g.userData = { legs, arms, head: headG, faceMat };
    return g;
  }
  const mira = person({ x: 0, z: 1.5, hair: 0x1f6f6a, coat: 0xf2b84b, legs: 0x7a4a62, skirt: true });
  const elder = person({ x: -3.4, z: -3.4, ry: 0.5, hair: 0xd8d3cc, coat: 0x6a4a7e, legs: 0x4a3a52, bun: true, scarf: 0xe8dcc8, scale: 0.96 });
  const folkA = person({ x: -3.9, z: 0.6, ry: 0.45, hair: 0x3a2418, coat: 0x5f8a6a, legs: 0x3e4a5a });
  const folkB = person({ x: 3.9, z: 0.4, ry: -0.45, hair: 0xe3c184, coat: 0xe87a9a, legs: 0x5a4a6e, skirt: true });
  const folkC = person({ x: 2.9, z: -4.6, ry: -0.3, hair: 0x22202a, coat: 0x4a6a9e, legs: 0x333a44, hat: 0xd8c49a });

  // ---------- cats ----------
  interface CatOpts { x: number; z: number; ry?: number; fur: number; belly?: number; scale?: number; princess?: boolean }
  function cat(o: CatOpts) {
    const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.ry || 0;
    if (o.scale) g.scale.setScalar(o.scale); s.add(g);
    const body = sph(0.42, o.fur, 0, 0.52, 0, g, 0.92, 0.88, 1.3);
    if (o.belly !== undefined) sph(0.34, o.belly, 0, 0.44, 0.14, g, 0.8, 0.8, 1.1);
    const headG = new THREE.Group(); headG.position.set(0, 0.82, 0.48); g.add(headG);
    sph(0.34, o.fur, 0, 0, 0, headG, 1, 0.92, 0.95);
    sph(0.2, o.belly ?? o.fur, 0, -0.1, 0.24, headG, 1, 0.75, 0.8); // muzzle
    sph(0.045, 0xe87a9a, 0, -0.03, 0.42, headG); // nose
    [-1, 1].forEach((side) => {
      const ear = cone(0.13, 0.3, o.fur, side * 0.2, 0.34, -0.02, headG, 8);
      ear.rotation.z = side * -0.18;
      cone(0.07, 0.18, 0xf2a8bc, side * 0.2, 0.32, 0.03, headG, 8).rotation.z = side * -0.18;
      const eye = sph(0.055, 0x241610, side * 0.14, 0.08, 0.3, headG, 0.8, 1.25, 0.5);
      eye.castShadow = false;
      sph(0.02, 0xffffff, side * 0.12, 0.12, 0.34, headG).castShadow = false;
    });
    const legs: THREE.Group[] = [];
    [[-0.2, 0.32], [0.2, 0.32], [-0.2, -0.36], [0.2, -0.36]].forEach((p) => {
      const leg = new THREE.Group(); leg.position.set(p[0], 0.42, p[1]); g.add(leg);
      cyl(0.085, 0.1, 0.42, o.fur, 0, -0.2, 0, leg, 12);
      sph(0.11, o.belly ?? o.fur, 0, -0.4, 0.05, leg, 1, 0.6, 1.25);
      legs.push(leg);
    });
    const tail = new THREE.Group(); tail.position.set(0, 0.68, -0.52); g.add(tail);
    const t1 = cyl(0.06, 0.085, 0.62, o.fur, 0, 0.26, -0.1, tail, 10); t1.rotation.x = 0.5;
    const t2 = cyl(0.045, 0.06, 0.5, o.fur, 0, 0.62, -0.32, tail, 10); t2.rotation.x = -0.35;
    sph(0.075, o.belly ?? o.fur, 0, 0.85, -0.26, tail);
    if (o.princess) {
      // golden crown + pink bow + jewel collar
      const crown = new THREE.Group(); crown.position.set(0, 0.36, 0.02); crown.rotation.z = 0.1; headG.add(crown);
      cyl(0.2, 0.23, 0.16, 0xf2c14e, 0, 0.06, 0, crown, 18);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        cone(0.055, 0.2, 0xf2c14e, Math.cos(a) * 0.17, 0.22, Math.sin(a) * 0.17, crown, 6);
        sph(0.035, [0xe84a6a, 0x5fb8e0, 0x9a6ae0][i % 3], Math.cos(a) * 0.2, 0.06, Math.sin(a) * 0.2, crown);
      }
      sph(0.05, 0xe84a6a, 0, 0.34, 0, crown);
      const bowG = new THREE.Group(); bowG.position.set(0.3, 0.3, 0.1); bowG.rotation.z = -0.2; headG.add(bowG);
      [-1, 1].forEach((side) => {
        const loop = sph(0.11, 0xe86a9a, side * 0.11, 0.02, 0, bowG, 1.3, 0.8, 0.45);
        loop.rotation.z = side * 0.45;
      });
      sph(0.06, 0xd94a7e, 0, 0, 0.03, bowG);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 10, 26), M(0xf2c14e, 0.4));
      collar.position.set(0, 0.62, 0.42); collar.rotation.x = Math.PI / 2 - 0.35; g.add(collar);
      sph(0.07, 0xe84a6a, 0, 0.42, 0.68, g);
    }
    g.userData = { legs, tail, head: headG, body };
    return g;
  }
  const catA = cat({ x: -3.1, z: 1.5, ry: 0.5, fur: 0xe08a3e, belly: 0xf7e3c2, scale: 1.35 });       // orange, folkA
  const catB = cat({ x: 3.2, z: 1.4, ry: -0.5, fur: 0x9aa0a8, belly: 0xe8eaee, scale: 1.35 });        // grey, folkB
  const catC = cat({ x: 2.2, z: -3.7, ry: -0.2, fur: 0x33303a, belly: 0x55505e, scale: 1.35 });       // black, folkC
  const catD = cat({ x: -4.3, z: -2.6, ry: 0.8, fur: 0xf2ead8, belly: 0xffffff, scale: 1.2 }); // elder's cream cat
  const princess = cat({ x: 0, z: -6, fur: 0xffffff, belly: 0xfff2f6, scale: 1.55, princess: true });
  // sparkles around princess
  const sparkles: THREE.Sprite[] = [];
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xffd94d, transparent: true, opacity: 0, depthWrite: false }));
    sp.scale.set(0.55, 0.55, 1); s.add(sp); sparkles.push(sp);
  }
  // heart / bell icons for CTA
  function iconSprite(draw: (x: CanvasRenderingContext2D) => void) {
    const t = canvasTex(256, 256, draw);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
    sp.scale.set(0.001, 0.001, 1); s.add(sp); return sp;
  }
  const heart = iconSprite((x) => {
    x.fillStyle = "#ff3b5c"; x.beginPath();
    x.moveTo(128, 215); x.bezierCurveTo(20, 140, 35, 45, 88, 45);
    x.bezierCurveTo(115, 45, 128, 68, 128, 82); x.bezierCurveTo(128, 68, 141, 45, 168, 45);
    x.bezierCurveTo(221, 45, 236, 140, 128, 215); x.fill();
    x.fillStyle = "rgba(255,255,255,.35)"; x.beginPath(); x.ellipse(88, 82, 22, 13, -0.6, 0, 7); x.fill();
  });
  const bell = iconSprite((x) => {
    x.fillStyle = "#f2c14e"; x.beginPath();
    x.moveTo(128, 38); x.bezierCurveTo(180, 38, 196, 95, 196, 150); x.lineTo(212, 182);
    x.lineTo(44, 182); x.lineTo(60, 150); x.bezierCurveTo(60, 95, 76, 38, 128, 38); x.fill();
    x.fillStyle = "#d99a26"; x.beginPath(); x.arc(128, 205, 22, 0, 7); x.fill();
  });
  const miniHearts = [heart];
  for (let i = 0; i < 5; i++) miniHearts.push(iconSprite((x) => {
    x.fillStyle = "#ff6a8a"; x.beginPath();
    x.moveTo(128, 215); x.bezierCurveTo(20, 140, 35, 45, 88, 45);
    x.bezierCurveTo(115, 45, 128, 68, 128, 82); x.bezierCurveTo(128, 68, 141, 45, 168, 45);
    x.bezierCurveTo(221, 45, 236, 140, 128, 215); x.fill();
  }));

  // ---------- posing ----------
  function walkPose(av: THREE.Group, x0: number, z0: number, x1: number, z1: number,
                    p: number, ry: number, headYaw: number, headPitch: number, phase0 = 0) {
    const dist = Math.hypot(x1 - x0, z1 - z0) * p, phase = dist * 2.55 + phase0;
    const speed = Math.sin(Math.PI * clamp01(p)), amp = 0.62 * Math.min(1, speed * 1.7);
    av.position.set(lerp(x0, x1, p), Math.abs(Math.sin(phase)) * 0.075 * Math.min(1, speed * 1.5), lerp(z0, z1, p));
    av.rotation.set(0, ry + Math.sin(phase) * 0.045 * amp, Math.sin(phase) * 0.028 * amp);
    const R = av.userData;
    R.legs[0].rotation.x = Math.sin(phase) * amp; R.legs[1].rotation.x = Math.sin(phase + Math.PI) * amp;
    R.arms.L.rotation.set(Math.sin(phase + Math.PI) * amp * 0.78, 0, -0.16);
    R.arms.R.rotation.set(Math.sin(phase) * amp * 0.78, 0, 0.16);
    R.head.rotation.set(headPitch, headYaw, Math.sin(phase) * 0.03 * amp);
    return R;
  }
  function idlePose(av: THREE.Group, x: number, z: number, ry: number, t: number,
                    headYaw: number, headPitch: number, talk = false) {
    av.position.set(x, Math.sin(t * 1.7 + x) * 0.018, z);
    av.rotation.set(0, ry, Math.sin(t * 0.9 + x) * 0.012);
    const R = av.userData;
    R.legs[0].rotation.x = 0; R.legs[1].rotation.x = 0;
    const g = talk ? Math.sin(t * 5.2) * 0.16 : 0;
    R.arms.L.rotation.set(-0.08 + g, 0, -0.16); R.arms.R.rotation.set(-0.08 - g, 0, 0.16);
    R.head.rotation.set(headPitch + Math.sin(t * 1.3 + x) * 0.02,
      headYaw + Math.sin(t * 0.7 + x) * 0.03, talk ? Math.sin(t * 5.2) * 0.035 : 0);
    return R;
  }
  function catPose(c: THREE.Group, x: number, z: number, ry: number, t: number,
                   mode: "sit" | "walk" | "hop", p = 0, x0 = 0, z0 = 0) {
    const R = c.userData;
    if (mode === "walk") {
      const dist = Math.hypot(x - x0, z - z0) * p, phase = dist * 4.4;
      const speed = Math.sin(Math.PI * clamp01(p)), amp = 0.7 * Math.min(1, speed * 1.8);
      c.position.set(lerp(x0, x, p), Math.abs(Math.sin(phase)) * 0.05 * amp, lerp(z0, z, p));
      R.legs[0].rotation.x = Math.sin(phase) * amp; R.legs[3].rotation.x = Math.sin(phase) * amp;
      R.legs[1].rotation.x = Math.sin(phase + Math.PI) * amp; R.legs[2].rotation.x = Math.sin(phase + Math.PI) * amp;
    } else {
      const hop = mode === "hop" ? Math.abs(Math.sin(t * 4.2 + x)) * 0.22 : 0;
      c.position.set(x, hop, z);
      R.legs.forEach((l: THREE.Group) => { l.rotation.x = 0; });
    }
    c.rotation.y = ry;
    R.tail.rotation.z = Math.sin(t * 2.4 + x * 2) * 0.35;
    R.tail.rotation.x = Math.sin(t * 1.8 + z) * 0.12;
    R.head.rotation.y = Math.sin(t * 0.9 + x) * 0.22;
    R.head.rotation.x = Math.sin(t * 1.4 + z) * 0.07;
    R.body.scale.y = 0.88 + Math.sin(t * 2.6 + x) * 0.02; // breathing
  }
  function camMove(t: number, a: number, b: number, from: number[], to: number[],
                   lookFrom: number[], lookTo: number[], fov = 42) {
    const k = smoother((t - a) / (b - a));
    cam.position.set(lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k));
    cam.lookAt(lerp(lookFrom[0], lookTo[0], k), lerp(lookFrom[1], lookTo[1], k), lerp(lookFrom[2], lookTo[2], k));
    cam.fov = fov; cam.updateProjectionMatrix();
  }
  const dayTop = new THREE.Color(0x7fb2e8), dayMid = new THREE.Color(0xf2c48d), dayBot = new THREE.Color(0xffd9a8);
  const nightTop = new THREE.Color(0x141c3e), nightMid = new THREE.Color(0x2c3464), nightBot = new THREE.Color(0x4a3a5e);
  const dayFog = new THREE.Color(0xe8b48a), nightFog = new THREE.Color(0x232a4a);

  function draw(t: number) {
    // day -> night from CTA end (seg6) to princess reveal
    const night = smoother((t - STARTS[6] + 1.2) / 5.5);
    skyUni.top.value.copy(dayTop).lerp(nightTop, night);
    skyUni.mid.value.copy(dayMid).lerp(nightMid, night);
    skyUni.bot.value.copy(dayBot).lerp(nightBot, night);
    (s.fog as THREE.FogExp2).color.copy(dayFog).lerp(nightFog, night);
    sun.intensity = lerp(2.0, 0.45, night);
    sun.color.setHex(0xffd9a0).lerp(new THREE.Color(0xaac0ee), night);
    hemi.intensity = lerp(1.0, 0.5, night);
    rim.intensity = lerp(0.7, 0.35, night);
    lampLight.intensity = night * 55;
    winWarm.emissiveIntensity = lerp(0.9, 1.9, night);
    starMat.opacity = night * 0.9;
    (moonBall.material as THREE.MeshBasicMaterial).opacity = night;
    (sunBall.material as THREE.MeshBasicMaterial).color.setHex(0xffe9bb).lerp(new THREE.Color(0xff9a6a), night);
    sunBall.position.y = lerp(13, 4.5, night);
    flames.forEach((f, i) => { f.scale.y = 1.5 + Math.sin(t * 11 + i * 2) * 0.35; });
    jets.forEach((j, i) => { (j.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(t * 6 + i) * 0.2; });
    water.position.y = 0.8 + Math.sin(t * 2.2) * 0.015;
    heart.scale.set(0.001, 0.001, 1); bell.scale.set(0.001, 0.001, 1);
    miniHearts.forEach((h) => h.scale.set(0.001, 0.001, 1));
    sparkles.forEach((sp) => { (sp.material as THREE.SpriteMaterial).opacity = 0; });
    princess.visible = t >= STARTS[6] - 0.5;
    cakeTable.visible = t < STARTS[6];
    cushion.visible = t < STARTS[7];

    const folkIdle = (tt: number, cheer = false) => {
      const RA = idlePose(folkA, -3.9, 0.6, 0.45, tt, 0.3, 0, cheer);
      const RB = idlePose(folkB, 3.9, 0.4, -0.45, tt, -0.3, 0, cheer);
      idlePose(folkC, 2.9, -4.6, -0.3, tt, -0.2, 0, false);
      if (cheer) {
        RA.arms.R.rotation.z = 2.5 + Math.sin(tt * 6) * 0.3;
        RB.arms.L.rotation.z = -2.5 - Math.sin(tt * 6 + 1) * 0.3;
      }
      catPose(catA, -3.1, 1.5, 0.5, tt, cheer ? "hop" : "sit");
      catPose(catB, 3.2, 1.4, -0.5, tt, cheer ? "hop" : "sit");
      catPose(catC, 2.2, -3.7, -0.2, tt, "sit");
      catPose(catD, -4.3, -2.6, 0.8, tt, "sit");
    };

    if (t < STARTS[1]) { // S1 everyone has a cat except me: Mira walks centre, folk + cats sides
      const p = smoother(t / STARTS[1]);
      walkPose(mira, -0.4, -5.5, -0.2, 2.2, p, 0.05, Math.sin(t * 0.6) * 0.4, 0.05);
      idlePose(elder, -3.4, -3.4, 0.5, t, 0.3, 0, false);
      folkIdle(t);
      camMove(t, 0, STARTS[1], [4.2, 2.2, 14.5], [-3.2, 3.6, 15.5], [0, 2.3, -3], [-0.2, 2.5, 1.2], 44);
    } else if (t < STARTS[2]) { // S2 the rule: folk cheer, cats hop, Mira watches
      const lt = seg(t, 1);
      idlePose(mira, -0.2, 2.2, 0.1, t, Math.sin(lt * 0.9) * 0.55, 0.08, lt > 2);
      idlePose(elder, -3.4, -3.4, 0.5, t, 0.3, 0, lt < 3);
      folkIdle(t, true);
      camMove(t, STARTS[1], STARTS[2], [-5.4, 3.4, 14.0], [4.8, 3.9, 14.8], [0, 2.4, 0], [0, 2.5, 0.8], 42);
    } else if (t < STARTS[3]) { // S3 birthday: Mira by cake, looks at empty cushion, waits
      const lt = seg(t, 2);
      const R = idlePose(mira, -0.9, 0.6, 0.35, t, Math.sin(lt * 1.1) * 0.6, 0.12, lt < 3.4);
      if (lt > 3.4) { R.head.rotation.x = 0.34; R.arms.L.rotation.x = -0.5; R.arms.R.rotation.x = -0.5; }
      idlePose(elder, -3.6, -3.2, 0.55, t, 0.35, 0, false);
      folkIdle(t);
      camMove(t, STARTS[2], STARTS[3], [3.6, 3.1, 13.2], [-2.4, 3.3, 11.6], [-0.6, 2.2, -0.4], [-0.4, 2.3, 0], 41);
    } else if (t < STARTS[4]) { // S4 elder: no cat came for you?
      const lt = seg(t, 3), p = smoother(Math.min(1, lt / 1.8));
      walkPose(elder, -3.6, -3.2, -2.1, -0.4, p, 0.75, 0.5, 0.05);
      if (lt > 1.8) {
        const R = idlePose(elder, -2.1, -0.4, 0.75, t, 0.5, 0.05, true);
        R.arms.R.rotation.x = -0.9 + Math.sin(t * 3) * 0.15;
      }
      const RM = idlePose(mira, -0.9, 0.6, -0.5, t, -0.45, 0.3, false);
      RM.head.rotation.x = 0.36;
      folkIdle(t);
      camMove(t, STARTS[3], STARTS[4], [-4.4, 3.3, 12.4], [-1.2, 3.15, 11.2], [-1.6, 2.4, -0.4], [-1.4, 2.45, 0], 41);
    } else if (t < STARTS[5]) { // S5 not one... Mira walks away sad
      const lt = seg(t, 4), p = smoother(lt / (STARTS[5] - STARTS[4]));
      const R = walkPose(mira, -0.9, 0.6, 0.7, 3.4, p, 0.25, 0, 0.38);
      R.head.rotation.x = 0.4;
      idlePose(elder, -2.1, -0.4, 0.75, t, 0.5, 0.1, false);
      folkIdle(t);
      camMove(t, STARTS[4], STARTS[5], [2.8, 3.2, 13.6], [-2.0, 3.0, 14.6], [0, 2.3, 0.6], [0.4, 2.35, 2.4], 42);
    } else if (t < STARTS[6]) { // S6 CTA: Mira to camera, wave, heart + bell pop
      const lt = seg(t, 5);
      const R = idlePose(mira, 0, 3.2, 0, t, Math.sin(t * 0.8) * 0.08, -0.02, true);
      const wave = smoother(lt / 0.6) * (1 - smoother((lt - 4.9) / 0.7));
      R.arms.R.rotation.z = lerp(0.16, 2.5 + Math.sin(lt * 7.5) * 0.36, wave);
      idlePose(elder, -3.2, -1.2, 0.5, t, 0.35, 0, false);
      folkIdle(t);
      const pop = (k: number) => (k <= 0 ? 0.001 : 1.3 * Math.sin(Math.min(1, k) * Math.PI * 0.62));
      heart.position.set(-1.35, 4.1, 4.1); heart.scale.set(pop(smoother((lt - 1.0) / 0.45)), pop(smoother((lt - 1.0) / 0.45)), 1);
      bell.position.set(1.35, 4.1, 4.1); bell.scale.set(pop(smoother((lt - 2.4) / 0.45)), pop(smoother((lt - 2.4) / 0.45)), 1);
      camMove(t, STARTS[5], STARTS[6], [-2.4, 3.2, 14.4], [1.6, 3.45, 12.8], [0, 2.7, 2.8], [0, 2.8, 3.0], 40);
    } else if (t < STARTS[7]) { // S7 night: tiny paws behind her
      const lt = seg(t, 6);
      const p = smoother(Math.min(1, lt / 2.6));
      walkPose(mira, 0, 3.2, -0.5, 0.8, p, Math.PI + 0.15, 0, 0.1);
      if (lt > 2.6) {
        const R = idlePose(mira, -0.5, 0.8, Math.PI + 0.15 - smoother((lt - 2.6) / 0.9) * 2.4, t, 0.4, 0.15, lt > 3.4);
        R.arms.L.rotation.x = -0.7; R.arms.R.rotation.x = -0.7;
      }
      const cp = smoother(clamp01((lt - 1.4) / 2.2));
      catPose(princess, 0.9, -0.6, 2.6, t, "walk", cp, 1.8, -4.6);
      idlePose(elder, -3.6, -3.0, 0.55, t, 0.35, 0, false);
      folkIdle(t);
      camMove(t, STARTS[6], STARTS[7], [3.4, 3.0, 14.8], [-3.4, 3.3, 12.6], [0, 2.4, 1.6], [0, 2.2, 0.2], 42);
    } else if (t < STARTS[8]) { // S8 white cat with golden crown follows her
      const lt = seg(t, 7), p = smoother(Math.min(1, lt / 3.6));
      walkPose(mira, -0.5, 0.8, 0.6, 3.0, p, 0.2, -0.35, 0.22);
      if (lt > 3.6) idlePose(mira, 0.6, 3.0, 0.2, t, -0.4, 0.3, true);
      catPose(princess, 0.1, 1.7, 0.25, t, "walk", p, 0.9, -0.6);
      sparkles.forEach((sp, i) => {
        const a = t * 1.6 + i * 0.63;
        sp.position.set(princess.position.x + Math.cos(a) * 0.85,
          1.15 + Math.sin(t * 2.4 + i) * 0.4, princess.position.z + Math.sin(a) * 0.85);
        (sp.material as THREE.SpriteMaterial).opacity = 0.35 + 0.4 * Math.abs(Math.sin(t * 3 + i * 1.7));
      });
      idlePose(elder, -3.6, -3.0, 0.55, t, 0.35, 0, false);
      folkIdle(t);
      camMove(t, STARTS[7], STARTS[8], [-3.8, 2.6, 13.4], [2.6, 2.9, 12.0], [0.2, 1.9, 0.8], [0.4, 2.0, 2.2], 41);
    } else if (t < STARTS[9]) { // S9 elder: she is the princess cat!
      const lt = seg(t, 8), p = smoother(Math.min(1, lt / 1.7));
      walkPose(elder, -3.6, -3.0, -2.2, 0.9, p, 0.8, 0.45, 0.02);
      if (lt > 1.7) {
        const R = idlePose(elder, -2.2, 0.9, 0.8, t, 0.45, 0.05, true);
        R.arms.L.rotation.z = -1.9; R.arms.R.rotation.z = 1.9; // arms wide in wonder
        elder.rotation.x = Math.sin(Math.min(1, (lt - 1.7) / 1.2) * Math.PI) * 0.16; // little bow
      }
      idlePose(mira, 0.6, 3.0, -0.35, t, -0.4, 0.25, lt > 2.4);
      catPose(princess, 0.1, 1.7, 0.3, t, "sit");
      princess.userData.head.rotation.x = -0.18; // proud chin up
      sparkles.forEach((sp, i) => {
        const a = t * 1.9 + i * 0.63;
        sp.position.set(princess.position.x + Math.cos(a) * 0.95,
          1.3 + Math.sin(t * 2.8 + i) * 0.45, princess.position.z + Math.sin(a) * 0.95);
        (sp.material as THREE.SpriteMaterial).opacity = 0.45 + 0.45 * Math.abs(Math.sin(t * 3.4 + i * 1.7));
      });
      folkIdle(t, lt > 2.2);
      camMove(t, STARTS[8], STARTS[9], [4.4, 3.2, 13.8], [-3.6, 3.5, 13.2], [0, 2.2, 1.6], [-0.4, 2.3, 1.8], 42);
    } else if (t < STARTS[10]) { // S10 she was waiting for me: Mira kneels, cat rubs, hearts
      const lt = seg(t, 9), p = smoother(Math.min(1, lt / 1.6));
      const R = idlePose(mira, 0.6, 3.0, -0.2, t, -0.25, 0.3, true);
      mira.position.y = -0.55 * p; mira.rotation.x = 0.22 * p; // kneel-ish bend
      R.arms.L.rotation.x = -0.9 * p; R.arms.R.rotation.x = -0.9 * p;
      const cp = smoother(clamp01((lt - 0.7) / 1.8));
      catPose(princess, 0.35, 2.35, 0.15, t, "walk", cp, 0.1, 1.7);
      if (lt > 2.5) catPose(princess, 0.35, 2.35, 0.15 + Math.sin(t * 2.2) * 0.3, t, "sit");
      miniHearts.forEach((h, i) => {
        const k = clamp01((lt - 2.2 - i * 0.35) / 1.6);
        const sc = k <= 0 ? 0.001 : 0.55 * Math.sin(Math.min(1, k) * Math.PI * 0.7);
        h.position.set(0.45 + Math.sin(i * 2.4) * 0.8, 2.1 + k * 1.5, 2.9);
        h.scale.set(sc, sc, 1);
      });
      idlePose(elder, -2.2, 0.9, 0.8, t, 0.45, 0.05, false);
      folkIdle(t);
      camMove(t, STARTS[9], STARTS[10], [-3.2, 2.8, 13.0], [2.2, 3.0, 11.8], [0.4, 2.0, 2.4], [0.45, 2.1, 2.7], 40);
    } else { // S11-12 vote: Mira + princess centre, folk/elder sides, point 1 then 2
      const lt = seg(t, 10);
      const R = idlePose(mira, 0, 2.9, Math.sin(t * 0.45) * 0.2, t, Math.sin(t * 0.45) * 0.45, 0.04, lt > 0.6);
      catPose(princess, 0.85, 2.5, 0.25, t, "sit");
      princess.userData.head.rotation.x = -0.15;
      sparkles.forEach((sp, i) => {
        const a = t * 1.7 + i * 0.63;
        sp.position.set(princess.position.x + Math.cos(a) * 0.9,
          1.25 + Math.sin(t * 2.6 + i) * 0.42, princess.position.z + Math.sin(a) * 0.9);
        (sp.material as THREE.SpriteMaterial).opacity = 0.4 + 0.4 * Math.abs(Math.sin(t * 3.2 + i * 1.7));
      });
      idlePose(elder, -2.6, 1.2, 0.55, t, 0.4, 0.02, false);
      folkIdle(t);
      const vt = t - STARTS[11];
      if (vt > 0) {
        const pl = smoother((vt - 0.6) / 0.5) * (1 - smoother((vt - 2.9) / 0.5));
        const pr = smoother((vt - 3.4) / 0.5);
        R.arms.L.rotation.z = lerp(R.arms.L.rotation.z, -1.55, pl);
        R.arms.R.rotation.z = lerp(R.arms.R.rotation.z, 1.55, pr);
      }
      camMove(t, STARTS[10], TOTAL, [3.4, 3.5, 16.2], [-0.7, 3.3, 13.8], [0.2, 2.5, 2.2], [0.2, 2.6, 2.6], 41);
    }
    renderer.render(s, cam);
  }
  return { draw, dispose: () => renderer.dispose() };
}
