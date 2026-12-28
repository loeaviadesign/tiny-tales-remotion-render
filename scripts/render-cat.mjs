// CI chunk renderer for CatPrincessTown.
// Usage: node scripts/render-cat.mjs <startFrame> <endFrameInclusive> <output.mp4> [scale]
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const [start, end, output, scaleArg = "0.5"] = process.argv.slice(2);
if (start === undefined || end === undefined || !output) {
  console.error("usage: render-cat.mjs <start> <end> <output> [scale]");
  process.exit(2);
}
const scale = Number(scaleArg);
const chromiumOptions = { gl: "swangle" }; // GitHub runners have no GPU
const t0 = Date.now();
const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
});
console.log("bundled", ((Date.now() - t0) / 1000).toFixed(0) + "s");
const composition = await selectComposition({
  serveUrl, id: "CatPrincessTown", chromiumOptions, timeoutInMilliseconds: 300000,
});
console.log("composition", composition.width, composition.height,
  composition.durationInFrames, composition.fps, "scale", scale);
fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
let last = 0;
await renderMedia({
  composition, serveUrl, codec: "h264", crf: 18, scale,
  outputLocation: output,
  frameRange: [Number(start), Number(end)],
  chromiumOptions, timeoutInMilliseconds: 900000, concurrency: 1,
  onProgress: ({ renderedFrames }) => {
    if (renderedFrames - last >= 25) {
      last = renderedFrames;
      console.log("progress", renderedFrames, ((Date.now() - t0) / 1000).toFixed(0) + "s");
    }
  },
});
console.log("done", output, ((Date.now() - t0) / 1000).toFixed(0) + "s");
