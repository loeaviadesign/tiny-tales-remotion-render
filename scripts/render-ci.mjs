// CI chunk renderer for the cartoon-3d-short / stickman Remotion project.
// Usage: node scripts/render-ci.mjs <startFrame> <endFrameInclusive> <output.mp4> [scale] [fullLook:true|false]
// Same tools as local: Remotion renderer + @remotion/three (three.js in headless
// Chromium, SwiftShader software WebGL via gl:"swangle" — GitHub runners have no GPU).
import fs from "node:fs";
import path from "node:path";

const [start, end, output, scaleArg = "0.5", fullLookArg = "false"] =
  process.argv.slice(2);
if (start === undefined || end === undefined || !output) {
  console.error("usage: render-ci.mjs <start> <end> <output> [scale] [fullLook]");
  process.exit(2);
}
const scale = Number(scaleArg);
const fullLook = fullLookArg === "true";

import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const chromiumOptions = { gl: "swangle" };
const t0 = Date.now();
const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
});
console.log("bundled", ((Date.now() - t0) / 1000).toFixed(0) + "s");

const composition = await selectComposition({
  serveUrl,
  id: "StickmanShort",
  chromiumOptions,
  timeoutInMilliseconds: 300000,
});
console.log(
  "composition",
  composition.width,
  composition.height,
  composition.durationInFrames,
  composition.fps,
  "scale",
  scale,
  "fullLook",
  fullLook
);

fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
let last = 0;
await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  crf: 18,
  scale,
  outputLocation: output,
  frameRange: [Number(start), Number(end)],
  chromiumOptions,
  timeoutInMilliseconds: 900000,
  // One browser tab at a time: this scene is heavy (world build + post chain)
  // and parallel tabs OOM-killed local renders. Parallelism comes from the
  // GitHub Actions matrix instead (9 chunk jobs at once).
  concurrency: 1,
  inputProps: {
    post: fullLook
      ? { lens: true, bloom: true, msaa: 4, shadows: true }
      : { dpr: 0.5, lens: false, bloom: false, msaa: 0, shadows: true },
  },
  onProgress: ({ renderedFrames }) => {
    if (renderedFrames - last >= 10) {
      last = renderedFrames;
      console.log(
        "progress",
        renderedFrames,
        ((Date.now() - t0) / 1000).toFixed(0) + "s"
      );
    }
  },
});
console.log("done", output, ((Date.now() - t0) / 1000).toFixed(0) + "s");
