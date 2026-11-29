"use client";

import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Card, ErrorBox, Notice, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { BLOCK_REASON } from "@/lib/copy";
import { useSession } from "@/lib/session";

export default function RefleksiVisual() {
  const { me, refresh } = useSession();
  const state = me.capabilities?.visual_reflection ?? "feature_disabled";
  const [agree, setAgree] = useState(false);
  const [granting, setGranting] = useState(false);
  const [error, setError] = useState("");

  async function grant() {
    setGranting(true);
    setError("");
    try {
      await api.grantConsent("visual_processing");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Persetujuan belum tersimpan.");
    } finally {
      setGranting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageTitle title="Refleksi visual" />
      {state === "allowed" || state === "allowed_simulated" ? (
        <VisualSession canJournal={Boolean(me.capabilities?.journal)} />
      ) : state === "consent_required" ? (
        <Card className="space-y-4">
          <h2 className="text-xl font-semibold">Sebelum mulai</h2>
          <p className="text-sm text-ink-700">
            Kamera membantu melihat apakah wajah berada di tengah dan pada jarak yang sesuai.
            Gambar dan titik wajah diproses di perangkatmu. Kamu bisa berhenti kapan saja dan menarik persetujuan di Privasi.
          </p>
          <label className="flex items-start gap-2.5 rounded-2xl bg-sand-50 p-3 text-sm">
            <input type="checkbox" checked={agree} onChange={(event) => setAgree(event.target.checked)} />
            Saya mengerti dan ingin mencoba refleksi visual.
          </label>
          <Button disabled={!agree || granting} onClick={grant}>
            {granting ? "Menyimpan…" : "Setujui & lanjutkan"}
          </Button>
          {error && <ErrorBox message={error} />}
        </Card>
      ) : (
        <Notice tone="dusk" title="Refleksi visual tidak tersedia untuk akunmu">
          {BLOCK_REASON[state] ?? "Fitur ini belum tersedia untuk akunmu."}
        </Notice>
      )}
      <Link href="/refleksi" className="text-sm font-semibold text-sea-700">← Kembali ke refleksi</Link>
    </div>
  );
}

function VisualSession({ canJournal }: { canJournal: boolean }) {
  const [phase, setPhase] = useState<"intro" | "loading" | "live">("intro");
  const [framing, setFraming] = useState("Posisikan wajah di depan kamera.");
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const frameRef = useRef(0);
  const runRef = useRef(0);

  const stop = useCallback(() => {
    runRef.current += 1;
    cancelAnimationFrame(frameRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  useEffect(() => stop, [stop]);

  function stopCamera() {
    stop();
    setPhase("intro");
  }

  async function start() {
    const run = ++runRef.current;
    setError("");
    setFraming("Posisikan wajah di depan kamera.");
    setPhase("loading");

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      if (!video || !canvas || !context) throw new Error("Preview unavailable");

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 }, audio: false,
      });
      if (run !== runRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      video.muted = true;
      video.srcObject = stream;
      await video.play();
      if (run !== runRef.current) return;

      const { DrawingUtils, FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const fileset = await FilesetResolver.forVisionTasks("/mediapipe/runtime");
      if (run !== runRef.current) return;
      const landmarker = await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: "/mediapipe/face_landmarker.task", delegate: "CPU" },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
      if (run !== runRef.current) {
        landmarker.close();
        return;
      }
      landmarkerRef.current = landmarker;

      const drawing = new DrawingUtils(context);
      let lastVideoTime = -1;
      let lastCheck = 0;
      function drawFrame() {
        if (run !== runRef.current) return;
        const now = performance.now();
        if (video!.videoWidth && video!.currentTime !== lastVideoTime && now - lastCheck >= 100) {
          lastVideoTime = video!.currentTime;
          lastCheck = now;
          const points = landmarker.detectForVideo(video!, now).faceLandmarks[0];
          if (canvas!.width !== video!.videoWidth || canvas!.height !== video!.videoHeight) {
            canvas!.width = video!.videoWidth;
            canvas!.height = video!.videoHeight;
          }
          context!.clearRect(0, 0, canvas!.width, canvas!.height);
          if (points?.length) {
            drawing.drawConnectors(points, FaceLandmarker.FACE_LANDMARKS_TESSELATION, {
              color: "rgba(180,171,242,0.7)", lineWidth: 0.8,
            });
            const xs = points.map((point) => point.x);
            const ys = points.map((point) => point.y);
            const left = Math.min(...xs), right = Math.max(...xs);
            const centerX = (left + right) / 2;
            const centerY = (Math.min(...ys) + Math.max(...ys)) / 2;
            const width = right - left;

            if (Math.abs(centerX - 0.5) > 0.12 || Math.abs(centerY - 0.5) > 0.15) {
              setFraming("Geser wajah ke tengah bingkai.");
            } else if (width < 0.25) {
              setFraming("Dekatkan wajah sedikit.");
            } else if (width > 0.65) {
              setFraming("Jauhkan wajah sedikit.");
            } else {
              setFraming("Posisi wajah sesuai.");
            }
          } else {
            setFraming("Wajah belum terlihat di bingkai.");
          }
        }
        frameRef.current = requestAnimationFrame(() => {
          try {
            drawFrame();
          } catch {
            stopCamera();
            setError("Pratinjau kamera terhenti. Kamu bisa mencoba lagi.");
          }
        });
      }

      setPhase("live");
      drawFrame();
    } catch (err) {
      if (run !== runRef.current) return;
      const modelUnavailable = streamRef.current !== null;
      stopCamera();
      setError(err instanceof Error && err.name === "NotAllowedError"
        ? "Izin kamera ditolak. Kamu tetap bisa menulis refleksi."
        : modelUnavailable
          ? "Pratinjau titik wajah belum bisa dimulai. Kamu tetap bisa menulis refleksi."
          : "Kamera belum bisa dimulai di perangkat ini. Kamu tetap bisa menulis refleksi.");
    }
  }

  async function save() {
    if (!text.trim()) return;
    setSaving(true);
    setError("");
    try {
      await api.createJournal(text.trim());
      setText("");
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Refleksi belum tersimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Card className="space-y-4">
        <h2 className="text-xl font-semibold">Coba pratinjau kamera</h2>
        <p className="text-sm text-ink-700">Lihat titik wajah dan panduan posisi langsung di perangkatmu.</p>
        <div hidden={phase === "intro"} className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-ink-900">
          <video ref={videoRef} muted playsInline className="absolute inset-0 h-full w-full -scale-x-100 object-contain" />
          <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full -scale-x-100 object-contain" />
        </div>
        {phase === "intro" ? (
          <Button onClick={start}>Nyalakan kamera</Button>
        ) : (
          <>
            <p role="status" className="text-sm text-ink-700">
              {phase === "loading" ? "Menyiapkan kamera…" : framing}
            </p>
            <Button variant="secondary" onClick={stopCamera}>Matikan kamera</Button>
          </>
        )}
        {error && <ErrorBox message={error} />}
      </Card>
      {canJournal && (
        <Card className="space-y-3">
          <h2 className="text-xl font-semibold">Tulis refleksimu</h2>
          {saved ? (
            <p role="status" className="text-sm">Refleksi tersimpan. <Link href="/jurnal" className="font-semibold text-sea-700">Buka jurnal</Link></p>
          ) : (
            <>
              <label htmlFor="visual-reflection-note" className="block text-sm text-ink-700">
                Apa yang ingin kamu catat? Hanya tulisanmu yang disimpan ke jurnal.
              </label>
              <textarea id="visual-reflection-note" rows={4} maxLength={3000} value={text}
                onChange={(event) => setText(event.target.value)}
                className="w-full rounded-2xl border border-sand-300 p-3" />
              <Button disabled={saving || !text.trim()} onClick={save}>Simpan ke jurnal</Button>
            </>
          )}
        </Card>
      )}
    </>
  );
}
