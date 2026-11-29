// Renders proposal figures (HTML/SVG -> PNG @2.5x) with headless Edge.
// usage: PW_CORE=<path to playwright-core> node make_figures.mjs <raka.json>
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_CORE || "playwright-core");

const OUT = path.join(import.meta.dirname, "figures");
fs.mkdirSync(OUT, { recursive: true });
const raka = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));

// SAPA Remaja preset: lavender / periwinkle / violet / sky / midnight. Key names kept so the chart code is unchanged.
const C = { bg: "#F3F0FF", navy: "#141B35", lime: "#9C91E8", green: "#6C5FD6", mantis: "#59BBD4", blue: "#247A93",
  greenLight: "#C9C1F5", grid: "#E2DDF7", muted: "#626A86", blueBand: "#D9DFFC" };
const FONT = `'Outfit', 'Segoe UI', system-ui, sans-serif`;

const page = (w, body) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
body{margin:0;background:#fff;font-family:${FONT};color:${C.navy}}
#fig{width:${w}px;padding:44px 48px 40px;background:#fff}
h1{font-size:22px;line-height:1.25;margin:0;font-weight:800;letter-spacing:-0.01em}
p.sub{margin:8px 0 28px;color:${C.muted};font-size:13.5px;line-height:1.5}
.note{margin-top:22px;font-size:12px;line-height:1.55;color:${C.muted}}
.legend{display:flex;flex-wrap:wrap;gap:10px 24px;font-size:12.5px;margin:0 0 20px}
.legend i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:8px;vertical-align:-1px}
svg{display:block;overflow:visible}
text{font-family:${FONT}}
</style></head><body><div id="fig">${body}</div></body></html>`;

// ---------- 1. Model comparison ----------
function figModels() {
  const models = [["Logistic regression", 48.5, 44.7, false], ["MLP 64-32 (deployed)", 50.2, 45.5, true], ["Gradient boosting*", 53.0, 48.5, false]];
  const W = 820, L = 210, R = 70, top = 34, rowH = 84, barH = 22, gap = 8;
  const plotBottom = top + models.length * rowH;
  const H = plotBottom + 36;
  const x = (v) => L + (v / 60) * (W - L - R);
  let s = `<svg width="${W}" height="${H}">`;
  for (const g of [0, 10, 20, 30, 40, 50, 60]) {
    s += `<line x1="${x(g)}" x2="${x(g)}" y1="${top}" y2="${plotBottom}" stroke="${C.grid}"/>`;
    s += `<text x="${x(g)}" y="${plotBottom + 22}" font-size="12" fill="${C.muted}" text-anchor="middle">${g}%</text>`;
  }
  s += `<line x1="${x(14.3)}" x2="${x(14.3)}" y1="${top}" y2="${plotBottom}" stroke="${C.navy}" stroke-dasharray="4 4"/>`;
  s += `<text x="${x(14.3)}" y="${top - 12}" font-size="12" fill="${C.navy}" text-anchor="middle">chance 14.3%</text>`;
  models.forEach(([name, a, b, bold], i) => {
    const y = top + i * rowH + (rowH - (barH * 2 + gap)) / 2;
    s += `<text x="${L - 16}" y="${y + barH + gap / 2 + 5}" font-size="14" text-anchor="end" font-weight="${bold ? 800 : 600}">${name}</text>`;
    s += `<rect x="${L}" y="${y}" width="${x(a) - L}" height="${barH}" rx="5" fill="${C.greenLight}"/>`;
    s += `<text x="${x(a) + 8}" y="${y + 15.5}" font-size="12.5" fill="${C.navy}" stroke="#fff" stroke-width="5" paint-order="stroke">${a}%</text>`;
    s += `<rect x="${L}" y="${y + barH + gap}" width="${x(b) - L}" height="${barH}" rx="5" fill="${C.green}"/>`;
    s += `<text x="${x(b) + 8}" y="${y + barH + gap + 15.5}" font-size="12.5" font-weight="700" fill="${C.navy}" stroke="#fff" stroke-width="5" paint-order="stroke">${b}%</text>`;
  });
  s += `</svg>`;
  const legend = `<div class="legend"><span><i style="background:${C.greenLight}"></i>Internal validation (fahadullaha, 20% held out)</span><span><i style="background:${C.green}"></i>External test (tapakah68: other people &amp; cameras)</span></div>`;
  return page(W + 96, `<h1>Expression-resemblance model: accuracy</h1><p class="sub">7 posed-expression classes · features = 52 MediaPipe blendshapes</p>${legend}${s}
  <div class="note">* Gradient boosting scored highest but cannot run as simple matrix math in the browser, so the MLP is deployed on-device.<br>External-test accuracy is the number to quote.</div>`);
}

// ---------- 2. Per-class recall ----------
function figRecall() {
  const rows = [["Happy", 89], ["Neutral", 74], ["Surprise", 74], ["Disgust", 33], ["Sad", 32], ["Angry", 11], ["Fear", 5]];
  const W = 720, L = 100, R = 64, top = 8, rowH = 42, barH = 24;
  const plotBottom = top + rows.length * rowH;
  const H = plotBottom + 36;
  const x = (v) => L + (v / 100) * (W - L - R);
  let s = `<svg width="${W}" height="${H}">`;
  for (const g of [0, 25, 50, 75, 100]) {
    s += `<line x1="${x(g)}" x2="${x(g)}" y1="${top}" y2="${plotBottom}" stroke="${C.grid}"/>`;
    s += `<text x="${x(g)}" y="${plotBottom + 22}" font-size="12" fill="${C.muted}" text-anchor="middle">${g}%</text>`;
  }
  rows.forEach(([n, v], i) => {
    const y = top + i * rowH + (rowH - barH) / 2;
    s += `<text x="${L - 16}" y="${y + 17}" font-size="14" text-anchor="end" font-weight="600">${n}</text>`;
    s += `<rect x="${L}" y="${y}" width="${Math.max(3, x(v) - L)}" height="${barH}" rx="5" fill="${C.green}"/>`;
    s += `<text x="${Math.max(x(v), L + 3) + 8}" y="${y + 17}" font-size="12.5" font-weight="700" stroke="#fff" stroke-width="5" paint-order="stroke">${v}%</text>`;
  });
  s += `</svg>`;
  return page(W + 96, `<h1>Recall per expression, external test</h1><p class="sub">Deployed MLP · 132 phone photos of 19 adults never seen in training · chance level = 14.3%</p>${s}
  <div class="note">Negative expressions are the hardest to read from a face (fear is mostly mistaken for surprise).<br>That is why the app only says "your expression resembles…", shows the confidence, and asks the student to confirm or correct it.</div>`);
}

// ---------- 3. Confusion matrix ----------
function figConfusion() {
  const cls = ["Angry", "Disgust", "Fear", "Happy", "Neutral", "Sad", "Surprise"];
  const cm = [[2, 2, 1, 1, 6, 6, 1], [3, 6, 0, 1, 7, 1, 0], [1, 0, 1, 0, 0, 4, 13], [0, 0, 0, 17, 2, 0, 0], [0, 1, 2, 0, 14, 2, 0], [0, 2, 0, 1, 10, 6, 0], [0, 1, 1, 0, 0, 3, 14]];
  const cell = 70, pad = 4, L = 118, T = 70;
  const W = L + cell * 7 + 8, H = T + cell * 7 + 8;
  const lerp = (a, b, t) => Math.round(a + (b - a) * t);
  const fillFor = (share) => { const t = Math.min(1, share / 0.85); return `rgb(${lerp(246, 0, t)},${lerp(247, 128, t)},${lerp(237, 76, t)})`; };
  let s = `<svg width="${W}" height="${H}">`;
  s += `<text x="${L + (cell * 7) / 2}" y="${T - 46}" font-size="13" font-weight="700" text-anchor="middle">Predicted</text>`;
  cls.forEach((c, j) => { s += `<text x="${L + j * cell + cell / 2}" y="${T - 18}" font-size="12.5" font-weight="600" text-anchor="middle">${c}</text>`; });
  s += `<text x="14" y="${T + (cell * 7) / 2}" font-size="13" font-weight="700" text-anchor="middle" transform="rotate(-90 14 ${T + (cell * 7) / 2})">Actual</text>`;
  cm.forEach((row, i) => {
    const sum = row.reduce((a, b) => a + b, 0);
    const cy = T + i * cell + cell / 2;
    s += `<text x="${L - 16}" y="${cy + 5}" font-size="12.5" font-weight="600" text-anchor="end">${cls[i]}</text>`;
    row.forEach((v, j) => {
      const share = v / sum, dark = share > 0.45;
      const x0 = L + j * cell + pad / 2, y0 = T + i * cell + pad / 2, w = cell - pad;
      s += `<rect x="${x0}" y="${y0}" width="${w}" height="${w}" rx="8" fill="${fillFor(share)}"${i === j ? ` stroke="${C.navy}" stroke-width="2.5"` : ""}/>`;
      s += `<text x="${x0 + w / 2}" y="${y0 + w / 2 + 5.5}" font-size="15" font-weight="700" text-anchor="middle" fill="${dark ? "#fff" : C.navy}">${v}</text>`;
    });
  });
  s += `</svg>`;
  return page(W + 96, `<h1>Confusion matrix, external test</h1><p class="sub" style="margin-bottom:20px">Number of images (132 total) · rows = true posed expression · outlined cells = correct</p>${s}
  <div class="note">Colour shows the share of each row. Fear is mostly predicted as surprise, and sad and angry are often predicted as neutral.</div>`);
}

