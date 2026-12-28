import React, { useLayoutEffect, useRef } from "react";
import {
  AbsoluteFill, continueRender, delayRender, interpolate,
  useCurrentFrame, useVideoConfig,
} from "remotion";
import { buildScene } from "./scene";
import { CAPS, STARTS, TOTAL } from "./captions";

export const CAT_PRINCESS_FRAMES = Math.round(TOTAL * 30);

export const CatPrincess: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<ReturnType<typeof buildScene> | null>(null);

  useLayoutEffect(() => {
    const handle = delayRender("cat-princess-frame");
    try {
      if (!sceneRef.current && canvasRef.current) {
        sceneRef.current = buildScene(canvasRef.current, width, height);
      }
      sceneRef.current?.draw(t);
    } finally {
      continueRender(handle);
    }
  });

  const cap = CAPS.find((c) => t >= c.s && t < c.e);
  const voteT = t - STARTS[11];
  const fade = interpolate(t, [0, 0.5, TOTAL - 0.7, TOTAL], [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const card = (delay: number, side: "left" | "right", num: string, lines: string[], bg: string) => {
    const k = interpolate(voteT, [delay, delay + 0.45], [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    if (k <= 0) return null;
    return (
      <div style={{
        position: "absolute", top: 300, [side]: 44, width: 300,
        transform: `scale(${0.7 + 0.3 * k})`, opacity: k,
        background: bg, border: "7px solid #fff", borderRadius: 36,
        padding: "26px 10px", textAlign: "center",
        fontFamily: "Arial Black, Arial, sans-serif", color: "#fff",
        boxShadow: "0 18px 40px rgba(0,0,0,.45)",
      }}>
        <div style={{ fontSize: 110, lineHeight: 1, color: "#ffd94d" }}>{num}</div>
        {lines.map((l) => (
          <div key={l} style={{ fontSize: 46, lineHeight: 1.15 }}>{l}</div>
        ))}
      </div>
    );
  };

  return (
    <AbsoluteFill style={{ background: "#1a1426", opacity: fade }}>
      <canvas ref={canvasRef} width={width} height={height}
        style={{ width: "100%", height: "100%" }} />
      {/* film grade: vignette */}
      <AbsoluteFill style={{
        background: "radial-gradient(ellipse at center, transparent 55%, rgba(20,10,30,.42) 100%)",
        pointerEvents: "none",
      }} />
      {cap && (
        <div style={{
          position: "absolute", left: 0, right: 0, bottom: 300, textAlign: "center",
          fontFamily: "Arial Black, Arial, sans-serif", fontWeight: 900, fontSize: 92,
          color: cap.k ? "#ffd94d" : "#ffffff",
          WebkitTextStroke: "3px rgba(30,16,40,.9)",
          textShadow: "0 6px 0 rgba(30,16,40,.85), 0 10px 28px rgba(0,0,0,.5)",
        }}>
          {cap.w}
        </div>
      )}
      {voteT > 0.2 && (
        <div style={{
          position: "absolute", top: 130, left: 0, right: 0, textAlign: "center",
          fontFamily: "Arial Black, Arial, sans-serif", fontWeight: 900, fontSize: 84,
          color: "#ffd94d", WebkitTextStroke: "3px rgba(30,16,40,.9)",
          textShadow: "0 6px 0 rgba(30,16,40,.85)",
        }}>
          COMMENT 1 OR 2
        </div>
      )}
      {card(0.8, "left", "1", ["KEEP HER", "SECRET"], "rgba(94,58,140,.92)")}
      {card(3.6, "right", "2", ["TELL THE", "WHOLE TOWN"], "rgba(180,74,106,.92)")}
    </AbsoluteFill>
  );
};
