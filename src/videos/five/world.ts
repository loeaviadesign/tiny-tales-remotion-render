// Generic painted-diorama world in the bridge look: sky stops, camera-relative sun,
// two-tone lam() materials, HD painted textures, ink-outlined props, houses from build.ts.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house } from "./build";
import { grassHD, cobbleHD, stoneHD, planksHD, waterNear, cloudHD, ctex, rep } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { twoTone, untone, TONE, CHAR } from "./shade";
import { NOINK } from "./ink";
import { ActorDef, FxDef, Cast } from "./actors";
import { V3, clamp01, smooth, glide } from "./story";

export type PropKind = "lighthouse" | "boat" | "moon" | "rocks" | "hourglass" | "palm" | "camel" | "door" | "dune"
  | "umbrella" | "bucket" | "clocktower" | "snowman" | "train" | "pine" | "cabin" | "bakery" | "fountain"
  | "mirror" | "jar" | "key" | "lamp" | "tree" | "stall" | "sign" | "seeds" | "paperboat" | "bell" | "bun";
export type PropDef = { kind: PropKind; x: number; y?: number; z: number; s?: number; yaw?: number; color?: string;
  /** animation: [t0,t1] window + mode */
  anim?: { t0: number; t1: number; mode: "rise" | "fall" | "spin" | "bob" | "follow" | "glow" | "tip" | "open" | "rain" | "snow" | "sandup" | "blink" | "moveX"; dx?: number; dz?: number; dy?: number } };
export type CamKey = { t: number; pos: V3; look: V3; fov?: number; roll?: number; cut?: boolean };
export type StoryDef = {
  id: string; title: string; frames: number; cta: number; voteAt: number;
  vote: [string, string]; light: "day" | "golden";
  ground: "grass" | "cobble" | "sand" | "snow" | "water" | "plaza";
  houses?: number; houseZ?: number; mountains?: boolean; sea?: boolean;
  sky?: [string, string, string]; fog?: string;
  actors: ActorDef[]; fx: FxDef[]; props: PropDef[]; cams: CamKey[];
  rain?: [number, number]; snow?: [number, number];
};

const M = (color: string) => lam("c" + color, () => ({ color }));
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return g;
};
const beam = (a: THREE.Vector3, b: THREE.Vector3, th: number) => {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b), th);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
  return g.applyMatrix4(m);
};

