"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ServiceBlocked } from "@/components/blocked";
import { DOMAIN_ICON, Icon } from "@/components/icons";
import { api } from "@/lib/api";
import { DOMAIN_COPY, fmtDate } from "@/lib/copy";
import { useSession } from "@/lib/session";
import { DOMAINS, type CheckIn } from "@/lib/types";

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 19) return "Selamat sore";
  return "Selamat malam";
}

function Waves() {
  return (
    <>
      <div className="pointer-events-none absolute -right-24 -top-24 h-44 w-44 rounded-full border-[20px] border-sun-500/90" aria-hidden />
      <div className="pointer-events-none absolute -bottom-16 -left-8 h-40 w-40 rounded-full bg-dusk-500/50 blur-2xl" aria-hidden />
    </>
  );
}

function TodayCard({ today, canCheckIn }: { today: CheckIn | null | undefined; canCheckIn: boolean }) {
  if (today === undefined) return <div className="h-52 animate-pulse rounded-[28px] bg-sand-200" aria-hidden />;
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-ink-900 p-6 text-white shadow-lift">
      <Waves />
      {today ? (
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sun-500 px-3 py-1 text-xs font-bold text-ink-900">
            <Icon name="check" size={14} /> Check-in hari ini tersimpan
          </span>
          <p className="mt-3 text-lg font-semibold leading-snug">Terima kasih sudah meluangkan waktu hari ini.</p>
          <ul className="mt-4 grid grid-cols-6 gap-1.5" aria-label="Jawaban hari ini">
            {DOMAINS.map((d) => (
              <li key={d} className="flex flex-col items-center gap-1 rounded-2xl bg-white/10 py-2.5" title={DOMAIN_COPY[d].label}>
                <Icon name={DOMAIN_ICON[d]} size={16} className="opacity-90" />
                <span className="text-sm font-bold">{today[d] ?? "–"}</span>
                <span className="sr-only">{DOMAIN_COPY[d].label}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between gap-2">
            <p className="text-xs text-white/70">Check-in berikutnya bisa besok. Tidak ada target harian.</p>
            <Link href="/check-in" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink-900">
              <Icon name="pencil" size={15} /> Ubah
            </Link>
          </div>
        </div>
      ) : (
        <div className="relative">
          <p className="text-sm font-semibold text-sun-500">Check-in singkat · sekitar 1 menit</p>
          <p className="mt-1 text-xl font-bold leading-snug">Enam pertanyaan ringan.<br />Boleh dilewati, boleh berhenti kapan saja.</p>
          <div className="mt-4 flex gap-1.5" aria-hidden>
            {DOMAINS.map((d) => (
              <span key={d} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15">
                <Icon name={DOMAIN_ICON[d]} size={16} />
              </span>
            ))}
          </div>
          {canCheckIn ? (
            <Link href="/check-in" className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-sun-500 px-6 text-sm font-bold text-ink-900 hover:brightness-95">
              Mulai check-in <Icon name="arrow" size={16} />
            </Link>
          ) : (
            <p className="mt-5 rounded-2xl bg-white/15 p-3 text-sm">Check-in belum tersedia untuk akunmu.</p>
          )}
        </div>
      )}
    </section>
  );
}

const TILES = [
  { href: "/refleksi", icon: "chart", title: "Refleksi pola", desc: "Dibandingkan dengan dirimu sendiri", tint: "bg-dusk-500 text-white" },
  { href: "/jurnal", icon: "book", title: "Jurnal", desc: "Pribadi, hanya untukmu", tint: "bg-sun-500 text-ink-900" },
  { href: "/riwayat", icon: "clock", title: "Riwayat", desc: "Semua catatanmu", tint: "bg-sea-600 text-white" },
  { href: "/privasi", icon: "shield", title: "Privasi", desc: "Persetujuan & datamu", tint: "bg-ink-900 text-sun-500" },
] as const;

export default function Beranda() {
  const { me } = useSession();
  const [today, setToday] = useState<CheckIn | null | undefined>(undefined);
  const [stats, setStats] = useState<{ checkins: number; journals: number; last_checkin_at: string | null } | null>(null);

  useEffect(() => {
    if (me.capabilities?.checkins) api.todayCheckIn().then((t) => setToday(t.checkin)).catch(() => setToday(null));
    else setToday(null);
    api.historyStats().then(setStats).catch(() => setStats(null));
  }, [me.capabilities?.checkins]);

  const first = me.display_name.split(" ")[0];
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-ink-500">{greeting()},</p>
        <h1 className="text-[30px] font-extrabold leading-tight tracking-tight">{first}</h1>
        {me.org && <p className="mt-0.5 text-sm text-ink-500">{me.org.name}</p>}
      </div>

      <ServiceBlocked me={me} />
      <TodayCard today={today} canCheckIn={!!me.capabilities?.checkins} />

      <div className="grid grid-cols-2 gap-3">
        {TILES.map((t) => (
          <Link key={t.href} href={t.href} className="group rounded-[24px] bg-white p-4 shadow-card ring-1 ring-sand-200/70 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift">
            <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${t.tint}`}>
              <Icon name={t.icon} size={20} />
            </span>
            <p className="mt-3 font-semibold">{t.title}</p>
            <p className="mt-0.5 text-xs text-ink-500">{t.desc}</p>
          </Link>
        ))}
      </div>

      {stats && (
        <p className="text-center text-xs text-ink-500">
          {stats.checkins} check-in · {stats.journals} jurnal
          {stats.last_checkin_at ? ` · terakhir ${fmtDate(stats.last_checkin_at)}` : ""}
        </p>
      )}

      <section className="flex items-start gap-4 rounded-[24px] bg-sun-100 p-5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink-900 text-sun-500">
          <Icon name="heart" size={22} />
        </span>
        <div>
          <p className="font-bold text-ink-900">Ingin ngobrol dengan seseorang?</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-700">
            Minta dukungan guru BK atau tim PKPR kapan pun. Kamu yang memilih apa yang dibagikan.
          </p>
          <Link href="/dukungan" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-sea-700 underline-offset-4 hover:underline">
            Cari dukungan <Icon name="arrow" size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
