import React from "react";
import {
  AbsoluteFill, Composition, interpolate, spring,
  useCurrentFrame, useVideoConfig,
} from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/stickman/Bridge";
import { CatPrincess, CAT_PRINCESS_FRAMES } from "./videos/catprincess/CatPrincess";

// Stickman hero CTA overlay (kept from the existing composition).
export const CTA_START = 900; // 30.0s
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < CTA_START || f > CTA_START + 105) return null;
  const t = f - CTA_START;
  const pop = (delay: number) =>
    spring({ frame: t - delay, fps, config: { damping: 9, stiffness: 220, mass: 0.6 } });
  const out = interpolate(t, [90, 105], [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const item = (delay: number, x: number, label: string, icon: string, bg: string) => {
    const s = pop(delay);
    return (
      <div style={{
        position: "absolute", left: x, top: 1220,
        transform: `translate(-50%,0) scale(${s})`, opacity: out, textAlign: "center",
      }}>
        <div style={{
          width: 230, height: 230, borderRadius: 115, background: bg,
          border: "8px solid #241726", display: "flex", alignItems: "center",
          justifyContent: "center", fontSize: 120,
          boxShadow: "0 14px 0 rgba(36,23,38,.35)",
        }}>{icon}</div>
        <div style={{
          marginTop: 14, fontFamily: "Arial Black, Arial, sans-serif", fontWeight: 900,
          fontSize: 80, color: "#fff", WebkitTextStroke: "3px #241726",
          textShadow: "0 5px 0 #241726",
        }}>{label}</div>
      </div>
    );
  };
  return (
    <AbsoluteFill>
      {item(2, 300, "like", "❤️", "#ff4757")}
      {item(28, 780, "subscribe", "🔔", "#ffb020")}
    </AbsoluteFill>
  );
};

const StickmanShort: React.FC = () => (
  <AbsoluteFill>
    <BridgeShort />
    <Cta />
  </AbsoluteFill>
);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="StickmanShort" component={StickmanShort}
      durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CatPrincessTown" component={CatPrincess}
      durationInFrames={CAT_PRINCESS_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