function buildProp(p: PropDef): THREE.Group {
  const g = new THREE.Group(); const b = new Batch(); const s = p.s ?? 1;
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: THREE.Material) =>
    b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 1), mat);
  const cyl = (x: number, y: number, z: number, r0: number, r1: number, h: number, mat: THREE.Material, seg = 14) => {
    const geo = new THREE.CylinderGeometry(r1, r0, h, seg); geo.translate(x, y + h / 2, z); b.add(geo, mat);
  };
  const cone = (x: number, y: number, z: number, r: number, h: number, mat: THREE.Material, seg = 14) => {
    const geo = new THREE.ConeGeometry(r, h, seg); geo.translate(x, y + h / 2, z); b.add(geo, mat);
  };
  const sph = (x: number, y: number, z: number, r: number, mat: THREE.Material, sy = 1) => {
    const geo = new THREE.SphereGeometry(r, 18, 14); geo.scale(1, sy, 1); geo.translate(x, y, z); b.add(geo, mat);
  };
  const C = p.color ?? "#c94f4f";
  switch (p.kind) {
    case "lighthouse": {
      for (let i = 0; i < 5; i++) cyl(0, i * 1.5, 0, 1.15 - i * 0.09, 1.06 - i * 0.09, 1.5, M(i % 2 ? "#f2ead8" : "#c94f4f"));
      cyl(0, 7.5, 0, 0.85, 0.85, 0.25, M("#3d414c")); cyl(0, 7.75, 0, 0.55, 0.55, 0.9, M("#ffe9a8"));
      cone(0, 8.65, 0, 0.85, 0.9, M("#3d414c")); box(-0.3, 0, 0.95, 0.3, 1.4, 1.1, M("#5a3b2a")); break;
    }
    case "boat": {
      box(-1.6, 0.25, -0.55, 1.6, 0.75, 0.55, M(C)); box(-1.85, 0.55, -0.62, -1.55, 0.95, 0.62, M(C));
      box(1.55, 0.55, -0.62, 1.9, 1.0, 0.62, M(C)); box(-1.5, 0.72, -0.45, 1.5, 0.85, 0.45, M("#a8744a"));
      cyl(0.2, 0.8, 0, 0.06, 0.05, 2.2, M("#7d5234")); break;
    }
    case "paperboat": box(-0.4, 0, -0.16, 0.4, 0.22, 0.16, M("#f7f3ea")); cone(0, 0.2, 0, 0.28, 0.4, M("#ffffff"), 4); break;
    case "moon": {
      const m = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 18),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 1.55), fog: false }));
      m.layers.set(NOINK); g.add(m);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex("halo2", 128, 128, (gg) => {
        const gr = gg.createRadialGradient(64, 64, 4, 64, 64, 64);
        gr.addColorStop(0, "rgba(255,244,200,.85)"); gr.addColorStop(1, "rgba(255,244,200,0)");
        gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128);
      }), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      halo.scale.set(11, 11, 1); halo.layers.set(NOINK); g.add(halo); break;
    }
    case "rocks": sph(-1, 0.3, 0, 1.1, M("#6b7280"), 0.7); sph(0.6, 0.45, 0.3, 1.4, M("#7d8590"), 0.75); sph(1.8, 0.25, -0.2, 0.8, M("#5d6672"), 0.65); break;
    case "hourglass": {
      cyl(0, 0, 0, 1.15, 1.15, 0.28, M("#7d5234")); cyl(0, 3.4, 0, 1.15, 1.15, 0.28, M("#7d5234"));
      for (const a of [0, 2.1, 4.2]) cyl(Math.cos(a) * 1.0, 0.25, Math.sin(a) * 1.0, 0.09, 0.09, 3.2, M("#a8744a"));
      cone(0, 1.85, 0, 0.95, 1.5, M("#ffe9a8")); { const geo = new THREE.ConeGeometry(0.95, 1.5, 14); geo.rotateX(Math.PI); geo.translate(0, 1.1, 0); b.add(geo, M("#f2d492")); }
      sph(0, 0.55, 0, 0.62, M("#e8b64c"), 0.45); break;
    }
    case "palm": {
      let x = 0; for (let i = 0; i < 5; i++) { cyl(x, i * 0.9, 0, 0.22 - i * 0.02, 0.2 - i * 0.02, 0.95, M("#8a6a4a")); x += 0.18; }
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2;
        b.add(beam(V(x, 4.6, 0), V(x + Math.cos(a) * 2.0, 3.9, Math.sin(a) * 2.0), 0.16), M("#3f9e57")); }
      sph(x - 0.25, 4.35, 0.15, 0.22, M("#6b4a2a")); sph(x + 0.25, 4.3, -0.1, 0.2, M("#6b4a2a")); break;
    }
    case "camel": {
      box(-1.15, 1.15, -0.42, 1.15, 1.95, 0.42, M("#d9a45c")); sph(-0.25, 2.05, 0, 0.55, M("#d9a45c"), 0.8);
      sph(0.45, 2.0, 0, 0.48, M("#c9954f"), 0.8);
      b.add(beam(V(1.05, 1.8, 0), V(1.75, 2.75, 0), 0.34), M("#d9a45c"));
      box(1.6, 2.65, -0.2, 2.25, 3.05, 0.2, M("#e0ae68"));
      for (const [lx, lz] of [[-0.9, -0.28], [-0.9, 0.28], [0.9, -0.28], [0.9, 0.28]] as const)
        cyl(lx, 0, lz, 0.13, 0.11, 1.2, M("#c9954f"));
      box(-0.55, 2.15, -0.5, 0.35, 2.45, 0.5, M("#c94f4f")); break;
    }
    case "door": box(-0.9, 0, -0.18, 0.9, 2.6, 0.18, M("#8a6a4a")); box(-0.7, 0.15, 0.18, 0.7, 2.45, 0.3, M(C));
      sph(0.5, 1.25, 0.42, 0.09, M("#e8c45a")); break;
    case "dune": sph(0, -0.4, 0, 4.5, M("#e8c98a"), 0.32); break;
    case "umbrella": {
      cyl(0, 0, 0, 0.045, 0.045, 2.3, M("#3d414c"));
      const geo = new THREE.ConeGeometry(1.55, 0.55, 18, 1, true); geo.translate(0, 2.35, 0); b.add(geo, M(C));
      sph(0, 2.72, 0, 0.09, M("#e8c45a")); break;
    }
    case "bucket": cyl(0, 0, 0, 0.34, 0.44, 0.62, M(C)); cyl(0, 0.5, 0, 0.4, 0.4, 0.1, M("#7ddfe8")); break;
    case "clocktower": {
      box(-1.5, 0, -1.5, 1.5, 9.5, 1.5, lam("towerHD2", () => ({ map: stoneHD("towerHD2") })));
      cone(0, 9.5, 0, 2.2, 2.6, M("#3d5a80"), 4);
      cyl(0, 7.2, 1.52, 1.05, 1.05, 0.12, M("#f7f0dc")); sph(0, 7.75, 1.68, 0.12, M("#241726"));
      box(-0.06, 7.75, 1.62, 0.06, 8.55, 1.7, M("#241726")); box(-0.55, 0, 1.5, 0.55, 2.2, 1.66, M("#5a3b2a")); break;
    }
    case "bell": cone(0, 0, 0, 0.55, 0.8, M("#e8c45a")); sph(0, -0.05, 0, 0.16, M("#c9952f")); break;
    case "snowman": {
      sph(0, 0.75, 0, 0.85, M("#f4f8ff"), 0.92); sph(0, 1.85, 0, 0.6, M("#fbfdff"), 0.95); sph(0, 2.75, 0, 0.44, M("#ffffff"));
      cone(0, 2.68, 0.55, 0.09, 0.5, M("#f08a2c"), 8);
      cyl(0, 3.12, 0, 0.42, 0.42, 0.09, M("#3d414c")); cyl(0, 3.2, 0, 0.3, 0.3, 0.42, M("#3d414c"));
      b.add(beam(V(-0.5, 2.0, 0), V(-1.5, 2.6, 0), 0.09), M("#7d5234"));
      b.add(beam(V(0.5, 2.0, 0), V(1.5, 2.45, 0), 0.09), M("#7d5234"));
      box(-0.42, 2.28, -0.42, 0.42, 2.5, 0.42, M("#c94f4f")); break;
    }
    case "train": {
      box(-1.1, 0.45, -0.5, 0.7, 1.25, 0.5, M("#c94f4f")); box(-1.05, 1.25, -0.45, -0.35, 1.95, 0.45, M("#a83e3e"));
      cyl(0.55, 1.25, 0, 0.2, 0.26, 0.65, M("#3d414c"));
      box(1.0, 0.45, -0.48, 2.3, 1.15, 0.48, M("#3f9e57")); box(2.6, 0.45, -0.48, 3.9, 1.15, 0.48, M("#3b6ea5"));
      for (const wx of [-0.8, 0.3, 1.4, 2.0, 3.0, 3.6]) { const geo = new THREE.CylinderGeometry(0.32, 0.32, 0.12, 14);
        geo.rotateX(Math.PI / 2); geo.translate(wx, 0.32, 0.52); b.add(geo, M("#241726")); }
      sph(0.55, 2.25, 0, 0.3, M("#ffffff"), 0.8); sph(0.85, 2.6, 0, 0.42, M("#f4f8ff"), 0.8); break;
    }
    case "pine": cyl(0, 0, 0, 0.18, 0.14, 1.0, M("#6b4a2a"));
      cone(0, 0.8, 0, 1.25, 2.0, M(C)); cone(0, 2.1, 0, 0.95, 1.8, M(C)); cone(0, 3.3, 0, 0.62, 1.5, M(C)); break;
    case "cabin": box(-1.8, 0, -1.4, 1.8, 2.3, 1.4, M("#8a6a4a")); cone(0, 2.3, 0, 2.7, 1.5, M("#f4f8ff"), 4);
      box(-0.4, 0, 1.4, 0.4, 1.6, 1.55, M("#5a3b2a")); box(-1.4, 1.1, 1.4, -0.8, 1.7, 1.52, M("#ffe9a8"));
      box(1.0, 2.6, -0.6, 1.45, 3.6, -0.15, M("#7d8590")); break;
    case "bakery": box(-2.4, 0, -1.6, 2.4, 3.4, 1.6, M("#f2d8b8")); cone(0, 3.4, 0, 3.6, 1.7, M("#c94f4f"), 4);
      box(-2.0, 0.7, 1.6, 0.4, 2.5, 1.78, M("#bfe3f2")); box(0.9, 0, 1.6, 1.9, 2.5, 1.78, M("#7d5234"));
      box(-2.2, 2.7, 1.55, 2.2, 3.25, 1.85, M("#c94f4f")); break;
    case "mirror": box(-1.0, 0.2, -0.12, 1.0, 3.0, 0.12, M("#e8c45a")); box(-0.85, 0.35, 0.12, 0.85, 2.85, 0.2, M("#cfeaf7")); break;
    case "fountain": cyl(0, 0, 0, 1.9, 2.05, 0.65, lam("fount", () => ({ map: stoneHD("fount") })));
      cyl(0, 0.55, 0, 1.75, 1.75, 0.18, M("#7ddfe8")); cyl(0, 0.6, 0, 0.28, 0.2, 1.5, M("#cfc4ae"));
      cyl(0, 2.0, 0, 0.85, 0.95, 0.28, M("#cfc4ae")); sph(0, 2.75, 0, 0.3, M("#bfeef7"), 1.25); break;
    case "jar": cyl(0, 0, 0, 0.42, 0.48, 0.95, M("#cfeaf7")); cyl(0, 0.95, 0, 0.5, 0.5, 0.16, M("#e8c45a"));
      sph(0, 0.45, 0, 0.3, M("#ffe9a8"), 1.1); break;
    case "key": { const geo = new THREE.TorusGeometry(0.32, 0.09, 8, 18); geo.translate(0, 0.75, 0); b.add(geo, M("#e8c45a"));
      box(-0.07, -0.35, -0.07, 0.07, 0.5, 0.07, M("#e8c45a")); box(0.07, -0.35, -0.07, 0.34, -0.18, 0.07, M("#e8c45a")); break; }
    case "lamp": cyl(0, 0, 0, 0.07, 0.06, 3.0, M("#3d414c")); sph(0, 3.25, 0, 0.34, M("#ffe9a8"));
      cone(0, 3.5, 0, 0.5, 0.4, M("#3d414c")); break;
    case "tree": cyl(0, 0, 0, 0.22, 0.16, 1.6, M("#7d5234")); sph(0, 2.6, 0, 1.35, M(C), 1.05);
      sph(-0.9, 2.0, 0.2, 0.85, M(C)); sph(0.9, 2.1, -0.15, 0.9, M(C)); break;
    case "stall": box(-1.5, 0.8, -0.8, 1.5, 1.5, 0.8, M("#a8744a"));
      for (const [lx, lz] of [[-1.4, -0.7], [1.4, -0.7], [-1.4, 0.7], [1.4, 0.7]] as const) cyl(lx, 0, lz, 0.07, 0.07, 2.6, M("#7d5234"));
      box(-1.8, 2.55, -1.1, 1.8, 2.8, 1.1, M(C));
      sph(-0.8, 1.7, 0.3, 0.32, M("#f08a2c")); sph(0, 1.72, 0.2, 0.32, M("#c94f4f")); sph(0.8, 1.7, 0.3, 0.32, M("#3f9e57")); break;
    case "sign": cyl(0, 0, 0, 0.08, 0.08, 2.2, M("#7d5234")); box(-0.9, 1.7, -0.08, 0.9, 2.5, 0.08, M(C)); break;
    case "seeds": for (let i = 0; i < 7; i++) sph(-0.9 + i * 0.3, 0.12, (i % 2) * 0.35 - 0.17, 0.13, M("#8a6a3a"), 0.7);
      cone(0, 0.15, 0, 0.16, 0.55, M("#3f9e57"), 8); break;
    case "bun": sph(0, 0.22, 0, 0.42, M("#e0a458"), 0.72); break;
    default: box(-0.5, 0, -0.5, 0.5, 1, 0.5, M(C));
  }
  b.build(g);
  g.position.set(p.x, p.y ?? 0, p.z); g.scale.setScalar(s); g.rotation.y = p.yaw ?? 0;
  return g;
}

