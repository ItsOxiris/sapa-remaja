import Link from "next/link";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/ui";

const POINTS = [
  {
    icon: "chart",
    t: "Kenali polamu sendiri",
    d: "Check-in singkat tentang tidur, suasana hati, energi, konsentrasi, minat, dan rasa terhubung. Yang dibandingkan hanya kamu dengan dirimu sendiri, tidak dengan teman.",
    tint: "bg-sun-500 text-ink-900",
  },
  {
    icon: "book",
    t: "Jurnal yang benar-benar pribadi",
    d: "Isinya tidak dibagikan ke konselor, Puskesmas, sekolah, atau orang tua, kecuali kamu sendiri memilih entri tertentu.",
    tint: "bg-dusk-500 text-white",
  },
  {
    icon: "heart",
    t: "Dukungan saat kamu siap",
    d: "Kamu yang memutuskan kapan minta bantuan dan apa yang dibagikan. Guru BK atau tim PKPR yang menindaklanjuti, bukan AI.",
    tint: "bg-sea-600 text-white",
  },
] as const;

export default function Welcome() {
  return (
    <div className="brand-bg min-h-screen">
      <main id="main" className="mx-auto flex max-w-xl flex-col px-5 pb-14 pt-8">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/masuk" className="rounded-full px-4 py-2 text-sm font-semibold text-ink-900 ring-1 ring-sand-300 hover:bg-white">
            Masuk
          </Link>
        </div>

        <section className="relative mt-8 overflow-hidden rounded-[32px] bg-ink-900 p-7 text-white shadow-lift">
          <div className="pointer-events-none absolute -right-28 -top-28 h-56 w-56 rounded-full border-[26px] border-sun-500/90" aria-hidden />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-dusk-500/50 blur-2xl" aria-hidden />
          <p className="relative inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-sun-500">
            <Icon name="sparkle" size={14} /> Untuk remaja 15–19 tahun
          </p>
          <h1 className="relative mt-5 text-[34px] font-extrabold leading-[1.1] tracking-tight">
            Ruang tenang untuk mengenali <span className="text-sun-500">perubahan dirimu</span>.
          </h1>
          <p className="relative mt-4 max-w-sm text-[15px] leading-relaxed text-white/80">
            SAPA membantu kamu mencatat apa yang kamu rasakan dari waktu ke waktu dan terhubung dengan guru BK atau
            Puskesmas saat kamu mau. Bukan tes, bukan diagnosis.
          </p>
          <Link href="/masuk" className="relative mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-sapa-soft px-6 text-[15px] font-bold text-ink-900 shadow-lg shadow-sea-500/30 hover:brightness-105">
            Mulai sekarang <Icon name="arrow" size={18} />
          </Link>
        </section>

        <ul className="mt-6 space-y-3">
          {POINTS.map((p) => (
            <li key={p.t} className="flex gap-4 rounded-[24px] bg-white p-5 shadow-card ring-1 ring-sand-200/70">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${p.tint}`}>
                <Icon name={p.icon} size={22} />
              </span>
              <div>
                <p className="font-bold text-ink-900">{p.t}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-500">{p.d}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          {[
            ["shield", "Privat secara bawaan"],
            ["users", "Bersama BK & Puskesmas"],
            ["lock", "Data tidak dijual"],
          ].map(([i, t]) => (
            <div key={t} className="rounded-[20px] bg-white/70 p-3 ring-1 ring-sand-200">
              <Icon name={i as "shield"} size={20} className="mx-auto text-sea-600" />
              <p className="mt-1.5 text-[11px] font-semibold leading-tight text-ink-700">{t}</p>
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-xs leading-relaxed text-ink-500">
          SAPA bukan layanan darurat. Untuk pengguna di bawah 18 tahun dibutuhkan persetujuan orang tua/wali.
          <br />SAPA Remaja · Tim PKSMW
        </p>
      </main>
    </div>
  );
}
