"use client";
/**
 * Visual reflection — MediaPipe Face Landmarker, ON-DEVICE ONLY.
 * Allowed scope (AGENTS §7, PRD FR-042): landmark overlay + technical framing feedback, then a reflection the
 * USER writes. Never: emotion/expression classification, mental-state inference, identity, demographics,
 * scoring. No blendshapes are requested. Frames, landmarks and images never leave the browser and are not stored.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Button, Card, ErrorBox, Notice, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { BLOCK_REASON } from "@/lib/copy";
import { useSession } from "@/lib/session";

type Landmark = { x: number; y: number; z: number };
type Checks = { face: boolean; centered: boolean; distance: "ok" | "far" | "near" | null; light: "ok" | "dark" | "bright" | null };
type Phase = "intro" | "loading" | "live" | "reflect" | "saved";

const PROMPTS = [
  "Apa yang ingin kamu sampaikan pada dirimu hari ini?",
  "Hal kecil apa yang sudah kamu lakukan dengan baik minggu ini?",
  "Apa yang sedang kamu butuhkan saat ini?",
];

export default function RefleksiVisual() {
  const { me, refresh } = useSession();
  const state = me.capabilities?.visual_reflection ?? "feature_disabled";
  const [phase, setPhase] = useState<Phase>("intro");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState<Checks>({ face: false, centered: false, distance: null, light: null });
  const [stats, setStats] = useState({ points: 0, fps: 0 });
  const [prompt, setPrompt] = useState(PROMPTS[0]);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- MediaPipe types are loaded dynamically
  const landmarkerRef = useRef<any>(null);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    landmarkerRef.current?.close?.();
    landmarkerRef.current = null;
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
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks("/mediapipe/wasm");
      landmarkerRef.current = await vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: "/mediapipe/face_landmarker.task", delegate: "GPU" },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: false, // expression coefficients deliberately NOT requested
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
          ? "Akses kamera ditolak. Kamu bisa mengizinkannya di pengaturan browser, atau lewati fitur ini. Kamu tidak perlu foto untuk memakai SAPA."
          : name === "NotFoundError"
            ? "Kamera tidak ditemukan di perangkat ini."
            : "Refleksi visual tidak bisa dimulai di perangkat ini. Fitur lain SAPA tetap bisa dipakai seperti biasa.",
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
    let lastStat = performance.now();
    let lastVideoTime = -1;

    const tick = () => {
      if (!landmarkerRef.current || !streamRef.current) return;
      if (video.currentTime !== lastVideoTime && video.videoWidth) {
        lastVideoTime = video.currentTime;
        if (canvas.width !== video.videoWidth) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        const res = landmarkerRef.current.detectForVideo(video, performance.now());
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const lm: Landmark[] | undefined = res.faceLandmarks?.[0];
        if (lm) {
          const FL = vision.FaceLandmarker;
          draw.drawConnectors(lm, FL.FACE_LANDMARKS_TESSELATION, { color: "rgba(219,230,76,0.35)", lineWidth: 0.6 });
          draw.drawConnectors(lm, FL.FACE_LANDMARKS_FACE_OVAL, { color: "#DBE64C", lineWidth: 2.5 });
          for (const part of [FL.FACE_LANDMARKS_LEFT_EYE, FL.FACE_LANDMARKS_RIGHT_EYE, FL.FACE_LANDMARKS_LEFT_EYEBROW, FL.FACE_LANDMARKS_RIGHT_EYEBROW, FL.FACE_LANDMARKS_LIPS])
            draw.drawConnectors(lm, part, { color: "#74C365", lineWidth: 2 });
        }
        frames++;
        const now = performance.now();
        if (now - lastStat > 400) {
          // Technical framing checks only (position, size, light) — nothing about the person's expression.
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

  function finish() {
    stop();
    setPrompt(PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);
    setPhase("reflect");
  }

  async function save() {
    if (!text.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await api.createJournal(`Refleksi visual — ${prompt}\n\n${text.trim()}`);
      setPhase("saved");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  const header = (
    <PageTitle title="Refleksi visual" subtitle="Lihat dirimu sejenak, lalu tulis refleksimu sendiri. Mesin tidak menebak perasaanmu." />
  );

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
              ["target", "Yang ditampilkan hanya titik-titik wajah dan saran posisi atau cahaya."],
              ["shield", "SAPA tidak membaca emosi atau kondisi mentalmu dari wajah. Wajah tidak bisa menunjukkan perasaan yang sebenarnya."],
              ["pencil", "Refleksinya kamu tulis sendiri. Kamu bisa berhenti kapan saja."],
            ].map(([i, t]) => (
              <li key={t} className="flex gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sea-50 text-sea-700"><Icon name={i as "lock"} size={16} /></span>
                {t}
              </li>
            ))}
          </ul>
          <label className="mt-5 flex items-start gap-2 text-sm">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-sea-600" />
            Saya mengerti dan ingin mencoba refleksi visual. Saya bisa menarik persetujuan ini di Privasi.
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
          <p className="mt-1 text-sm text-ink-500">Yang disimpan hanya tulisanmu. Tidak ada gambar atau data wajah.</p>
          <div className="mt-4 flex flex-col gap-2">
            <Link href="/jurnal" className="font-semibold text-sea-700">Buka jurnal</Link>
          </div>
        </Card>
      </div>
    );
  }

  if (phase === "reflect") {
    return (
      <div className="space-y-4">
        {header}
        <Card>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-500">Pertanyaan refleksi</p>
          <label htmlFor="refl" className="mt-2 block text-xl font-bold leading-snug">{prompt}</label>
          <textarea id="refl" rows={5} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)}
            className="mt-4 w-full rounded-2xl border border-sand-300 bg-sand-50 p-3 text-sm" placeholder="Tulis dengan kata-katamu sendiri…" />
          <p className="mt-1 text-xs text-ink-500">Disimpan ke jurnal pribadimu. Hanya kamu yang bisa membacanya.</p>
          {error && <div className="mt-3"><ErrorBox message={error} /></div>}
          <div className="mt-4 flex justify-between gap-2">
            <Button variant="quiet" onClick={() => setPhase("intro")}>Ulangi</Button>
            <Button onClick={save} disabled={!text.trim() || saving || !me.capabilities?.journal}>{saving ? "Menyimpan…" : "Simpan ke jurnal"}</Button>
          </div>
        </Card>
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

  return (
    <div className="space-y-4">
      {header}
      <div className="relative overflow-hidden rounded-[28px] bg-ink-900 shadow-lift">
        <div className="relative aspect-[3/4] w-full sm:aspect-[4/3]">
          <video ref={videoRef} playsInline muted aria-label="Pratinjau kamera, hanya di perangkatmu" className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
          <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
          {phase !== "live" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center text-white">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20"><Icon name="target" size={30} /></span>
              <p className="mt-4 text-lg font-bold">{phase === "loading" ? "Menyiapkan model di perangkatmu…" : "Siap ketika kamu siap"}</p>
              <p className="mt-1 max-w-xs text-sm text-white/70">Model Face Landmarker berjalan di browser. Tidak ada gambar yang diunggah.</p>
            </div>
          )}
          {phase === "live" && (
            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
              <span className="rounded-full bg-ink-900/70 px-2.5 py-1 text-sun-500 backdrop-blur">{stats.points} titik wajah</span>
              <span className="rounded-full bg-ink-900/70 px-2.5 py-1 text-white backdrop-blur">{stats.fps} fps</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-ink-900/70 px-2.5 py-1 text-white backdrop-blur"><Icon name="lock" size={12} /> di perangkat</span>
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
          <p className="mt-3 text-xs text-ink-500">Ini hanya saran posisi dan cahaya, bukan penilaian tentang dirimu.</p>
        </Card>
      )}

      {error && <ErrorBox message={error} />}
      <div className="flex gap-2">
        {phase === "live" ? (
          <>
            <Button variant="quiet" onClick={() => { stop(); setPhase("intro"); }}>Matikan kamera</Button>
            <Button className="flex-1" onClick={finish}>Tulis refleksi <Icon name="arrow" size={16} /></Button>
          </>
        ) : (
          <Button className="flex-1" onClick={start} disabled={phase === "loading"}>
            {phase === "loading" ? "Memuat…" : "Nyalakan kamera"}
          </Button>
        )}
      </div>
      <p className="text-center text-xs text-ink-500">Kamera mati otomatis saat kamu meninggalkan halaman ini.</p>
    </div>
  );
}
