"use client";
/**
 * Visual reflection — MediaPipe Face Landmarker, ON-DEVICE ONLY.
 * 1) live 478-point mesh + framing checks; 2) a 5-second observation of facial MOVEMENT (blendshapes, averaged);
 * 3) the app describes what it saw (e.g. "alis tampak berkerut") + a reflection question — never an emotion label;
 * 4) the user confirms ("Cocok") or names their own feeling; 5) gentle next steps; 6) optional journal entry.
 * Frames, landmarks and blendshapes never leave the browser and are discarded when the camera stops.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Button, Card, ErrorBox, Notice, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { BLOCK_REASON } from "@/lib/copy";
import { EXPRESSION_TO_FEELING, MIN_CONFIDENCE, loadExpressionModel, predict, type ExpressionModel, type Prediction } from "@/lib/expression-model";
import { FEELINGS, nextSteps, observe, type Blendshapes, type Observation } from "@/lib/face-patterns";
import { useSession } from "@/lib/session";

type Landmark = { x: number; y: number; z: number };
type Checks = { face: boolean; centered: boolean; distance: "ok" | "far" | "near" | null; light: "ok" | "dark" | "bright" | null };
type Phase = "intro" | "loading" | "live" | "observing" | "result" | "saved";
const OBSERVE_MS = 5000;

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
  const [modelAcc, setModelAcc] = useState<number | null>(null);
  const modelRef = useRef<ExpressionModel | null>(null);
  const [verdict, setVerdict] = useState<"fits" | "not" | null>(null);
  const [feeling, setFeeling] = useState<string | null>(null);
  const [own, setOwn] = useState("");
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- MediaPipe types are loaded dynamically
  const landmarkerRef = useRef<any>(null);
  // Observation buffer lives only in memory for the 5-second window.
  const obsRef = useRef<{ until: number; start: number; sums: Blendshapes; n: number } | null>(null);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    landmarkerRef.current?.close?.();
    landmarkerRef.current = null;
    obsRef.current = null;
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
        outputFaceBlendshapes: true, // facial MOVEMENT coefficients, described physically — never mapped to emotions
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
    let lastStat = 0; // set on first frame (avoids reading the clock outside the rAF callback)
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
        const observing = obsRef.current;
        if (lm) {
          const FL = vision.FaceLandmarker;
          const accent = observing ? "rgba(116,195,101,0.55)" : "rgba(219,230,76,0.35)";
          draw.drawConnectors(lm, FL.FACE_LANDMARKS_TESSELATION, { color: accent, lineWidth: 0.6 });
          draw.drawConnectors(lm, FL.FACE_LANDMARKS_FACE_OVAL, { color: "#DBE64C", lineWidth: 2.5 });
          for (const part of [FL.FACE_LANDMARKS_LEFT_EYE, FL.FACE_LANDMARKS_RIGHT_EYE, FL.FACE_LANDMARKS_LEFT_EYEBROW, FL.FACE_LANDMARKS_RIGHT_EYEBROW, FL.FACE_LANDMARKS_LIPS])
            draw.drawConnectors(lm, part, { color: "#74C365", lineWidth: 2 });
          const cats: { categoryName: string; score: number }[] | undefined = res.faceBlendshapes?.[0]?.categories;
          if (observing && cats) {
            for (const c of cats) observing.sums[c.categoryName] = (observing.sums[c.categoryName] ?? 0) + c.score;
            observing.n++;
          }
        }
        if (observing) {
          setProgress(Math.min(1, (now - observing.start) / OBSERVE_MS));
          if (now >= observing.until) finishObservation();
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

  function beginObservation() {
    const now = performance.now();
    obsRef.current = { start: now, until: now + OBSERVE_MS, sums: {}, n: 0 };
    setProgress(0);
    setPhase("observing");
  }

  function finishObservation() {
    const o = obsRef.current;
    obsRef.current = null;
    if (!o || o.n < 10) {
      setPhase("live");
      setError("Wajahmu belum terlihat jelas selama pengamatan. Atur posisi dan cahaya, lalu coba lagi.");
      return;
    }
    const mean: Blendshapes = {};
    for (const [k, v] of Object.entries(o.sums)) mean[k] = v / o.n;
    stop(); // camera off; raw scores are discarded — only the text observation is kept on screen
    setError(null);
    setObs(observe(mean));
    setPred(modelRef.current ? predict(modelRef.current, mean) : null);
    setModelAcc(modelRef.current?.metrics.external_accuracy ?? null);
    setVerdict(null);
    setFeeling(null);
    setPhase("result");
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
          <ul className="mt-3 space-y-2.5 text-sm text-ink-700">
            {[
              ["lock", "Gambar dari kamera diproses langsung di perangkatmu. Tidak dikirim ke server dan tidak disimpan."],
              ["target", "Kamera mengamati gerakan wajah (misalnya alis atau senyum) selama 5 detik, lalu memberi saran pertanyaan refleksi."],
              ["shield", "SAPA tidak menebak emosimu. Wajah tidak selalu menunjukkan isi hati, jadi kamu yang memutuskan apakah sarannya cocok."],
              ["pencil", "Kamu bisa berhenti kapan saja dan menarik persetujuan di Privasi."],
            ].map(([i, t]) => (
              <li key={t} className="flex gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sea-50 text-sea-700"><Icon name={i as "lock"} size={16} /></span>
                {t}
              </li>
            ))}
          </ul>
          <label className="mt-5 flex items-start gap-2 text-sm">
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
        <Card className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sea-600 text-white"><Icon name="check" size={28} /></span>
          <p className="mt-3 text-lg font-bold">Refleksimu tersimpan di jurnal</p>
          <p className="mt-1 text-sm text-ink-500">Yang disimpan hanya tulisan. Tidak ada gambar atau data wajah.</p>
          <Link href="/jurnal" className="mt-4 inline-block font-semibold text-sea-700">Buka jurnal</Link>
        </Card>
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
        <section className="relative overflow-hidden rounded-[28px] bg-ink-900 p-6 text-white shadow-lift">
          <div className="pointer-events-none absolute -right-20 -top-20 h-40 w-40 rounded-full border-[18px] border-sun-500/90" aria-hidden />
          <p className="relative inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-sun-500">
            <Icon name="sparkle" size={13} /> Perkiraan mesin
          </p>
          {confident ? (
            <>
              <p className="relative mt-3 text-sm text-white/70">Ekspresimu tampak mirip</p>
              <p className="relative text-3xl font-extrabold capitalize tracking-tight text-sun-500">{top!.label}</p>
              <div className="relative mt-3 space-y-1.5">
                {pred!.slice(0, 3).map((p) => (
                  <div key={p.key} className="flex items-center gap-2 text-xs">
                    <span className="w-16 capitalize text-white/80">{p.label}</span>
                    <span className="h-1.5 flex-1 rounded-full bg-white/15"><span className="block h-1.5 rounded-full bg-sun-500" style={{ width: `${Math.round(p.p * 100)}%` }} /></span>
                    <span className="w-9 text-right tabular-nums text-white/80">{Math.round(p.p * 100)}%</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="relative mt-3 text-lg font-bold leading-snug">Ekspresimu tidak cukup jelas mirip ekspresi tertentu.</p>
          )}
          <div className="relative mt-4 rounded-2xl bg-white/5 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">Yang terlihat oleh kamera</p>
            <ul className="mt-1 space-y-0.5 text-sm text-white/90">{obs.map((o) => <li key={o.key}>{o.seen}</li>)}</ul>
          </div>
          <p className="relative mt-3 text-[11px] leading-relaxed text-white/55">
            Ini perkiraan dari ekspresi wajah, bukan perasaanmu yang sebenarnya. Wajah tidak selalu menunjukkan isi hati.
            {modelAcc != null ? ` Akurasi model pada foto uji: ${Math.round(modelAcc * 100)}%; ekspresi seperti sedih, marah, dan takut paling sering keliru.` : ""} Gambar sudah dibuang.
            <span className="mt-1 block text-white/40">Model dilatih dengan dataset Facial Emotion Recognition (fahadullaha, Kaggle, CC BY 4.0).</span>
          </p>
        </section>

        <Card>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-500">Saran pertanyaan refleksi</p>
          <p className="mt-2 text-xl font-bold leading-snug">{main?.prompt}</p>
          {verdict === null && (
            <>
              <p className="mt-4 text-sm text-ink-700">{confident ? "Apakah perkiraan ini cocok dengan yang kamu rasakan?" : "Apakah saran ini cocok untukmu hari ini?"}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button onClick={() => setVerdict("fits")}><Icon name="check" size={16} /> Cocok</Button>
                <Button variant="secondary" onClick={() => setVerdict("not")}>Kurang cocok</Button>
              </div>
            </>
          )}
          {verdict === "not" && (
            <div className="mt-4">
              <p className="text-sm font-semibold">Kalau begitu, bagaimana perasaanmu sebenarnya?</p>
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
          {verdict === "fits" && <p className="mt-4 rounded-2xl bg-sea-50 p-3 text-sm font-semibold text-sea-700">Terima kasih. Kamu menandai ini cocok.</p>}
        </Card>

        {verdict && (verdict === "fits" || feeling || own.trim()) && (
          <>
            <Card>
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
            <Card>
              <label htmlFor="refl" className="font-bold">Tulis refleksimu <span className="font-normal text-ink-500">(opsional)</span></label>
              <textarea id="refl" rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-sand-300 bg-sand-50 p-3 text-sm" placeholder="Tulis dengan kata-katamu sendiri…" />
              <p className="mt-1 text-xs text-ink-500">Disimpan ke jurnal pribadimu. Hanya kamu yang bisa membacanya.</p>
              {error && <div className="mt-3"><ErrorBox message={error} /></div>}
              <div className="mt-3 flex justify-between gap-2">
                <Button variant="quiet" onClick={() => setPhase("intro")}>Ulangi</Button>
                <Button onClick={save} disabled={!text.trim() || saving || !me.capabilities?.journal}>{saving ? "Menyimpan…" : "Simpan ke jurnal"}</Button>
              </div>
            </Card>
          </>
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
  const live = phase === "live" || phase === "observing";

  return (
    <div className="space-y-4">
      {header}
      <div className="relative overflow-hidden rounded-[28px] bg-ink-900 shadow-lift">
        <div className="relative aspect-[3/4] w-full sm:aspect-[4/3]">
          <video ref={videoRef} playsInline muted aria-label="Pratinjau kamera, hanya di perangkatmu" className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
          <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
          {!live && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center text-white">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20"><Icon name="target" size={30} /></span>
              <p className="mt-4 text-lg font-bold">{phase === "loading" ? "Menyiapkan model di perangkatmu…" : "Siap ketika kamu siap"}</p>
              <p className="mt-1 max-w-xs text-sm text-white/70">Model Face Landmarker berjalan di browser. Tidak ada gambar yang diunggah.</p>
            </div>
          )}
          {live && (
            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
              <span className="rounded-full bg-ink-900/70 px-2.5 py-1 text-sun-500 backdrop-blur">{stats.points} titik wajah</span>
              <span className="rounded-full bg-ink-900/70 px-2.5 py-1 text-white backdrop-blur">{stats.fps} fps</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-ink-900/70 px-2.5 py-1 text-white backdrop-blur"><Icon name="lock" size={12} /> di perangkat</span>
            </div>
          )}
          {phase === "observing" && (
            <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-ink-900/75 p-3 text-white backdrop-blur" role="status" aria-live="polite">
              <p className="text-sm font-bold">Mengamati gerakan wajah… tetap rileks</p>
              <div className="mt-2 h-1.5 rounded-full bg-white/20"><div className="h-1.5 rounded-full bg-sun-500 transition-all" style={{ width: `${progress * 100}%` }} /></div>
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
        </Card>
      )}

      {error && <ErrorBox message={error} />}
      <div className="flex gap-2">
        {phase === "live" ? (
          <>
            <Button variant="quiet" onClick={() => { stop(); setPhase("intro"); }}>Matikan</Button>
            <Button className="flex-1" onClick={beginObservation} disabled={!checks.face}>Amati 5 detik <Icon name="arrow" size={16} /></Button>
          </>
        ) : phase === "observing" ? (
          <Button className="flex-1" variant="quiet" onClick={() => { obsRef.current = null; setPhase("live"); }}>Batalkan</Button>
        ) : (
          <Button className="flex-1" onClick={start} disabled={phase === "loading"}>{phase === "loading" ? "Memuat…" : "Nyalakan kamera"}</Button>
        )}
      </div>
      <p className="text-center text-xs text-ink-500">Kamera mati otomatis setelah pengamatan atau saat kamu meninggalkan halaman ini.</p>
    </div>
  );
}
