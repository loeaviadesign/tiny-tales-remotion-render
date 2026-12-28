// Usage: node scripts/render-five.mjs <compId> <start> <endInclusive> <output.mp4> [scale] [fullLook]
// scale 2 = native 2160x3840 (4K vertical), scale 1 = 1080x1920.
import fs from "node:fs";
import path from "node:path";
const [id, start, end, output, scaleArg = "2", fullLookArg = "true"] = process.argv.slice(2);
if (!id || start === undefined || end === undefined || !output) {
  console.error("usage: render-five.mjs <compId> <start> <end> <output> [scale] [fullLook]");
  process.exit(2);
}
const scale = Number(scaleArg), fullLook = fullLookArg === "true";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
const chromiumOptions = { gl: "swangle" };
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
console.log("bundled", ((Date.now() - t0) / 1000).toFixed(0) + "s");
const composition = await selectComposition({ serveUrl, id, chromiumOptions, timeoutInMilliseconds: 300000 });
console.log("composition", id, composition.width, composition.height, composition.durationInFrames, "scale", scale, "=>", composition.width * scale, "x", composition.height * scale);
fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
let last = 0;
await renderMedia({
  composition, serveUrl, codec: "h264", crf: 16, scale, outputLocation: output,
  frameRange: [Number(start), Number(end)], chromiumOptions, timeoutInMilliseconds: 900000, concurrency: 1,
  inputProps: { post: fullLook ? { lens: true, bloom: true, msaa: 4, shadows: true }
    : { dpr: 0.5, lens: false, bloom: false, msaa: 0, shadows: true } },
  onProgress: ({ renderedFrames }) => {
    if (renderedFrames - last >= 10) { last = renderedFrames;
      console.log("progress", renderedFrames, ((Date.now() - t0) / 1000).toFixed(0) + "s"); }
  },
});
console.log("done", output, ((Date.now() - t0) / 1000).toFixed(0) + "s");