export class Diorama {
  root = new THREE.Group();
  fog: THREE.Fog;
  private cast: Cast; private propGroups: { p: PropDef; g: THREE.Group; base: V3 }[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial; private clouds: THREE.Mesh[] = [];
  private rainPts: THREE.Points | null = null; private snowPts: THREE.Points | null = null;
  constructor(private def: StoryDef) {
    const R = this.root, L = LIGHTS[def.light], K = LOOK[def.light];
    const skyCols = def.sky ?? [K.sky.c[0], K.sky.c[2], K.sky.c[4]];
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color(skyCols[0]) }, c1: { value: new THREE.Color(skyCols[1]) },
        c2: { value: new THREE.Color(skyCols[2]) } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, 0.14, el)); c = mix(c, c2, smoothstep(0.14, 0.7, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 20), this.skyMat);
    sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK); R.add(sky);
    this.fog = new THREE.Fog(def.fog ?? L.fog, L.fogNear, L.fogFar);
    this.hemi = new THREE.HemisphereLight(L.sky, L.ground, L.hemiI);
    this.sun = new THREE.DirectionalLight(L.sunCol, L.sunI);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 520 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 120 + (i % 4) * 28;
      m.position.set(Math.cos(a) * d, 105 + (i % 4) * 34, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    // ground
    const b = new Batch();
    const gMat = def.ground === "grass" ? lam("grassHD", () => ({ map: grassHD() }))
      : def.ground === "cobble" || def.ground === "plaza" ? lam("cobbleHD", () => ({ map: cobbleHD() }))
      : def.ground === "sand" ? lam("sandG", () => ({ color: "#e8c98a" }))
      : def.ground === "snow" ? lam("snowG", () => ({ color: "#eef4fc" }))
      : lam("waterG", () => ({ map: rep(waterNear(), 8, 8) }));
    b.add(quadUp(-220, 220, -220, 220, 60, 60), gMat);
    if (def.sea) b.add(quadUp(-220, 220, 14, 220, 30, 30, -0.25), lam("seaG", () => ({ map: rep(waterNear(), 10, 10) })));
    if (def.mountains) for (let i = 0; i < 7; i++) {
      const x = -90 + i * 30, h = 26 + ((i * 37) % 18);
      const geo = new THREE.ConeGeometry(24, h, 5); geo.translate(x, h / 2 - 1, -120 - (i % 2) * 25);
      b.add(geo, M(i % 2 ? "#7d8fb0" : "#8fa3c4"));
      const cap = new THREE.ConeGeometry(8, h * 0.32, 5); cap.translate(x, h - h * 0.16 - 1, -120 - (i % 2) * 25);
      b.add(cap, M("#f4f8ff"));
    }
    b.build(R);
    if (def.houses) {
      const hb = new Batch();
      for (let i = 0; i < def.houses; i++) {
        const x = -((def.houses - 1) * 7.5) / 2 + i * 7.5;
        house(hb, x, def.houseZ ?? -16, 0, 5.6, 5, [7, 8.4, 9.8][i % 3], i % 6, 0);
      }
      hb.build(R);
    }
    for (const p of def.props) {
      const g = buildProp(p); R.add(g);
      this.propGroups.push({ p, g, base: [p.x, p.y ?? 0, p.z] });
    }
    const mkPts = (n: number, color: string, size: number) => {
      const pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 36; pos[i * 3 + 1] = Math.random() * 16; pos[i * 3 + 2] = (Math.random() - 0.5) * 36; }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.75, depthWrite: false }));
      pts.layers.set(NOINK); pts.frustumCulled = false; R.add(pts); return pts;
    };
    if (def.rain) this.rainPts = mkPts(900, "#cfe6ff", 0.09);
    if (def.snow) this.snowPts = mkPts(700, "#ffffff", 0.14);
    this.cast = new Cast(R, def.actors, def.fx);
  }
  private camAt(t: number) {
    const keys = this.def.cams;
    let cur = keys[0];
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i];
      if (t < k.t) break;
      if (k.cut) { cur = k; continue; }
      const u = glide((t - k.t) / 0.9);
      cur = { t: k.t, pos: cur.pos.map((v, j) => v + (k.pos[j] - v) * u) as V3,
        look: cur.look.map((v, j) => v + (k.look[j] - v) * u) as V3,
        fov: (cur.fov ?? 40) + ((k.fov ?? 40) - (cur.fov ?? 40)) * u,
        roll: (cur.roll ?? 0) + ((k.roll ?? 0) - (cur.roll ?? 0)) * u };
    }
    // continuous push-in creep on holds (bridge camera grammar)
    const push = Math.exp(-0.06 * (t % 6));
    const pos = cur.look.map((v, j) => v + (cur.pos[j] - v) * (0.94 + 0.06 * push)) as V3;
    return { pos, look: cur.look, fov: cur.fov ?? 40, roll: cur.roll ?? 0 };
  }
  update(f: number, cam: THREE.PerspectiveCamera) {
    const t = f / 30, def = this.def, L = LIGHTS[def.light];
    const c = this.camAt(t);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1600; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    // camera-relative sun frozen-ish (bridge light rig)
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const az = (L.az * Math.PI) / 180, el = (L.el * Math.PI) / 180;
    const right = new THREE.Vector3().crossVectors(fwd, V(0, 1, 0)).normalize();
    const sunDir = fwd.clone().multiplyScalar(Math.cos(el) * Math.cos(az))
      .addScaledVector(right, Math.cos(el) * Math.sin(az)).add(V(0, Math.sin(el), 0)).normalize();
    const focus = V(...c.look);
    this.sun.position.copy(focus).addScaledVector(sunDir, 160); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera, Rr = 34;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 40; sc.far = 340; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias;
    this.fill.position.copy(focus).add(V(-40, 50, 60)); this.fill.target.position.copy(focus);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uSat.value = LOOK[def.light].sat; TONE.uBounce.value.set(...LOOK[def.light].bounce);
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    for (const cl of this.clouds) cl.quaternion.copy(cam.quaternion);
    // props animation
    for (const { p, g, base } of this.propGroups) {
      g.position.set(base[0], base[1], base[2]); g.rotation.set(0, p.yaw ?? 0, 0);
      const a = p.anim; if (!a) continue;
      const u = clamp01((t - a.t0) / Math.max(0.01, a.t1 - a.t0)), s = smooth(u);
      switch (a.mode) {
        case "rise": g.position.y += (a.dy ?? 2) * s; break;
        case "fall": g.position.y -= (a.dy ?? 2) * s * s; break;
        case "moveX": g.position.x += (a.dx ?? 4) * s; g.position.z += (a.dz ?? 0) * s; break;
        case "spin": g.rotation.y += s * Math.PI * 2; break;
        case "tip": g.rotation.z = s * 0.5; break;
        case "open": g.rotation.y += s * 1.9; break;
        case "bob": if (t >= a.t0 && t <= a.t1) g.position.y += Math.sin(t * 2.2) * 0.12; break;
        case "follow": if (t >= a.t0) { g.position.x += Math.sin(Math.min(1, u) * Math.PI * 0.5) * (a.dx ?? 6); g.position.y += Math.sin(t * 0.8) * 0.3; } break;
        case "blink": g.visible = !(t >= a.t0 && t <= a.t1 && Math.floor(t * 2) % 2 === 0); break;
        case "glow": g.scale.setScalar((p.s ?? 1) * (1 + 0.18 * Math.sin(t * 3) * s)); break;
        default: break;
      }
    }
    if (this.rainPts) {
      this.rainPts.visible = !!def.rain && t >= def.rain[0] && t <= def.rain[1];
      this.rainPts.position.set(c.look[0], -((t * 9) % 16), c.look[2]);
    }
    if (this.snowPts) {
      this.snowPts.visible = !!def.snow && t >= def.snow[0] && t <= def.snow[1];
      this.snowPts.position.set(c.look[0] + Math.sin(t * 0.5) * 1.5, -((t * 1.6) % 16), c.look[2]);
    }
    this.cast.update(t, cam);
    return focus;
  }
}
export { untone, twoTone };
