"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { OwnTrend } from "@/components/own-trend";
import { Icon } from "@/components/icons";
import { Badge, Button, Card, ErrorBox, LinkButton, Loading, MachineLabel, Notice, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { DOMAIN_COPY, fmtDate } from "@/lib/copy";
import type { CheckIn, Observation, Reflections } from "@/lib/types";

function ObservationCard({ o, onChange }: { o: Observation; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  async function act(a: "dismiss" | "matches" | "does_not_match") {
    setBusy(true);
    await api.reflectionFeedback(o.id, a).catch(() => null);
    setBusy(false);
    onChange();
  }
  return (
    <Card>
      <MachineLabel />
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
  const [choice,setChoice]=useState("");
  const [range,setRange]=useState<"recent"|"all">("all");

  const load = useCallback(() => {
    setError(null);
    api.reflections().then(setData).catch((e) => setError(e.message));
    api.checkIns(60).then(setCheckins).catch(() => setCheckins([]));
  }, []);
  useEffect(load, [load]);

  const observations=data?.status==="ok"?data.observations:[];
  const unique=new Map<string,{o:Observation;d:Observation["dimensions"][number]}>();
  for(const o of [...observations].sort((a,b)=>b.window_end.localeCompare(a.window_end)))for(const d of o.dimensions)if(!unique.has(d.key))unique.set(d.key,{o,d});
  const dimensions=[...unique.values()];
  const current=dimensions.find(x=>x.d.key===choice)??dimensions[0];
  const visible=current&&range==="recent"?checkins.filter(c=>c.created_at.slice(0,10)>=current.o.window_start.slice(0,10)&&c.created_at.slice(0,10)<=current.o.window_end.slice(0,10)):checkins;
  return (
    <div className="space-y-5 mx-auto max-w-3xl">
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
                <Badge>{data.history.checkins} check-in tercatat</Badge>
              </span>
              {data.message}
            </Notice>
          )}
          {current&&<Card className="!p-4 sm:!p-7"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="sapa-eyebrow">Jawabanmu sendiri</p><h2 className="mt-1 text-2xl font-semibold">Perjalanan dari waktu ke waktu</h2></div><div className="flex rounded-full bg-sand-100 p-1">{(["all","recent"] as const).map(r=><button key={r} onClick={()=>setRange(r)} aria-pressed={range===r} className={`rounded-full px-3 py-2 text-xs font-medium ${range===r?"bg-white shadow-sm text-sea-900":"text-ink-500"}`}>{r==="all"?"Semua":"Terbaru"}</button>)}</div></div><div role="group" aria-label="Pilih indikator" className="my-5 flex flex-wrap gap-2">{dimensions.map(({d})=><button key={d.key} aria-pressed={current.d.key===d.key} onClick={()=>setChoice(d.key)} className={`rounded-full px-4 py-2 text-sm font-medium ${current.d.key===d.key?"bg-sea-700 text-white":"bg-sand-100 text-ink-700"}`}>{DOMAIN_COPY[d.key].label}</button>)}</div>{visible.length>=2?<OwnTrend key={`${current.d.key}-${range}`} checkins={visible} domain={current.d.key} baselineMean={current.d.baseline_mean} windowStart={current.o.window_start}/>:<p className="rounded-2xl bg-sand-50 p-5 text-sm text-ink-500">Belum cukup catatan untuk grafik ini.</p>}<p className="mt-3 text-xs text-ink-500">Garis putus-putus menunjukkan rata-rata sebelumnya. Area biru menunjukkan rentang pengamatan terbaru. Jawaban yang dilewati bukan nilai nol.</p></Card>}
          {observations.map((o) => (
            <ObservationCard key={o.id} o={o} onChange={load} />
          ))}
        </>
      )}

      <Link href="/refleksi-visual" className="group relative block overflow-hidden rounded-[24px] bg-ink-900 p-5 text-white shadow-lift">
        <div className="pointer-events-none absolute -right-16 -top-16 h-36 w-36 rounded-full border-[16px] border-sun-500/80" aria-hidden />
        <div className="relative flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sun-500 text-ink-900"><Icon name="target" size={24} /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-bold">Refleksi visual</p>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-sun-500">Opsional · di perangkat</span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-white/75">
              Refleksi opsional di perangkatmu. Kamu sendiri yang menafsirkan pengalamanmu. Tidak ada gambar yang dikirim atau disimpan.
            </p>
            <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-sun-500">Coba sekarang <Icon name="arrow" size={16} /></span>
          </div>
        </div>
      </Link>

      <Card className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-dusk-100 text-dusk-700"><Icon name="heart" size={22} /></span>
        <div>
          <p className="font-bold">Tidak pernah menghubungi siapa pun otomatis</p>
          <p className="mt-1 text-sm text-ink-500">Kalau kamu ingin ngobrol, kamu sendiri yang memilih kepada siapa dan apa yang dibagikan.</p>
          <LinkButton href="/dukungan" variant="secondary" className="mt-3">Minta dukungan</LinkButton>
        </div>
      </Card>
    </div>
  );
}