// ---------- 4. Pattern reflection example ----------
function figPattern() {
  const dims = [["sleep", "Sleep"], ["energy", "Energy"], ["mood", "Mood"]];
  const n = raka.length, recentFrom = n - 3;
  const W = 820, panelH = 132, L = 44, R = 16, top = 10, bottom = 26;
  const x = (i) => L + (i / (n - 1)) * (W - L - R);
  let body = "";
  for (const [k, label] of dims) {
    const base = raka.slice(0, recentFrom).map((r) => r[k]).filter((v) => v != null);
    const mean = base.reduce((a, b) => a + b, 0) / base.length;
    const y = (v) => top + ((5 - v) / 4) * (panelH - top - bottom);
    let s = `<svg width="${W}" height="${panelH}">`;
    s += `<rect x="${x(recentFrom) - 14}" y="${top - 6}" width="${W - R - x(recentFrom) + 22}" height="${panelH - top - bottom + 12}" rx="10" fill="${C.blueBand}"/>`;
    for (const g of [1, 3, 5]) s += `<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" stroke="${C.grid}"/><text x="${L - 12}" y="${y(g) + 4}" font-size="11" text-anchor="end" fill="${C.muted}">${g}</text>`;
    s += `<line x1="${L}" x2="${W - R}" y1="${y(mean)}" y2="${y(mean)}" stroke="${C.navy}" stroke-dasharray="5 4"/>`;
    const pts = raka.map((r, i) => (r[k] == null ? null : [x(i), y(r[k])])).filter(Boolean);
    s += `<polyline points="${pts.map((p) => p.join(",")).join(" ")}" fill="none" stroke="${C.green}" stroke-width="2.4" stroke-linejoin="round"/>`;
    for (const p of pts) s += `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="${C.green}" stroke="#fff" stroke-width="2"/>`;
    s += `<text x="${L}" y="${panelH - 4}" font-size="11" fill="${C.muted}">${raka[0].t}</text><text x="${W - R}" y="${panelH - 4}" font-size="11" fill="${C.muted}" text-anchor="end">${raka[n - 1].t}</text></svg>`;
    body += `<div style="margin-top:22px"><div style="display:flex;justify-content:space-between;align-items:baseline;font-size:14px;font-weight:700;margin-bottom:8px"><span>${label}</span><span style="font-weight:500;font-size:12.5px;color:${C.muted}">own baseline average ${mean.toFixed(1)}</span></div>${s}</div>`;
  }
  const legend = `<div class="legend" style="margin:0"><span><i style="background:${C.green}"></i>Self-reported answer (1–5)</span><span><i style="background:none;border-top:2px dashed ${C.navy};border-radius:0;height:0;width:18px;vertical-align:3px"></i>The student's own earlier average</span><span><i style="background:${C.blueBand}"></i>Last 3 check-ins</span></div>`;
  return page(W + 96, `<h1>Pattern reflection: compared only with the student's own baseline</h1><p class="sub">Synthetic example · one student · 18 check-ins over 10 weeks</p>${legend}${body}
  <div style="margin-top:28px;padding:16px 18px;border-radius:16px;background:${C.bg};font-size:13.5px;line-height:1.6"><b>Message shown to the student</b><br>"In your last 3 check-ins you rated sleep, energy and mood lower than usual, based on your own previous answers. This is not a diagnosis. Does this match how you've been feeling?"<br><span style="color:${C.muted}">Buttons: Yes, it matches · Doesn't match · Hide</span></div>
  <div class="note">The two-week gap from late October to early November is ignored: missing check-ins are never treated as a signal.</div>`);
}

