// Renders proposal figures (HTML/SVG -> PNG @2x) with headless Edge.
// usage: PW_CORE=<path to playwright-core> node make_figures.mjs <raka.json>
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_CORE || "playwright-core");

const OUT = path.join(import.meta.dirname, "figures");
fs.mkdirSync(OUT, { recursive: true });
const raka = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));

const C = { bg: "#F6F7ED", navy: "#001F3F", lime: "#DBE64C", green: "#00804C", mantis: "#74C365", blue: "#1E488F",
  greenLight: "#A3D3B8", grid: "#E1E4D0", muted: "#56657A", blueBand: "#E6EDF8" };
const FONT = `'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif`;
const page = (w, body) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box}body{margin:0;background:#fff;font-family:${FONT};color:${C.navy}}
#fig{width:${w}px;padding:28px 32px;background:#fff}
h1{font-size:20px;margin:0 0 4px;font-weight:800}p.sub{margin:0 0 18px;color:${C.muted};font-size:13px}
.note{margin-top:12px;font-size:11.5px;color:${C.muted}}text{font-family:${FONT}}</style></head>
<body><div id="fig">${body}</div></body></html>`;

// ---------- 1. Model comparison (internal vs external) ----------
function figModels() {
  const models = [["Logistic regression", 48.5, 44.7], ["MLP 64-32 (deployed)", 50.2, 45.5], ["Gradient boosting*", 53.0, 48.5]];
  const W = 760, L = 190, R = 60, rowH = 64, top = 30, H = top + models.length * rowH + 40;
  const x = (v) => L + (v / 60) * (W - L - R);
  let s = `<svg width="${W}" height="${H}">`;
  for (const g of [0, 10, 20, 30, 40, 50, 60]) s += `<line x1="${x(g)}" x2="${x(g)}" y1="${top}" y2="${H - 30}" stroke="${C.grid}"/><text x="${x(g)}" y="${H - 12}" font-size="11" fill="${C.muted}" text-anchor="middle">${g}%</text>`;
  s += `<line x1="${x(14.3)}" x2="${x(14.3)}" y1="${top}" y2="${H - 30}" stroke="${C.navy}" stroke-dasharray="4 4"/><text x="${x(14.3)}" y="${top - 10}" font-size="11" fill="${C.navy}" text-anchor="middle">chance 14.3%</text>`;
  models.forEach(([name, a, b], i) => {
    const y = top + i * rowH + 8;
    const bold = name.includes("deployed");
    s += `<text x="${L - 12}" y="${y + 24}" font-size="13" text-anchor="end" font-weight="${bold ? 800 : 600}">${name}</text>`;
    s += `<rect x="${L}" y="${y}" width="${x(a) - L}" height="18" rx="4" fill="${C.greenLight}"/><text x="${x(a) + 6}" y="${y + 13}" font-size="12" fill="${C.navy}">${a}%</text>`;
    s += `<rect x="${L}" y="${y + 22}" width="${x(b) - L}" height="18" rx="4" fill="${C.green}"/><text x="${x(b) + 6}" y="${y + 35}" font-size="12" font-weight="700" fill="${C.navy}">${b}%</text>`;
  });
  s += `</svg>`;
  const legend = `<div style="display:flex;gap:18px;font-size:12px;margin-bottom:8px"><span><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${C.greenLight};vertical-align:-1px"></i> Internal validation (fahadullaha, 20% held out)</span><span><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${C.green};vertical-align:-1px"></i> External test (tapakah68, other people &amp; cameras)</span></div>`;
  return page(W + 64, `<h1>Expression-resemblance model: accuracy</h1><p class="sub">7 posed-expression classes · features = 52 MediaPipe blendshapes</p>${legend}${s}<div class="note">* Gradient boosting scored highest but cannot run as simple matrix math in the browser; the MLP is deployed on-device. External accuracy is the number to quote.</div>`);
}

// ---------- 2. Per-class recall (external, MLP) ----------
function figRecall() {
  const rows = [["Happy", 89], ["Neutral", 74], ["Surprise", 74], ["Disgust", 33], ["Sad", 32], ["Angry", 11], ["Fear", 5]];
  const W = 640, L = 90, R = 50, rowH = 34, H = rows.length * rowH + 40;
  const x = (v) => L + (v / 100) * (W - L - R);
  let s = `<svg width="${W}" height="${H}">`;
  for (const g of [0, 25, 50, 75, 100]) s += `<line x1="${x(g)}" x2="${x(g)}" y1="0" y2="${H - 30}" stroke="${C.grid}"/><text x="${x(g)}" y="${H - 12}" font-size="11" fill="${C.muted}" text-anchor="middle">${g}%</text>`;
  rows.forEach(([n, v], i) => {
    const y = i * rowH + 6;
    s += `<text x="${L - 10}" y="${y + 15}" font-size="13" text-anchor="end" font-weight="600">${n}</text>`;
    s += `<rect x="${L}" y="${y}" width="${Math.max(2, x(v) - L)}" height="20" rx="4" fill="${C.green}"/><text x="${x(v) + 6}" y="${y + 15}" font-size="12" font-weight="700">${v}%</text>`;
  });
  s += `<line x1="${x(14.3)}" x2="${x(14.3)}" y1="0" y2="${H - 30}" stroke="${C.navy}" stroke-dasharray="4 4"/></svg>`;
  return page(W + 64, `<h1>Recall per expression, external test</h1><p class="sub">Deployed MLP · 132 phone photos of 19 adults never seen in training · dashed line = chance</p>${s}<div class="note">Negative expressions are hardest to read from a face (fear is mostly mistaken for surprise). This is why the app shows a "resembles…" estimate only with confidence, and the student must confirm or correct it.</div>`);
}

// ---------- 3. Confusion matrix ----------
function figConfusion() {
  const cls = ["angry", "disgust", "fear", "happy", "neutral", "sad", "surprise"];
  const cm = [[2, 2, 1, 1, 6, 6, 1], [3, 6, 0, 1, 7, 1, 0], [1, 0, 1, 0, 0, 4, 13], [0, 0, 0, 17, 2, 0, 0], [0, 1, 2, 0, 14, 2, 0], [0, 2, 0, 1, 10, 6, 0], [0, 1, 1, 0, 0, 3, 14]];
  const cell = 58, L = 90, T = 70;
  const W = L + cell * 7 + 20, H = T + cell * 7 + 20;
  const lerp = (a, b, t) => Math.round(a + (b - a) * t);
  const color = (v, rowSum) => { const t = Math.min(1, v / rowSum / 0.9); return `rgb(${lerp(246, 0, t)},${lerp(247, 128, t)},${lerp(237, 76, t)})`; };
  let s = `<svg width="${W}" height="${H}">`;
  cls.forEach((c, j) => { s += `<text x="${L + j * cell + cell / 2}" y="${T - 10}" font-size="12" text-anchor="middle" font-weight="600" transform="rotate(-30 ${L + j * cell + cell / 2} ${T - 10})">${c}</text>`; });
  s += `<text x="${L + cell * 3.5}" y="16" font-size="12" text-anchor="middle" fill="${C.muted}">predicted →</text>`;
  cm.forEach((row, i) => {
    const sum = row.reduce((a, b) => a + b, 0);
    s += `<text x="${L - 10}" y="${T + i * cell + cell / 2 + 4}" font-size="12" text-anchor="end" font-weight="600">${cls[i]}</text>`;
    row.forEach((v, j) => {
      const fill = color(v, sum), dark = v / sum > 0.45;
      s += `<rect x="${L + j * cell + 1}" y="${T + i * cell + 1}" width="${cell - 2}" height="${cell - 2}" rx="6" fill="${fill}" ${i === j ? `stroke="${C.navy}" stroke-width="2"` : ""}/>`;
      s += `<text x="${L + j * cell + cell / 2}" y="${T + i * cell + cell / 2 + 5}" font-size="14" text-anchor="middle" font-weight="700" fill="${dark ? "#fff" : C.navy}">${v}</text>`;
    });
  });
  s += `<text x="14" y="${T + cell * 3.5}" font-size="12" fill="${C.muted}" transform="rotate(-90 14 ${T + cell * 3.5})" text-anchor="middle">actual</text></svg>`;
  return page(W + 64, `<h1>Confusion matrix, external test</h1><p class="sub">Counts of images · rows = true posed expression · outlined = correct</p>${s}`);
}

