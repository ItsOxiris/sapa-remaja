"use client";
import { useCallback, useEffect, useState } from "react";
import { OwnTrend } from "@/components/own-trend";
import { Badge, Button, Card, ErrorBox, LinkButton, Loading, MachineLabel, Notice, PageTitle } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { fmtDate } from "@/lib/copy";
import type { CheckIn, Observation, Reflections } from "@/lib/types";

function ObservationCard({ o, checkins, onChange }: { o: Observation; checkins: CheckIn[]; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  async function act(a: "dismiss" | "matches" | "does_not_match") {
    setBusy(true);
    await api.reflectionFeedback(o.id, a).catch(() => null);
    setBusy(false);
    onChange();
  }
  return (
    <Card>
      <MachineLabel simulated={o.is_simulated} />
      <p className="mt-3 text-base leading-relaxed text-ink-900">{o.message}</p>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-sand-50 p-2">
          <dt className="text-ink-500">Rentang yang dilihat</dt>
          <dd className="font-semibold">{fmtDate(o.window_start)} – {fmtDate(o.window_end)}</dd>
        </div>
        <div className="rounded-xl bg-sand-50 p-2">
          <dt className="text-ink-500">Ketidakpastian</dt>
          <dd className="font-semibold capitalize">{o.uncertainty}</dd>
        </div>
      </dl>
      <div className="mt-3 space-y-2">
        <p className="text-xs font-semibold text-ink-700">Berdasarkan jawabanmu sendiri:</p>
        {o.dimensions.map((d) => (
          <OwnTrend key={d.key} checkins={checkins} domain={d.key} baselineMean={d.baseline_mean} windowStart={o.window_start} />
        ))}
        <p className="text-[11px] text-ink-500">
          Garis putus-putus = rata-rata jawabanmu sebelumnya. Area ungu = check-in terbaru yang dibahas. Tanggal tanpa
          check-in tidak dihitung sebagai apa pun.
        </p>
      </div>
      {o.user_feedback ? (
        <p className="mt-3 text-sm text-ink-700" role="status">
          Kamu menandai: <strong>{o.user_feedback === "matches" ? "sesuai" : "tidak sesuai"}</strong>. Terima kasih.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" disabled={busy} onClick={() => act("matches")}>Ya, sesuai</Button>
          <Button variant="quiet" disabled={busy} onClick={() => act("does_not_match")}>Tidak sesuai</Button>
          <Button variant="ghost" disabled={busy} onClick={() => act("dismiss")}>Sembunyikan</Button>
        </div>
      )}
    </Card>
  );
}

export default function Refleksi() {
  const [data, setData] = useState<Reflections | null>(null);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [visualMsg, setVisualMsg] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api.reflections().then(setData).catch((e) => setError(e.message));
    api.checkIns(60).then(setCheckins).catch(() => setCheckins([]));
  }, []);
  useEffect(load, [load]);

  async function tryVisual() {
    try {
      await api.visualReflection();
    } catch (e) {
      setVisualMsg(e instanceof ApiError ? e.message : "Tidak tersedia.");
    }
  }

  return (
    <div className="space-y-5">
      <PageTitle
        title="Refleksi pola"
        subtitle="SAPA membandingkan check-in terbarumu dengan polamu sendiri sebelumnya, tidak pernah dengan orang lain."
      />
      {error && <ErrorBox message={error} onRetry={load} />}
      {!data && !error && <Loading label="Menyiapkan refleksi…" />}

      {data && (
        <>
          {data.status === "blocked" ? (
            <Notice tone="dusk" title="Refleksi otomatis tidak aktif untuk akunmu">
              {data.message}
            </Notice>
          ) : (
            <Notice tone={data.status === "unavailable" ? "sand" : "sea"}>
              <span className="mb-1 flex flex-wrap gap-1.5">
                {data.is_simulated && <Badge tone="sun">SIMULASI DEMO</Badge>}
                <Badge>{data.history.checkins} check-in tercatat</Badge>
              </span>
              {data.message}
            </Notice>
          )}
          {data.observations.map((o) => (
            <ObservationCard key={o.id} o={o} checkins={checkins} onChange={load} />
          ))}
        </>
      )}

      <Card className="bg-dusk-100 ring-0">
        <p className="font-semibold text-dusk-700">Refleksi ini tidak akan pernah menghubungi siapa pun secara otomatis.</p>
        <p className="mt-1 text-sm text-dusk-700">
          Kalau kamu ingin ngobrol, kamu sendiri yang memilih kepada siapa dan apa yang dibagikan.
        </p>
        <LinkButton href="/dukungan" variant="secondary" className="mt-3">Minta dukungan</LinkButton>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <p className="font-semibold">Refleksi visual</p>
          <Badge>Nonaktif</Badge>
        </div>
        <p className="mt-1 text-sm text-ink-500">
          Eksperimen MediaPipe (overlay titik wajah di perangkat) dimatikan sampai ada kajian hukum, etika, dan privasi.
          Wajah tidak bisa menunjukkan perasaanmu yang sebenarnya, jadi SAPA tidak akan pernah membaca emosi dari foto.
          Kamu tidak perlu foto untuk memakai SAPA.
        </p>
        <Button variant="quiet" className="mt-3" onClick={tryVisual}>Cek status fitur</Button>
        {visualMsg && <p className="mt-2 text-sm text-ink-700" role="status">Server: {visualMsg}</p>}
      </Card>
    </div>
  );
}