// ---------- 5. Architecture ----------
function figArchitecture() {
  const box = (title, items, bg, fg = C.navy) => `<div style="flex:1;border-radius:20px;background:${bg};color:${fg};padding:22px 22px 20px">
    <div style="font-weight:800;font-size:16px">${title}</div>
    <ul style="margin:14px 0 0;padding-left:18px;font-size:13px;line-height:1.6">${items.map((i) => `<li style="margin-bottom:6px">${i}</li>`).join("")}</ul></div>`;
  const arrow = (label) => `<div style="width:96px;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px">
    <div style="font-size:11px;line-height:1.35;color:${C.muted};text-align:center">${label}</div>
    <svg width="64" height="14"><line x1="2" y1="7" x2="54" y2="7" stroke="${C.navy}" stroke-width="2"/><path d="M52 2 L62 7 L52 12 Z" fill="${C.navy}"/></svg></div>`;
  const body = `<div style="display:flex;align-items:stretch">
    ${box("Student &amp; staff device", ["Next.js PWA, mobile-first", "<b>Computer vision on-device:</b> MediaPipe Face Landmarker (478 points, 52 blendshapes)", "<b>ML on-device:</b> expression MLP (~120 KB)", "No images leave the device"], C.navy, "#fff")}
    ${arrow("HTTPS<br>session cookie")}
    ${box("FastAPI service", ["Consent &amp; age gates (PP 17/2025)", "Server-side feature flags", "Scoped access: own data / own school / own Puskesmas", "<b>Isolation Forest</b> on the student's own baseline", "Meeting requests linked to a referral", "Audit log without sensitive content"], C.lime)}
    ${arrow("SQL")}
    ${box("PostgreSQL", ["Check-ins &amp; journal (owner only)", "Referral snapshots (selected items only)", "Appointments &amp; service profiles", "Versioned consent records", "Audit events"], C.bg)}
  </div>
  <div style="display:flex;gap:16px;margin-top:24px;font-size:13px;line-height:1.55">
    <div style="flex:1;border-radius:16px;border:1.5px dashed ${C.green};padding:14px 16px"><b>Never automatic:</b> AI output cannot create a referral, alert staff or restrict access.</div>
    <div style="flex:1;border-radius:16px;border:1.5px dashed ${C.blue};padding:14px 16px"><b>Human-led:</b> staff see only what the student chose to share, and they decide the follow-up.</div>
  </div>`;
  return page(1100, `<h1>System architecture</h1><p class="sub">SAPA Remaja AI prototype</p>${body}`);
}

