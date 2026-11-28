"use client";
/**
 * Visual reflection — MediaPipe Face Landmarker, ON-DEVICE ONLY.
 * 1) live 478-point mesh + framing checks
 * 2) 2 s relaxed face = the user's OWN baseline, then 3 s expression
 * 3) per-frame expression-resemblance estimate on (live − own relaxed face + training neutral), averaged
 * 4) observed facial movements as the "why", confidence, measured accuracy
 * 5) the user confirms or names their own feeling → gentle next steps → optional journal entry (text only)
 * Frames, landmarks and blendshapes stay in memory and are discarded; nothing is uploaded or stored.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Radar } from "@/components/radar";
import { Button, Card, ErrorBox, Notice, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { BLOCK_REASON } from "@/lib/copy";
import {
  EXPRESSION_TO_FEELING,
  MIN_CONFIDENCE,
  adjustToBaseline,
  loadExpressionModel,
  predictFrames,
  type ExpressionModel,
  type Prediction,
} from "@/lib/expression-model";
import { FEELINGS, nextSteps, observe, type Blendshapes, type Observation } from "@/lib/face-patterns";
import { useSession } from "@/lib/session";

type Landmark = { x: number; y: number; z: number };
type Checks = { face: boolean; centered: boolean; distance: "ok" | "far" | "near" | null; light: "ok" | "dark" | "bright" | null };
type Phase = "intro" | "loading" | "live" | "relax" | "express" | "analyzing" | "result" | "saved";
const RELAX_MS = 2000;
const EXPRESS_MS = 3000;
const RELAX_SETTLE_MS = 400;
// Radar axis order: positive/neutral at the top, then around the circle.
const RADAR_ORDER = ["happy", "surprise", "fear", "sad", "disgust", "angry", "neutral"];
const ANALYZE_MS = 2200;

/** Per-feature median: one blink or twitch in the relaxed window does not shift the baseline. */
function median(frames: Blendshapes[]): Blendshapes {
  const out: Blendshapes = {};
  for (const k of Object.keys(frames[0] ?? {})) {
    const v = frames.map((f) => f[k] ?? 0).sort((a, b) => a - b);
    out[k] = v[Math.floor(v.length / 2)];
  }
  return out;
}

interface Session {
  stage: "relax" | "express";
  stageStart: number;
  relax: Blendshapes[];
  frames: Blendshapes[];
}