// ---------- 4. Pattern reflection example (synthetic) ----------
function figPattern() {
  const dims = [["sleep", "Sleep"], ["energy", "Energy"], ["mood", "Mood"]];
  const n = raka.length, recentFrom = n - 3;
  const W = 760, panelH = 120, L = 40, R = 20;
  const x = (i) => L + (i / (n - 1)) * (W - L - R);
  let body = "";
  for (const [k, label] of dims) {
    const base = raka.slice(0, recentFrom).map((r) => r[k]).filter((v) => v != null);
    const mean = base.reduce((a, b) => a + b, 0) / base.length;
    const y = (v) => 14 + ((5 - v) / 4) * (panelH - 34);
    let s = `<svg width="${W}" height="${panelH}">`;
    s += `<rect x="${x(recentFrom) - 10}" y="6" width="${W - R - x(recentFrom) + 10}" height="${panelH - 22}" rx="8" fill="${C.blueBand}"/>`;
    for (const g of [1, 3, 5]) s += `<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" stroke="${C.grid}"/><text x="${L - 8}" y="${y(g) + 4}" font-size="10" text-anchor="end" fill="${C.muted}">${g}</text>`;
    s += `<line x1="${L}" x2="${W - R}" y1="${y(mean)}" y2="${y(mean)}" stroke="${C.navy}" stroke-dasharray="5 4"/>`;
    const pts = raka.map((r, i) => (r[k] == null ? null : [x(i), y(r[k])])).filter(Boolean);
    s += `<polyline points="${pts.map((p) => p.join(",")).join(" ")}" fill="none" stroke="${C.green}" stroke-width="2.2"/>`;
    for (const p of pts) s += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${C.green}" stroke="#fff" stroke-width="2"/>`;
    s += `<text x="${L}" y="${panelH - 4}" font-size="10" fill="${C.muted}">${raka[0].t}</text><text x="${W - R}" y="${panelH - 4}" font-size="10" fill="${C.muted}" text-anchor="end">${raka[n - 1].t}</text></svg>`;
    body += `<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-top:8px"><span>${label}</span><span style="font-weight:500;color:${C.muted}">own baseline average ${mean.toFixed(1)}</span></div>${s}`;
  }
  return page(W + 64, `<h1>Pattern reflection: one student's own baseline</h1><p class="sub">Synthetic example · 1–5 self-reported scale · dashed = the student's own earlier average · blue band = last 3 check-ins</p>${body}
  <div style="margin-top:14px;padding:12px 14px;border-radius:14px;background:${C.bg};font-size:13px;line-height:1.5"><b>Message shown to the student:</b> "In your last 3 check-ins you rated sleep, energy and mood lower than usual, based on your own previous answers. This is not a diagnosis. Does this match how you've been feeling?" <span style="color:${C.muted}">· Confirm / Doesn't match / Hide</span></div>
  <div class="note">Note the two-week gap from late October to early November: missing check-ins are never treated as a signal.</div>`);
}

