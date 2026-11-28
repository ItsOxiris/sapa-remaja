"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ServiceBlocked } from "@/components/blocked";
import { Badge, Card, LinkButton } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtDate } from "@/lib/copy";
import { useSession } from "@/lib/session";

export default function Beranda() {
  const { me } = useSession();
  const [stats, setStats] = useState<{ checkins: number; journals: number; last_checkin_at: string | null } | null>(null);

  useEffect(() => {
    api.historyStats().then(setStats).catch(() => setStats(null));
  }, []);

  const first = me.display_name.split(" ")[0];
  const caps = me.capabilities;
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-ink-500">Hai, {first} 👋</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Mau mencatat apa hari ini?</h1>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge tone="sun">Akun DEMO</Badge>
          {me.age_band && <Badge>Usia {me.age_band}</Badge>}
          {me.org && <Badge tone="sea">{me.org.name}</Badge>}
        </div>
      </div>

      <ServiceBlocked me={me} />

      <Card className="bg-gradient-to-br from-sea-600 to-sea-700 text-white ring-0">
        <p className="text-sm text-sea-100">Check-in singkat · sekitar 1 menit</p>
        <p className="mt-1 text-lg font-semibold leading-snug">
          Enam pertanyaan ringan. Boleh dilewati, boleh berhenti kapan saja.
        </p>
        <p className="mt-2 text-sm text-sea-100">
          {stats?.last_checkin_at ? `Terakhir: ${fmtDate(stats.last_checkin_at)}` : "Belum ada check-in."} Tidak ada
          target harian. Kalau terlewat juga tidak apa-apa.
        </p>
        {caps?.checkins ? (
          <Link
            href="/check-in"
            className="mt-4 inline-flex min-h-11 items-center rounded-2xl bg-white px-5 text-sm font-semibold text-sea-700 hover:bg-sea-50"
          >
            Mulai check-in
          </Link>
        ) : (
          <p className="mt-4 rounded-xl bg-white/15 p-3 text-sm">Check-in belum tersedia untuk akunmu.</p>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/jurnal" className="rounded-3xl bg-white p-4 ring-1 ring-sand-200 hover:ring-sea-200">
          <p className="font-semibold">Jurnal</p>
          <p className="mt-1 text-xs text-ink-500">Pribadi. {stats ? `${stats.journals} entri` : ""}</p>
        </Link>
        <Link href="/refleksi" className="rounded-3xl bg-white p-4 ring-1 ring-sand-200 hover:ring-sea-200">
          <p className="font-semibold">Refleksi pola</p>
          <p className="mt-1 text-xs text-ink-500">Dibandingkan dengan dirimu sendiri</p>
        </Link>
        <Link href="/riwayat" className="rounded-3xl bg-white p-4 ring-1 ring-sand-200 hover:ring-sea-200">
          <p className="font-semibold">Riwayat</p>
          <p className="mt-1 text-xs text-ink-500">{stats ? `${stats.checkins} check-in` : "Catatanmu"}</p>
        </Link>
        <Link href="/privasi" className="rounded-3xl bg-white p-4 ring-1 ring-sand-200 hover:ring-sea-200">
          <p className="font-semibold">Privasi</p>
          <p className="mt-1 text-xs text-ink-500">Atur persetujuan & data</p>
        </Link>
      </div>

      <Card className="bg-dusk-100 ring-0">
        <p className="font-semibold text-dusk-700">Ingin ngobrol dengan seseorang?</p>
        <p className="mt-1 text-sm text-dusk-700">
          Kamu bisa meminta dukungan dari guru BK atau tim PKPR Puskesmas kapan pun. Kamu sendiri yang memilih apa
          yang dibagikan.
        </p>
        <LinkButton href="/dukungan" variant="secondary" className="mt-3">
          Cari dukungan
        </LinkButton>
      </Card>
    </div>
  );
}
