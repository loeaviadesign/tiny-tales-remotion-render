// Generic cast: same lit bean-head billboards as bridge cast.ts (Pool/Actor/Fx/person/blob),
// stripped of bridge crowd logic. Characters drawn by toon.ts bodyFront/bodySide.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxBurst, fxSplash, fxPuff, fxStars, fxContact, fxShadow, Outfit, Expr } from "./toon";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { clamp01, V3 } from "./story";

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>(); private free: Entry[] = []; private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw }; this.reqs.push(r); return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g)); e.tex.needsUpdate = true; this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blobM: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blobM = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() {
    const t = this.r?.tex; if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blobM.map = t; this.mesh.material = this.blobM; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.material = this.r!.key.includes("|soft|") ? this.soft : this.mat; this.mesh.renderOrder = 0; }
  }
}

export type ActorDef = {
  outfit: Outfit; seed?: number; scale?: number;
  /** keyframes [t, x, y, z] interpolated smooth; y = ground height */
  path: [number, number, number, number][];
  /** expression timeline [t, expr] */
  expr?: [number, Expr][];
  wave?: [number, number]; // wave window
  sit?: [number, number];
  ghost?: boolean; // reflection: translucent lavender tint via outfit colors expected
};
export type FxDef = { t: number; kind: "burst" | "splash" | "puff" | "stars"; at: V3; size?: number; dur?: number };

const q = (v: number, n = 60) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [300, 500, 0.5] : d < 6.5 ? [270, 450, 0.45] : d < 16 ? [210, 350, 0.35] : [150, 250, 0.25];
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * 30); let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s; if (k >= 0 && k < 4) return [0.5, 1, 1, 0.5][k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const atPath = (path: ActorDef["path"], t: number): V3 => {
  if (t <= path[0][0]) return [path[0][1], path[0][2], path[0][3]];
  for (let i = 1; i < path.length; i++) if (t <= path[i][0]) {
    const [t0, x0, y0, z0] = path[i - 1], [t1, x1, y1, z1] = path[i];
    const u = clamp01((t - t0) / Math.max(0.001, t1 - t0)), s = u * u * (3 - 2 * u);
    return [x0 + (x1 - x0) * s, y0 + (y1 - y0) * s, z0 + (z1 - z0) * s];
  }
  const l = path[path.length - 1]; return [l[1], l[2], l[3]];
};
const velAt = (path: ActorDef["path"], t: number): [number, number] => {
  const a = atPath(path, Math.max(0, t - 0.05)), b = atPath(path, t + 0.05);
  return [(b[0] - a[0]) / 0.1, (b[2] - a[2]) / 0.1];
};

export class Cast {
  pool = new Pool(); actors: Actor[] = []; fxs: Fx[] = [];
  constructor(private root: THREE.Object3D, private defs: ActorDef[], private fxDefs: FxDef[]) {
    for (let i = 0; i < defs.length; i++) this.actors.push(new Actor(root));
    for (let i = 0; i < defs.length + fxDefs.length + 4; i++) this.fxs.push(new Fx(root));
  }
  update(t: number, cam: THREE.PerspectiveCamera) {
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    let fxI = 0;
    const blobFx = (x: number, y: number, z: number, sc: number) => {
      const f = this.fxs[fxI++]; if (!f) return;
      f.r = this.pool.req("blob|contact", 128, 128, 1, (p) => fxContact(p, "#34365c"));
      f.mesh.visible = true; f.mesh.position.set(x, y + 0.02, z);
      f.mesh.rotation.set(-Math.PI / 2, 0, 0); f.mesh.scale.set(0.55 * sc, 0.42 * sc, 1);
    };
    this.defs.forEach((d, i) => {
      const [x, y, z] = atPath(d.path, t);
      const [vx, vz] = velAt(d.path, t), speed = Math.hypot(vx, vz);
      const walking = speed > 0.15;
      const tx = cam.position.x - x, tz = cam.position.z - z, tl = Math.hypot(tx, tz) || 1;
      const c = walking ? (tx * vx + tz * vz) / (tl * speed) : 1;
      const side = walking && c < 0.57;
      const mirror = side && (vx * right.x + vz * right.z < 0);
      let expr: Expr = "neutral";
      for (const [et, e] of d.expr ?? []) if (t >= et) expr = e;
      const sitting = d.sit && t >= d.sit[0] && t <= d.sit[1];
      const waving = d.wave && t >= d.wave[0] && t <= d.wave[1];
      const phase = (t * 1.0) % 1;
      const sc = d.scale ?? 1;
      const dist = cam.position.distanceTo(new THREE.Vector3(x, y + 1.2, z)) / sc;
      const [w, h, k] = tier(dist);
      const okey = JSON.stringify(d.outfit);
      const seed = d.seed ?? i + 1;
      const fo = { phase: q(phase, 30), expr, mode: (sitting ? "sit" : walking ? "stroll" : "stand") as never, blink: lidAt(t, i + 3), wave: waving ? q((t * 2) % 1, 20) : undefined, seed, light: -2.2 };
      const so = { phase: q(phase, 30), expr, mode: (walking ? "march" : "stand") as never, blink: lidAt(t, i + 3), seed, light: -2.2, stride: 0.55 };
      const key = side ? `S|${okey}|${JSON.stringify(so)}` : `F|${okey}|${JSON.stringify(fo)}`;
      const a = this.actors[i];
      a.r = this.pool.req(key, w, h, k, (p) => (side ? bodySide(p, d.outfit, so) : bodyFront(p, d.outfit, fo)));
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(tx, tz), 0);
      a.mesh.scale.set((mirror ? -1 : 1) * sc, sc, sc);
      if (d.ghost) { a.mat.transparent = true; a.mat.opacity = 0.82; }
      if (!sitting) blobFx(x, y, z, sc);
    });
    for (const fd of this.fxDefs) {
      const dur = fd.dur ?? 0.7, u = (t - fd.t) / dur;
      if (u < 0 || u >= 1) continue;
      const f = this.fxs[fxI++]; if (!f) break;
      const uu = q(u, 30), size = fd.size ?? 1.4;
      const draw = fd.kind === "burst" ? (p: Pen) => fxBurst(p, uu)
        : fd.kind === "splash" ? (p: Pen) => fxSplash(p, uu)
        : fd.kind === "stars" ? (p: Pen) => fxStars(p, uu)
        : (p: Pen) => fxPuff(p, uu);
      f.r = this.pool.req(`fx|${fd.kind}|${uu}`, 400, 400, 400 / 600, draw);
      f.mesh.visible = true;
      f.mesh.position.set(fd.at[0], fd.at[1] + size * 0.4, fd.at[2]);
      f.mesh.rotation.set(0, Math.atan2(cam.position.x - fd.at[0], cam.position.z - fd.at[2]), 0);
      f.mesh.scale.set(size, size, 1);
    }
    for (; fxI < this.fxs.length; fxI++) { this.fxs[fxI].mesh.visible = false; this.fxs[fxI].r = null; }
    this.pool.flush();
    for (const a of this.actors) a.bind();
    for (const f of this.fxs) if (f.mesh.visible) f.bind();
  }
}
export { fxShadow };