// ---------- 6. User journey ----------
function figJourney() {
  const steps = [["1", "Check-in", "6 questions · ~1 min · skippable · once a day"], ["2", "Private journal", "Only the student can read it"], ["3", "Pattern reflection", "ML vs the student's own baseline; the student confirms"], ["4", "Visual reflection", "Optional · 18+ · on-device · the student validates"], ["5", "Ask for support", "Chooses the recipient and exactly what to share"], ["6", "Human follow-up", "Guru BK / PKPR record status and confirm a meeting; every access is audited"]];
  const style = (i) => i === 2 ? { bg: C.navy, fg: "#fff", dotBg: C.lime, dotFg: C.navy } : i >= 4 ? { bg: C.lime, fg: C.navy, dotBg: C.navy, dotFg: "#fff" } : { bg: C.bg, fg: C.navy, dotBg: C.navy, dotFg: "#fff" };
  const cards = steps.map(([n, t, d], i) => {
    const st = style(i);
    return `<div style="flex:1;border-radius:20px;padding:20px 18px 22px;background:${st.bg};color:${st.fg}">
      <div style="width:34px;height:34px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;background:${st.dotBg};color:${st.dotFg}">${n}</div>
      <div style="font-weight:800;font-size:15.5px;margin-top:16px;line-height:1.25">${t}</div>
      <div style="font-size:12.5px;line-height:1.5;margin-top:8px;opacity:.88">${d}</div></div>`;
  }).join("");
  const body = `<div style="display:flex;gap:14px">${cards}</div>
    <div style="display:flex;gap:14px;margin-top:14px;font-size:12px;color:${C.muted}">
      <div style="flex:4;border-top:2px solid ${C.grid};padding-top:8px">Student side · private by default</div>
      <div style="flex:2;border-top:2px solid ${C.lime};padding-top:8px">Only when the student chooses</div></div>`;
  return page(1240, `<h1>Main user journey</h1><p class="sub">From self-reflection to human support, always started by the student</p>${body}`);
}