export default function RefleksiVisual() {
  const { me, refresh } = useSession();
  const state = me.capabilities?.visual_reflection ?? "feature_disabled";
  const [phase, setPhase] = useState<Phase>("intro");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState<Checks>({ face: false, centered: false, distance: null, light: null });
  const [stats, setStats] = useState({ points: 0, fps: 0 });
  const [progress, setProgress] = useState(0);
  const [obs, setObs] = useState<Observation[]>([]);
  const [pred, setPred] = useState<Prediction[] | null>(null);
  const [baselineWarn, setBaselineWarn] = useState(false);
  const [meshSnap, setMeshSnap] = useState<string | null>(null);
  const [acc, setAcc] = useState<{ all: number; base?: number } | null>(null);
  const [verdict, setVerdict] = useState<"fits" | "not" | null>(null);
  const [feeling, setFeeling] = useState<string | null>(null);
  const [own, setOwn] = useState("");
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const modelRef = useRef<ExpressionModel | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- MediaPipe types are loaded dynamically
  const landmarkerRef = useRef<any>(null);
  const sessRef = useRef<Session | null>(null);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    landmarkerRef.current?.close?.();
    landmarkerRef.current = null;
    sessRef.current = null;
    const c = canvasRef.current;
    c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
  }, []);
  useEffect(() => stop, [stop]);

  async function grant() {
    setError(null);
    try {
      await api.grantConsent("visual_processing");
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal.");
    }
  }

  async function start() {
    setError(null);
    setPhase("loading");
    try {
      modelRef.current = await loadExpressionModel();
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks("/mediapipe/wasm");
      landmarkerRef.current = await vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: "/mediapipe/face_landmarker.task", delegate: "GPU" },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: false,
      });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640, height: 480 }, audio: false });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      setPhase("live");
      loop(vision);
    } catch (e) {
      stop();
      setPhase("intro");
      const name = e instanceof Error ? e.name : "";
      setError(
        name === "NotAllowedError"
          ? "Akses kamera ditolak. Kamu bisa mengizinkannya di pengaturan browser, atau lewati fitur ini."
          : name === "NotFoundError"
            ? "Kamera tidak ditemukan di perangkat ini."
            : "Refleksi visual tidak bisa dimulai di perangkat ini. Fitur lain SAPA tetap bisa dipakai.",
      );
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function loop(vision: any) {
    const video = videoRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const probe = document.createElement("canvas");
    probe.width = 32;
    probe.height = 24;
    const pctx = probe.getContext("2d", { willReadFrequently: true })!;
    const draw = new vision.DrawingUtils(ctx);
    let frames = 0;
    let lastStat = 0;
    let lastVideoTime = -1;

    const tick = () => {
      if (!landmarkerRef.current || !streamRef.current) return;
      if (video.currentTime !== lastVideoTime && video.videoWidth) {
        lastVideoTime = video.currentTime;
        if (canvas.width !== video.videoWidth) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        const now = performance.now();
        if (!lastStat) lastStat = now;
        const res = landmarkerRef.current.detectForVideo(video, now);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const lm: Landmark[] | undefined = res.faceLandmarks?.[0];
        const sess = sessRef.current;
        if (lm) {
          const FL = vision.FaceLandmarker;
          const mesh = sess?.stage === "express" ? "rgba(116,195,101,0.6)" : "rgba(158,221,184,0.45)";
          draw.drawConnectors(lm, FL.FACE_LANDMARKS_TESSELATION, { color: mesh, lineWidth: 0.7 });
          draw.drawConnectors(lm, FL.FACE_LANDMARKS_FACE_OVAL, { color: "#9EDDB8", lineWidth: 2.5 });
          for (const part of [FL.FACE_LANDMARKS_LEFT_EYE, FL.FACE_LANDMARKS_RIGHT_EYE, FL.FACE_LANDMARKS_LEFT_EYEBROW, FL.FACE_LANDMARKS_RIGHT_EYEBROW, FL.FACE_LANDMARKS_LIPS])
            draw.drawConnectors(lm, part, { color: "#74C365", lineWidth: 2.2 });
          const cats: { categoryName: string; score: number }[] | undefined = res.faceBlendshapes?.[0]?.categories;
          if (sess && cats) {
            const frame: Blendshapes = Object.fromEntries(cats.map((c) => [c.categoryName, c.score]));
            if (sess.stage === "express") sess.frames.push(frame);
            // Skip the first moment of the relax step: people are still settling after pressing the button.
            else if (now - sess.stageStart > RELAX_SETTLE_MS) sess.relax.push(frame);
          }
        }
        if (sess) {
          const dur = sess.stage === "relax" ? RELAX_MS : EXPRESS_MS;
          const t = Math.min(1, (now - sess.stageStart) / dur);
          setProgress(t);
          if (t >= 1) {
            if (sess.stage === "relax") {
              sess.stage = "express";
              sess.stageStart = now;
              setPhase("express");
            } else {
              finish(sess);
            }
          }
        }
        frames++;
        if (now - lastStat > 400) {
          pctx.drawImage(video, 0, 0, 32, 24);
          const px = pctx.getImageData(0, 0, 32, 24).data;
          let sum = 0;
          for (let k = 0; k < px.length; k += 4) sum += 0.2126 * px[k] + 0.7152 * px[k + 1] + 0.0722 * px[k + 2];
          const lum = sum / (px.length / 4);
          let c: Checks = { face: false, centered: false, distance: null, light: lum < 60 ? "dark" : lum > 215 ? "bright" : "ok" };
          if (lm) {
            const xs = lm.map((p) => p.x), ys = lm.map((p) => p.y);
            const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
            const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, w = maxX - minX;
            c = { ...c, face: true, centered: Math.abs(cx - 0.5) < 0.12 && Math.abs(cy - 0.5) < 0.15, distance: w < 0.25 ? "far" : w > 0.65 ? "near" : "ok" };
          }
          setChecks(c);
          setStats({ points: lm ? lm.length : 0, fps: Math.round((frames * 1000) / (now - lastStat)) });
          frames = 0;
          lastStat = now;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  function begin() {
    setError(null);
    sessRef.current = { stage: "relax", stageStart: performance.now(), relax: [], frames: [] };
    setProgress(0);
    setPhase("relax");
  }

  function finish(sess: Session) {
    sessRef.current = null;
    if (sess.relax.length < 8 || sess.frames.length < 10) {
      setPhase("live");
      setError("Wajahmu belum terlihat jelas selama pengamatan. Atur posisi dan cahaya, lalu coba lagi.");
      return;
    }
    const relaxed = median(sess.relax);
    const model = modelRef.current;
    // Mean of the expression window (raw), shifted to the user's own baseline for the movement description.
    const mean: Blendshapes = {};
    for (const f of sess.frames) for (const [k, v] of Object.entries(f)) mean[k] = (mean[k] ?? 0) + v / sess.frames.length;
    const shifted = model ? adjustToBaseline(model, mean, relaxed) : mean;
    // Keep a picture of the MESH LINES only (the canvas never contains camera pixels), in memory.
    try {
      setMeshSnap(canvasRef.current?.toDataURL("image/png") ?? null);
    } catch {
      setMeshSnap(null);
    }
    stop(); // camera off; raw scores are discarded after this function
    setObs(observe(shifted));
    const fp = model ? predictFrames(model, sess.frames, relaxed) : null;
    setPred(fp?.predictions ?? null);
    setBaselineWarn(!!fp?.baselineExpressive);
    setAcc(
      model
        ? {
            all: model.metrics.external_accuracy_mirror ?? model.metrics.external_accuracy,
            base: model.metrics.external_nonneutral_accuracy_personal_baseline_mirror ?? model.metrics.external_nonneutral_accuracy_personal_baseline,
          }
        : null,
    );
    setVerdict(null);
    setFeeling(null);
    setOwn("");
    setText("");
    setPhase("analyzing");
    window.setTimeout(() => setPhase("result"), ANALYZE_MS);
  }

  async function save() {
    if (!text.trim()) return;
    setSaving(true);
    setError(null);
    const main = obs[0];
    const lines = [
      "Refleksi visual",
      `Pengamatan kamera: ${obs.map((o) => o.seen).join(" ")}`,
      pred && pred[0].p >= MIN_CONFIDENCE ? `Perkiraan ekspresi: ${pred[0].label} (${Math.round(pred[0].p * 100)}%)` : "Perkiraan ekspresi: tidak jelas",
      verdict === "fits" ? "Aku menandai: cocok." : `Aku menandai: kurang cocok. Perasaanku: ${feeling ?? (own.trim() || "-")}`,
      `Pertanyaan: ${main?.prompt ?? ""}`,
      "",
      text.trim(),
    ];
    try {
      await api.createJournal(lines.join("\n"));
      setPhase("saved");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  function restart() {
    setMeshSnap(null);
    setPred(null);
    setObs([]);
    setPhase("intro");
  }

  const header = <PageTitle title="Refleksi visual" subtitle="Kamera mengamati gerakan wajahmu, kamu yang menentukan artinya." />;

  if (state !== "allowed" && state !== "allowed_simulated" && state !== "consent_required") {
    return (
      <div className="space-y-4">
        {header}
        <Notice tone="dusk" title="Refleksi visual tidak tersedia untuk akunmu">
          {BLOCK_REASON[state] ?? "Fitur ini belum tersedia untuk akunmu."} Kamu tidak perlu foto untuk memakai SAPA.
        </Notice>
        <Link href="/refleksi" className="text-sm font-semibold text-sea-700">← Kembali ke refleksi</Link>
      </div>
    );
  }

  if (state === "consent_required") {
    return (
      <div className="space-y-4">
        {header}
        <Card>
          <p className="font-bold">Sebelum mulai</p>
          <ul className="mt-3 space-y-3 text-sm text-ink-700">
            {[
              ["lock", "Gambar dari kamera diproses langsung di perangkatmu. Tidak dikirim ke server dan tidak disimpan."],
              ["target", "Kamera membaca 52 gerakan wajah: 2 detik wajah santai sebagai patokan, lalu 3 detik ekspresimu."],
              ["shield", "Hasilnya hanya perkiraan ekspresi yang mirip, bukan isi hatimu. Kamu yang memutuskan apakah cocok."],
              ["pencil", "Kamu bisa berhenti kapan saja dan menarik persetujuan di Privasi."],
            ].map(([i, t]) => (
              <li key={t} className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sea-50 text-sea-700"><Icon name={i as "lock"} size={16} /></span>
                <span className="pt-1">{t}</span>
              </li>
            ))}
          </ul>
          <label className="mt-5 flex items-start gap-2.5 rounded-2xl bg-sand-50 p-3 text-sm">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-sea-600" />
            Saya mengerti dan ingin mencoba refleksi visual.
          </label>
          <Button className="mt-4 w-full" disabled={!agree} onClick={grant}>Setujui & lanjutkan</Button>
          {error && <div className="mt-3"><ErrorBox message={error} /></div>}
        </Card>
      </div>
    );
  }

  if (phase === "saved") {
    return (
      <div className="space-y-4">
        {header}
        <Card className="reveal text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sea-600 text-white"><Icon name="check" size={28} /></span>
          <p className="mt-3 text-lg font-bold">Refleksimu tersimpan di jurnal</p>
          <p className="mt-1 text-sm text-ink-500">Yang disimpan hanya tulisan. Tidak ada gambar atau data wajah.</p>
          <div className="mt-5 flex flex-col gap-2">
            <Link href="/jurnal" className="font-semibold text-sea-700">Buka jurnal</Link>
            <button onClick={restart} className="text-sm text-ink-500 underline">Coba lagi</button>
          </div>
        </Card>
      </div>
    );
  }

  if (phase === "analyzing") {
    return (
      <div className="space-y-4">
        {header}
        {/* Same box, same place as the camera view: the camera fades out, the face mesh stays and gets scanned. */}
        <div className="relative overflow-hidden rounded-[28px] bg-ink-900 shadow-lift" role="status" aria-live="polite">
          <div className="relative aspect-[3/4] w-full sm:aspect-[4/3]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {meshSnap && <img src={meshSnap} alt="" className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,31,63,0.85))]" aria-hidden />
            <div className="scan-line pointer-events-none absolute inset-x-0 top-0 h-[10%]" aria-hidden>
              <div className="h-full w-full bg-gradient-to-b from-transparent to-sun-500/35" />
              <div className="h-0.5 w-full bg-sun-500 shadow-[0_0_16px_4px_rgba(158,221,184,0.7)]" />
            </div>
            <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-ink-900/85 p-4 text-white backdrop-blur">
              <p className="text-sm font-bold">Menganalisis ekspresimu…</p>
              <ul className="mt-2 space-y-1.5 text-xs">
                {["Patokan dari wajah santaimu", "52 gerakan wajah dibaca", "Dicocokkan dengan model ekspresi"].map((t, i) => (
                  <li key={t} className="tick-in flex items-center gap-2" style={{ animationDelay: `${0.3 + i * 0.6}s` }}>
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-sun-500 text-ink-900"><Icon name="check" size={11} /></span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "result") {
    const main = obs[0];
    const top = pred?.[0];
    const confident = !!top && top.p >= MIN_CONFIDENCE;
    const confirmedFeeling = verdict === "fits" ? (confident ? EXPRESSION_TO_FEELING[top!.key] : null) : feeling ?? own;
    const steps = verdict ? nextSteps(confirmedFeeling, verdict === "fits" ? main?.key ?? null : null) : [];
    return (
      <div className="space-y-4">
        {header}

        <section className="reveal relative overflow-hidden rounded-[28px] bg-ink-900 text-white shadow-lift">
          <div className="pointer-events-none absolute -right-20 -top-20 h-40 w-40 rounded-full border-[18px] border-sun-500/90" aria-hidden />
          <div className="relative flex gap-4 p-5 pb-4">
            <div className="h-28 w-[84px] shrink-0 overflow-hidden rounded-2xl bg-white/5 ring-1 ring-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {meshSnap && <img src={meshSnap} alt="Garis titik wajah (bukan foto)" className="h-full w-full -scale-x-100 object-cover" />}
            </div>
            <div className="min-w-0 flex-1 pt-1">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-sun-500">
                <Icon name="sparkle" size={12} /> Perkiraan mesin
              </p>
              {confident ? (
                <>
                  <p className="mt-2 text-sm text-white/70">Ekspresimu tampak mirip</p>
                  <p className="text-[32px] font-extrabold capitalize leading-tight tracking-tight text-sun-500">{top!.label}</p>
                </>
              ) : (
                <p className="mt-2 text-base font-bold leading-snug">Ekspresimu belum cukup jelas mirip ekspresi tertentu.</p>
              )}
            </div>
          </div>
          {pred && (
            <div className="relative mx-auto max-w-[320px] px-6 pb-5 pt-2">
              <Radar
                title={`Kemiripan ekspresi: ${pred.map((p) => `${p.label} ${Math.round(p.p * 100)}%`).join(", ")}`}
                highlight={confident ? top!.key : undefined}
                // Fixed axis order so every result has the same layout. Square-root scale (exact % in the labels)
                // so small resemblances stay visible next to a dominant one.
                axes={RADAR_ORDER.map((k) => {
                  const p = pred.find((x) => x.key === k)!;
                  return { key: k, label: p.label, value: Math.sqrt(p.p / Math.max(0.5, pred[0].p)), display: `${Math.round(p.p * 100)}%` };
                })}
              />
            </div>
          )}
          {baselineWarn && (
            <p className="relative mx-5 mb-4 rounded-2xl bg-white/5 px-3 py-2 text-[11px] leading-relaxed text-white/70">
              Wajah santaimu tadi sudah tampak berekspresi, jadi patokannya kurang ideal. Coba ulangi dengan wajah lebih rileks di langkah 1.
            </p>
          )}
          <details className="relative border-t border-white/10 px-5 py-3 text-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-white/70">
              Kenapa perkiraannya begini? <Icon name="chevron" size={14} />
            </summary>
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-white/45">Perubahan dari wajah santaimu</p>
            <ul className="mt-1 space-y-0.5 text-sm text-white/90">{obs.map((o) => <li key={o.key}>• {o.seen}</li>)}</ul>
            <p className="mt-3 text-[11px] leading-relaxed text-white/50">
              Perkiraan dari ekspresi wajah, bukan perasaanmu yang sebenarnya.
              {acc ? ` Akurasi pada foto uji: ${Math.round(acc.all * 100)}%${acc.base ? `, naik menjadi ${Math.round(acc.base * 100)}% untuk ekspresi non-netral saat dibandingkan dengan wajah santai` : ""}.` : ""}{" "}
              Model dilatih dengan dataset Facial Emotion Recognition (fahadullaha, Kaggle, CC BY 4.0). Gambar tidak disimpan.
            </p>
          </details>
        </section>

        <Card className="reveal reveal-2">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-500">{confident ? "Apakah ini cocok dengan yang kamu rasakan?" : "Pertanyaan refleksi"}</p>
          <p className="mt-2 text-lg font-bold leading-snug">{main?.prompt}</p>
          {verdict === null && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button onClick={() => setVerdict("fits")}><Icon name="check" size={16} /> Cocok</Button>
              <Button variant="secondary" onClick={() => setVerdict("not")}>Kurang cocok</Button>
            </div>
          )}
          {verdict === "not" && (
            <div className="reveal mt-4">
              <p className="text-sm font-semibold">Bagaimana perasaanmu sebenarnya?</p>
              <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Perasaanku">
                {FEELINGS.map((f) => (
                  <button key={f} role="radio" aria-checked={feeling === f} onClick={() => { setFeeling(f); setOwn(""); }}
                    className={`rounded-full px-3.5 py-2 text-sm font-semibold ring-1 transition ${feeling === f ? "bg-ink-900 text-white ring-ink-900" : "bg-white text-ink-700 ring-sand-300 hover:ring-sea-600"}`}>
                    {f}
                  </button>
                ))}
              </div>
              <input aria-label="Tulis perasaanmu sendiri" value={own} onChange={(e) => { setOwn(e.target.value); setFeeling(null); }} maxLength={60}
                placeholder="atau tulis sendiri…" className="mt-2 w-full rounded-2xl border border-sand-300 bg-sand-50 px-4 py-2.5 text-sm" />
            </div>
          )}
          {verdict === "fits" && (
            <p className="reveal mt-4 flex items-center gap-2 rounded-2xl bg-sea-50 p-3 text-sm font-semibold text-sea-700">
              <Icon name="check" size={16} /> Terima kasih, kamu menandai ini cocok.
            </p>
          )}
        </Card>

        {verdict && (verdict === "fits" || feeling || own.trim()) && (
          <>
            <Card className="reveal">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-500">Langkah kecil yang bisa dicoba</p>
              <ul className="mt-3 space-y-2">
                {steps.map((s) => (
                  <li key={s.text} className="flex items-start gap-3 rounded-2xl bg-sand-50 p-3 text-sm">
                    <Icon name="sparkle" size={16} className="mt-0.5 shrink-0 text-sea-600" />
                    <span className="flex-1">{s.text}{s.href && <Link href={s.href} className="ml-1 font-semibold text-sea-700 underline">{s.cta}</Link>}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="reveal reveal-1">
              <label htmlFor="refl" className="font-bold">Tulis refleksimu <span className="font-normal text-ink-500">(opsional)</span></label>
              <textarea id="refl" rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-sand-300 bg-sand-50 p-3 text-sm" placeholder="Tulis dengan kata-katamu sendiri…" />
              <p className="mt-1 text-xs text-ink-500">Disimpan ke jurnal pribadimu. Hanya kamu yang bisa membacanya.</p>
              {error && <div className="mt-3"><ErrorBox message={error} /></div>}
              <div className="mt-3 flex justify-between gap-2">
                <Button variant="quiet" onClick={restart}>Ulangi</Button>
                <Button onClick={save} disabled={!text.trim() || saving || !me.capabilities?.journal}>{saving ? "Menyimpan…" : "Simpan ke jurnal"}</Button>
              </div>
            </Card>
          </>
        )}
        {!verdict && (
          <div className="text-center">
            <button onClick={restart} className="text-sm font-semibold text-ink-500 underline">Ulangi pengamatan</button>
          </div>
        )}
      </div>
    );
  }

  const okCount = [checks.face, checks.centered, checks.distance === "ok", checks.light === "ok"].filter(Boolean).length;
  const items: [boolean, string][] = [
    [checks.face, checks.face ? "Wajah terlihat" : "Wajah belum terlihat"],
    [checks.centered, checks.centered ? "Posisi di tengah" : "Geser ke tengah"],
    [checks.distance === "ok", checks.distance === "far" ? "Mendekat sedikit" : checks.distance === "near" ? "Mundur sedikit" : "Jarak pas"],
    [checks.light === "ok", checks.light === "dark" ? "Cahaya kurang" : checks.light === "bright" ? "Terlalu terang" : "Cahaya cukup"],
  ];
  const live = phase === "live" || phase === "relax" || phase === "express";
  const capturing = phase === "relax" || phase === "express";
  const secondsLeft = Math.max(1, Math.ceil(((phase === "relax" ? RELAX_MS : EXPRESS_MS) * (1 - progress)) / 1000));

  return (
    <div className="space-y-4">
      {header}
      {!live && (
        <ol className="grid grid-cols-3 gap-2">
          {[
            ["1", "Wajah santai", "2 detik sebagai patokanmu"],
            ["2", "Ekspresimu", "3 detik, sealami mungkin"],
            ["3", "Kamu menilai", "Cocok atau tidak, kamu yang tentukan"],
          ].map(([n, t, d]) => (
            <li key={n} className="rounded-[20px] bg-white p-3 shadow-card ring-1 ring-sand-200/70">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink-900 text-xs font-bold text-sun-500">{n}</span>
              <p className="mt-2 text-sm font-bold leading-tight">{t}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-ink-500">{d}</p>
            </li>
          ))}
        </ol>
      )}
      <div className="relative overflow-hidden rounded-[28px] bg-ink-900 shadow-lift">
        <div className={`relative w-full transition-[aspect-ratio] duration-300 ${live ? "aspect-[3/4] sm:aspect-[4/3]" : "aspect-[16/10]"}`}>
          <video ref={videoRef} playsInline muted aria-label="Pratinjau kamera, hanya di perangkatmu" className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
          <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
          {!live && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center text-white">
              <span className={`flex h-16 w-16 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20 ${phase === "loading" ? "soft-pulse" : ""}`}><Icon name="target" size={30} /></span>
              <p className="mt-4 text-lg font-bold">{phase === "loading" ? "Menyiapkan model di perangkatmu…" : "Siap ketika kamu siap"}</p>
              <p className="mt-1 max-w-xs text-sm text-white/70">Model berjalan di browser. Tidak ada gambar yang diunggah.</p>
            </div>
          )}
          {live && (
            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
              <span className="rounded-full bg-ink-900/70 px-2.5 py-1 text-sun-500 backdrop-blur">{stats.points} titik wajah</span>
              <span className="rounded-full bg-ink-900/70 px-2.5 py-1 text-white backdrop-blur">{stats.fps} fps</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-ink-900/70 px-2.5 py-1 text-white backdrop-blur"><Icon name="lock" size={12} /> di perangkat</span>
            </div>
          )}
          {capturing && (
            <div className="absolute inset-x-4 bottom-4 flex items-center gap-4 rounded-2xl bg-ink-900/80 p-4 text-white backdrop-blur" role="status" aria-live="polite">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sun-500 text-xl font-extrabold text-ink-900 tabular-nums">{secondsLeft}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Langkah {phase === "relax" ? "1" : "2"} dari 2</p>
                <p className="text-sm font-bold">{phase === "relax" ? "Wajah santai dulu, lihat ke kamera" : "Sekarang tunjukkan ekspresimu"}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20">
                  <div className="h-1.5 rounded-full bg-sun-500" style={{ width: `${progress * 100}%` }} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {phase === "live" && (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">Posisi kamera</p>
            <span className="text-xs font-semibold text-ink-500">{okCount}/4 siap</span>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-2" aria-live="polite">
            {items.map(([ok, label]) => (
              <li key={label} className={`flex items-center gap-2 rounded-2xl px-3 py-2 text-xs font-semibold ${ok ? "bg-sea-50 text-sea-700" : "bg-sand-100 text-ink-700"}`}>
                <Icon name={ok ? "check" : "target"} size={15} /> {label}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-ink-500">
            Saat mulai: 2 detik wajah santai sebagai patokan, lalu 3 detik ekspresimu. SAPA membaca perubahan dari wajah santaimu sendiri.
          </p>
        </Card>
      )}

      {error && <ErrorBox message={error} />}
      <div className="flex gap-2">
        {phase === "live" ? (
          <>
            <Button variant="quiet" onClick={() => { stop(); setPhase("intro"); }}>Matikan</Button>
            <Button className="flex-1" onClick={begin} disabled={!checks.face}>Mulai pengamatan <Icon name="arrow" size={16} /></Button>
          </>
        ) : capturing ? (
          <Button className="flex-1" variant="quiet" onClick={() => { sessRef.current = null; setPhase("live"); }}>Batalkan</Button>
        ) : (
          <Button className="flex-1" onClick={start} disabled={phase === "loading"}>{phase === "loading" ? "Memuat…" : "Nyalakan kamera"}</Button>
        )}
      </div>
      <p className="text-center text-xs text-ink-500">Kamera mati otomatis setelah pengamatan atau saat kamu meninggalkan halaman ini.</p>
    </div>
  );
}
