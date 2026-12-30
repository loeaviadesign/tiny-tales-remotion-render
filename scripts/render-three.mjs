// Usage: node scripts/render-three.mjs <compId> <start> <endInclusive> <output.mp4>
// Compositions are native 1080x1920 @ 30fps, so render scale is fixed at 1.
// No props are passed (simpler than render-five.mjs).
import fs from "node:fs";
import path from "node:path";
const [id, start, end, output] = process.argv.slice(2);
if (!id || start === undefined || end === undefined || !output) {
  console.error("usage: render-three.mjs <compId> <start> <end> <output>");
  process.exit(2);
}
const startFrame = Number(start), endFrame = Number(end);
if (!Number.isInteger(startFrame) || !Number.isInteger(endFrame) || startFrame < 0 || endFrame < startFrame) {
  console.error(`invalid frame range: ${start}-${end}`);
  process.exit(2);
}
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
const chromiumOptions = { gl: "swangle" };
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
console.log("bundled", ((Date.now() - t0) / 1000).toFixed(0) + "s");
const composition = await selectComposition({ serveUrl, id, chromiumOptions, timeoutInMilliseconds: 300000 });
console.log("composition", id, composition.width, composition.height, composition.fps + "fps", composition.durationInFrames, "frames", startFrame + "-" + endFrame);
if (composition.width !== 1080 || composition.height !== 1920 || composition.fps !== 30) {
  console.error(`expected 1080x1920 @ 30fps, got ${composition.width}x${composition.height} @ ${composition.fps}fps`);
  process.exit(1);
}
if (endFrame >= composition.durationInFrames) {
  console.error(`end frame ${endFrame} out of range for ${composition.durationInFrames}-frame composition`);
  process.exit(1);
}
fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
let last = 0;
await renderMedia({
  composition, serveUrl, codec: "h264", crf: 16, scale: Number(process.env.SCALE || 1), outputLocation: output,
  frameRange: [startFrame, endFrame], chromiumOptions, timeoutInMilliseconds: 900000, concurrency: 1,
  onProgress: ({ renderedFrames }) => {
    if (renderedFrames - last >= 10) { last = renderedFrames;
      console.log("progress", renderedFrames, ((Date.now() - t0) / 1000).toFixed(0) + "s"); }
  },
});
console.log("done", output, ((Date.now() - t0) / 1000).toFixed(0) + "s");
