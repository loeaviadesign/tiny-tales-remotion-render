// Same post chain as Bridge.tsx: InkPass -> lens DOF -> bloom + NEUTRAL tonemap + grade, MSAA4.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame, useVideoConfig, spring, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { Diorama, StoryDef } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; msaa?: number; shadows?: boolean; dpr?: number };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true,
  ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass; const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const Inner: React.FC<{ def: StoryDef }> = ({ def }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new Diorama(def), [def]);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES[def.light], GRADE_STRENGTH[def.light]),
  }), [camera, scene, def]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={on.msaa ?? 4}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  scene.fog = world.fog;
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(f, cam);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd); fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = 11;
  gradeFor(fx.grade, def.light);
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};

const CtaVote: React.FC<{ def: StoryDef }> = ({ def }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const out: React.ReactNode[] = [];
  if (f >= def.cta && f <= def.cta + 105) {
    const t = f - def.cta;
    const pop = (d: number) => spring({ frame: t - d, fps, config: { damping: 9, stiffness: 220, mass: 0.6 } });
    const op = interpolate(t, [90, 105], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const item = (d: number, x: number, label: string, icon: string, bg: string) => (
      <div key={label} style={{ position: "absolute", left: x, top: 1220, transform: `translate(-50%,0) scale(${pop(d)})`, opacity: op, textAlign: "center" }}>
        <div style={{ width: 230, height: 230, borderRadius: 115, background: bg, border: "8px solid #241726",
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 120, boxShadow: "0 14px 0 rgba(36,23,38,.35)" }}>{icon}</div>
        <div style={{ marginTop: 14, fontFamily: "Arial Black, Arial, sans-serif", fontWeight: 900, fontSize: 80,
          color: "#fff", WebkitTextStroke: "3px #241726", textShadow: "0 5px 0 #241726" }}>{label}</div>
      </div>);
    out.push(item(2, 300, "like", "❤️", "#ff4757"), item(28, 780, "subscribe", "🔔", "#ffb020"));
  }
  if (f >= def.voteAt) {
    const t = f - def.voteAt;
    const pop = (d: number) => spring({ frame: t - d, fps, config: { damping: 10, stiffness: 200, mass: 0.7 } });
    const card = (d: number, x: number, n: string, label: string, bg: string) => (
      <div key={n} style={{ position: "absolute", left: x, top: 1380, width: 430, transform: `translate(-50%,0) scale(${pop(d)})`,
        background: bg, border: "8px solid #241726", borderRadius: 36, padding: "26px 20px", textAlign: "center",
        boxShadow: "0 14px 0 rgba(36,23,38,.35)" }}>
        <div style={{ fontFamily: "Arial Black, Arial, sans-serif", fontWeight: 900, fontSize: 110, color: "#fff",
          WebkitTextStroke: "4px #241726", textShadow: "0 6px 0 #241726", lineHeight: 1 }}>{n}</div>
        <div style={{ marginTop: 10, fontFamily: "Arial Black, Arial, sans-serif", fontWeight: 900, fontSize: 44,
          color: "#241726", lineHeight: 1.15 }}>{label}</div>
      </div>);
    out.push(card(2, 285, "1", def.vote[0], "#ffd23f"), card(20, 795, "2", def.vote[1], "#7ddfe8"));
  }
  return <AbsoluteFill>{out}</AbsoluteFill>;
};

export const FiveShort: React.FC<{ def: StoryDef }> = ({ def }) => {
  const on = toggles();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={1080} height={1920} {...(on.dpr ? { dpr: on.dpr } : {})} shadows={on.shadows ?? true}
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 1600 }}>
        <Inner def={def} />
      </ThreeCanvas>
      <CtaVote def={def} />
    </AbsoluteFill>
  );
};