// ---------- 5. Architecture ----------
function figArchitecture() {
  const box = (title, items, bg, fg = C.navy, w = 230) => `<div style="width:${w}px;border-radius:18px;background:${bg};color:${fg};padding:14px 16px"><div style="font-weight:800;font-size:14px">${title}</div><ul style="margin:8px 0 0;padding-left:16px;font-size:12px;line-height:1.55">${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`;
  const arrow = (label) => `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;width:70px;font-size:10px;color:${C.muted};text-align:center">${label}<div style="font-size:22px;color:${C.navy}">→</div></div>`;
  const body = `<div style="display:flex;align-items:stretch">
    ${box("Student & staff device", ["Next.js PWA (mobile-first)", "<b>On-device CV:</b> MediaPipe Face Landmarker (478 pts + 52 blendshapes)", "<b>On-device ML:</b> expression MLP (~120 KB)", "No images leave the device"], C.navy, "#fff")}
    ${arrow("HTTPS<br>session cookie")}
    ${box("FastAPI service", ["Consent &amp; age gates (PP 17/2025)", "Server-side feature flags", "Scoped access: own data / own school / own Puskesmas", "<b>Isolation Forest</b> on the student's own baseline", "Audit log (no sensitive content)"], C.lime)}
    ${arrow("SQL")}
    ${box("PostgreSQL", ["Check-ins &amp; journal (owner only)", "Referral snapshots (only selected items)", "Consent records (versioned)", "Audit events"], C.bg, C.navy, 200)}
  </div>
  <div style="display:flex;gap:10px;margin-top:16px;font-size:12px">
    <div style="flex:1;border-radius:14px;border:1.5px dashed ${C.green};padding:10px 12px"><b>Never automatic:</b> AI output cannot create a referral, alert staff or restrict access.</div>
    <div style="flex:1;border-radius:14px;border:1.5px dashed ${C.blue};padding:10px 12px"><b>Human-led:</b> staff see only what the student chose to share and decide the follow-up.</div>
  </div>`;
  return page(900, `<h1>System architecture</h1><p class="sub">SAPA Remaja AI prototype</p>${body}`);
}

