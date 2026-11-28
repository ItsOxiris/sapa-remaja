// Extract MediaPipe Face Landmarker blendshapes (52 scores) from dataset images, in a headless Edge browser,
// using the SAME model files the app uses on-device. Output: JSONL rows {src,label,file,ok,bs:[52]}.
// usage: node extract.mjs <datasets_root> <out.jsonl> [perClassLimit]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_CORE || "playwright-core");

const [root, outFile, limitArg] = process.argv.slice(2);
const LIMIT = Number(limitArg || 1e9);
const WEB = path.resolve(import.meta.dirname, "../../web");
const MAP_TAPAKAH = { Anger: "angry", Disgust: "disgust", Fear: "fear", Happy: "happy", Neutral: "neutral", Sad: "sad", Surprised: "surprise" };

// Build the file list
const items = [];
const fahRoot = path.join(root, "fahadullaha/processed_data");
for (const label of fs.readdirSync(fahRoot)) {
  const files = fs.readdirSync(path.join(fahRoot, label)).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort();
  for (const f of files.slice(0, LIMIT)) items.push({ src: "fahadullaha", label, url: `/data/fahadullaha/processed_data/${label}/${f}`, file: f });
}
const tapRoot = path.join(root, "tapakah68/images");
for (const person of fs.readdirSync(tapRoot)) {
  for (const f of fs.readdirSync(path.join(tapRoot, person))) {
    const label = MAP_TAPAKAH[f.replace(/\.\w+$/, "")];
    if (label) items.push({ src: "tapakah68", label, url: `/data/tapakah68/images/${person}/${f}`, file: `${person}/${f}`, person });
  }
}
console.log("items:", items.length);

const TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".task": "application/octet-stream", ".html": "text/html" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  let p;
  if (u === "/") { res.writeHead(200, { "content-type": "text/html" }); return res.end("<!doctype html><title>x</title>"); }
  if (u.startsWith("/data/")) p = path.join(root, u.slice(6));
  else if (u.startsWith("/mediapipe/")) p = path.join(WEB, "public", u);
  else if (u === "/vision_bundle.mjs") p = path.join(WEB, "node_modules/@mediapipe/tasks-vision/vision_bundle.mjs");
  if (!p || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(p).toLowerCase()] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
}).listen(3199);

const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage();
await page.goto("http://localhost:3199/");
await page.evaluate(async () => {
  const v = await import("/vision_bundle.mjs");
  const fs = await v.FilesetResolver.forVisionTasks("/mediapipe/wasm");
  window.__lm = await v.FaceLandmarker.createFromOptions(fs, {
    baseOptions: { modelAssetPath: "/mediapipe/face_landmarker.task", delegate: "CPU" },
    runningMode: "IMAGE", numFaces: 1, outputFaceBlendshapes: true,
  });
  window.__cv = document.createElement("canvas");
});

const out = fs.createWriteStream(outFile);
const B = 64;
let ok = 0, done = 0;
const t0 = Date.now();
for (let i = 0; i < items.length; i += B) {
  const batch = items.slice(i, i + B);
  const res = await page.evaluate(async (batch) => {
    const out = [];
    for (const it of batch) {
      try {
        const img = await createImageBitmap(await (await fetch(it.url)).blob());
        // Small, tightly-cropped faces: scale up and add a neutral margin so the detector finds the face.
        const S = 512, scale = (S * 0.62) / Math.max(img.width, img.height);
        const c = window.__cv; c.width = S; c.height = S;
        const g = c.getContext("2d"); g.fillStyle = "#808080"; g.fillRect(0, 0, S, S);
        const w = img.width * scale, h = img.height * scale;
        g.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
        const r = window.__lm.detect(c);
        const cats = r.faceBlendshapes?.[0]?.categories;
        out.push(cats ? { ok: true, names: cats.map((x) => x.categoryName), bs: cats.map((x) => +x.score.toFixed(5)) } : { ok: false });
      } catch (e) { out.push({ ok: false, err: String(e).slice(0, 80) }); }
    }
    return out;
  }, batch);
  res.forEach((r, k) => {
    const it = batch[k];
    if (r.ok) ok++;
    out.write(JSON.stringify({ src: it.src, label: it.label, file: it.file, person: it.person ?? null, ok: r.ok, names: done === 0 && k === 0 ? r.names : undefined, bs: r.bs }) + "\n");
  });
  done += batch.length;
  if ((i / B) % 20 === 0) console.log(`${done}/${items.length} detected=${ok} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
out.end();
console.log(`DONE ${done} items, detected ${ok} (${((100 * ok) / done).toFixed(1)}%) in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
await browser.close();
server.close();