// ---------- 7. Key numbers ----------
function figNumbers() {
  const tiles = [["45.5%", "expression model accuracy on unseen people (chance 14.3%)"], ["98.6%", "faces detected across 17,633 dataset images"], ["478", "facial landmarks tracked live, on-device"], ["0", "images uploaded or stored"], ["43", "automated tests passing (32 backend + 11 frontend)"], ["1×/day", "check-in limit · no streaks, no ranking"]];
  const body = `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px">${tiles.map(([v, l], i) => `<div style="border-radius:20px;padding:22px 22px 24px;background:${i === 0 ? C.navy : C.bg};color:${i === 0 ? "#fff" : C.navy}">
    <div style="font-size:34px;line-height:1.1;font-weight:800;color:${i === 0 ? C.lime : C.green}">${v}</div>
    <div style="font-size:13px;line-height:1.5;margin-top:10px">${l}</div></div>`).join("")}</div>`;
  return page(900, `<h1>Prototype at a glance</h1><p class="sub">Measured on the current prototype (synthetic data)</p>${body}`);
}

const figs = {
  "fig1-model-accuracy": figModels(), "fig2-recall-per-expression": figRecall(), "fig3-confusion-matrix": figConfusion(),
  "fig4-pattern-reflection-example": figPattern(), "fig5-architecture": figArchitecture(), "fig6-user-journey": figJourney(), "fig7-key-numbers": figNumbers(),
};
const browser = await chromium.launch({ channel: "msedge" });
const pg = await browser.newPage({ deviceScaleFactor: 2.5, viewport: { width: 1300, height: 1000 } });
for (const [name, html] of Object.entries(figs)) {
  await pg.setContent(html, { waitUntil: "networkidle" });
  await pg.evaluate(() => document.fonts.ready);
  await (await pg.$("#fig")).screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log("wrote", name);
}
await browser.close();