// ---------- 6. User journey ----------
function figJourney() {
  const steps = [["1", "Check-in", "6 questions · ~1 min · skippable · once a day"], ["2", "Private journal", "Only the student can read it"], ["3", "Pattern reflection", "ML vs the student's own baseline; student confirms"], ["4", "Visual reflection", "Optional · 18+ · on-device · student validates"], ["5", "Ask for support", "Chooses recipient & exactly what to share"], ["6", "Human follow-up", "Guru BK / PKPR record status; every access audited"]];
  const body = `<div style="display:flex;gap:8px">${steps.map(([n, t, d], i) => `<div style="flex:1;border-radius:18px;padding:14px 12px;background:${i === 2 ? C.navy : i === 4 || i === 5 ? C.lime : C.bg};color:${i === 2 ? "#fff" : C.navy}">
    <div style="width:30px;height:30px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;background:${i === 2 ? C.lime : C.navy};color:${i === 2 ? C.navy : "#fff"}">${n}</div>
    <div style="font-weight:800;font-size:14px;margin-top:10px">${t}</div><div style="font-size:11.5px;line-height:1.45;margin-top:4px;opacity:.85">${d}</div></div>`).join("")}</div>
    <div style="display:flex;justify-content:space-between;font-size:11px;color:${C.muted};margin-top:8px"><span>Student-side · private by default</span><span>Only when the student chooses →</span></div>`;
  return page(1000, `<h1>Main user journey</h1><p class="sub">From self-reflection to human support, always started by the student</p>${body}`);
}

// ---------- 7. Key numbers ----------
function figNumbers() {
  const tiles = [["45.5%", "expression model accuracy on unseen people (chance 14.3%)"], ["98.6%", "faces detected across 17,633 dataset images"], ["478", "facial landmarks tracked live, on-device"], ["0", "images uploaded or stored"], ["38", "automated tests passing (consent, access, privacy)"], ["1×/day", "check-in limit · no streaks, no ranking"]];
  const body = `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">${tiles.map(([v, l], i) => `<div style="border-radius:18px;padding:16px;background:${i === 0 ? C.navy : C.bg};color:${i === 0 ? "#fff" : C.navy}"><div style="font-size:30px;font-weight:800;color:${i === 0 ? C.lime : C.green}">${v}</div><div style="font-size:12px;line-height:1.4;margin-top:4px">${l}</div></div>`).join("")}</div>`;
  return page(760, `<h1>Prototype at a glance</h1><p class="sub">Measured on the current prototype (synthetic data)</p>${body}`);
}

const figs = { "fig1-model-accuracy": figModels(), "fig2-recall-per-expression": figRecall(), "fig3-confusion-matrix": figConfusion(), "fig4-pattern-reflection-example": figPattern(), "fig5-architecture": figArchitecture(), "fig6-user-journey": figJourney(), "fig7-key-numbers": figNumbers() };
const browser = await chromium.launch({ channel: "msedge" });
const pg = await browser.newPage({ deviceScaleFactor: 2.5, viewport: { width: 1100, height: 900 } });
for (const [name, html] of Object.entries(figs)) {
  await pg.setContent(html, { waitUntil: "networkidle" });
  await pg.evaluate(() => document.fonts.ready);
  await (await pg.$("#fig")).screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log("wrote", name);
}
await browser.close();
