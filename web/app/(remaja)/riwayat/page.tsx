"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, Empty, ErrorBox, Loading, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { DOMAIN_COPY, fmtDateTime } from "@/lib/copy";
import { DOMAINS, type CheckIn, type Timeline } from "@/lib/types";

function Bars({ c }: { c: CheckIn }) {
  return (
    <ul className="mt-3 grid grid-cols-6 gap-2" aria-label="Jawaban check-in">
      {DOMAINS.map((d) => {
        const v = c[d];
        return (
          <li key={d} className="text-center">
            <div className="mx-auto flex h-14 w-full max-w-8 items-end overflow-hidden rounded-lg bg-sand-100" aria-hidden>
              {v != null && <div className="w-full rounded-lg bg-sea-500" style={{ height: `${(v / 5) * 100}%` }} />}
            </div>
            <p className="mt-1 text-[10px] leading-tight text-ink-500">{DOMAIN_COPY[d].label}</p>
            <p className="text-xs font-semibold">{v ?? "–"}</p>
          </li>
        );
      })}
    </ul>
  );
}

export default function Riwayat() {
  const [kind, setKind] = useState<"all" | "checkin" | "journal">("all");
  const [data, setData] = useState<Timeline | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setData(null);
    setError(null);
    api.timeline(kind).then(setData).catch((e) => setError(e.message));
  }, [kind]);
  useEffect(load, [load]);

  async function removeCheckIn(id: string) {
    if (!confirm("Hapus check-in ini?")) return;
    await api.deleteCheckIn(id).catch((e) => setError(e.message));
    load();
  }

  return (
    <div className="space-y-4">
      <PageTitle title="Riwayat" subtitle="Semua catatanmu, urut dari yang terbaru. Hanya kamu yang bisa melihatnya." />
      <Link href="/refleksi" className="block rounded-3xl bg-dusk-100 p-4 text-dusk-700 ring-1 ring-dusk-100 hover:ring-dusk-500">
        <p className="font-semibold">Lihat refleksi pola →</p>
        <p className="text-sm">Membandingkan check-in terbarumu dengan polamu sendiri sebelumnya.</p>
      </Link>
      <div className="flex gap-2" role="group" aria-label="Filter jenis">
        {(["all", "checkin", "journal"] as const).map((k) => (
          <Button key={k} variant={kind === k ? "primary" : "quiet"} className="min-h-9 px-4 text-xs" onClick={() => setKind(k)} aria-pressed={kind === k}>
            {k === "all" ? "Semua" : k === "checkin" ? "Check-in" : "Jurnal"}
          </Button>
        ))}
      </div>
      {error && <ErrorBox message={error} onRetry={load} />}
      {!data && !error && <Loading />}
      {data?.items.length === 0 && <Empty title="Belum ada catatan">Mulai dengan check-in singkat kapan pun kamu mau.</Empty>}
      <ol className="space-y-3">
        {data?.items.map((it) => (
          <li key={it.id}>
            <Card className="p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">{it.kind === "checkin" ? "Check-in" : "Jurnal"}</p>
                <div className="flex items-center gap-1.5">
                  <Badge>{it.origin === "synthetic_seed" ? "Data sintetis" : "Diisi olehmu"}</Badge>
                  <span className="text-xs text-ink-500">{fmtDateTime(it.created_at)}</span>
                </div>
              </div>
              {it.checkin && <Bars c={it.checkin} />}
              {it.checkin?.note && <p className="mt-2 text-sm text-ink-700">“{it.checkin.note}”</p>}
              {it.journal_preview && <p className="mt-2 line-clamp-3 text-sm text-ink-700">{it.journal_preview}</p>}
              {it.kind === "checkin" && (
                <button onClick={() => removeCheckIn(it.id)} className="mt-2 text-xs font-semibold text-ink-500 underline">
                  Hapus
                </button>
              )}
              {it.kind === "journal" && (
                <Link href="/jurnal" className="mt-2 inline-block text-xs font-semibold text-sea-700 underline">
                  Buka di jurnal
                </Link>
              )}
            </Card>
          </li>
        ))}
      </ol>
      {data && data.total > data.items.length && (
        <p className="text-center text-xs text-ink-500">Menampilkan {data.items.length} dari {data.total} catatan terbaru.</p>
      )}
    </div>
  );
}
