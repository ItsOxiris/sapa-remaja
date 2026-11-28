import Link from "next/link";
import { DemoRibbon, Logo } from "@/components/ui";

const POINTS = [
  {
    t: "Catat, lalu lihat polamu sendiri",
    d: "Check-in singkat tentang tidur, suasana hati, energi, konsentrasi, minat, dan rasa terhubung. Yang dibandingkan hanya kamu dengan dirimu sendiri, tidak dengan teman.",
  },
  {
    t: "Jurnal pribadi",
    d: "Isinya tidak dibagikan ke konselor, Puskesmas, sekolah, atau orang tua, kecuali kamu sendiri memilih entri tertentu untuk dibagikan.",
  },
  {
    t: "Minta dukungan kapan pun kamu mau",
    d: "Kamu yang memutuskan kapan meminta bantuan dan data apa yang dibagikan. Petugas yang menentukan tindak lanjutnya. AI tidak pernah merujukmu otomatis.",
  },
];

export default function Welcome() {
  return (
    <div className="wave-bg min-h-screen">
      <DemoRibbon />
      <main id="main" className="mx-auto flex max-w-xl flex-col px-5 pb-16 pt-10">
        <Logo className="text-lg" />
        <h1 className="mt-8 text-3xl font-bold leading-tight tracking-tight text-ink-900 sm:text-4xl">
          Ruang tenang untuk mengenali perubahan dirimu sendiri.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-700">
          SAPA membantu kamu mencatat hal-hal yang kamu rasakan dari waktu ke waktu.{" "}
          <strong>Ini bukan tes atau diagnosis</strong>, dan bukan layanan darurat.
        </p>

        <ul className="mt-8 space-y-4">
          {POINTS.map((p, i) => (
            <li key={p.t} className="flex gap-4 rounded-3xl bg-white/80 p-4 ring-1 ring-sand-200">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sea-100 text-sm font-bold text-sea-700" aria-hidden>
                {i + 1}
              </span>
              <div>
                <p className="font-semibold text-ink-900">{p.t}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-500">{p.d}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-6 rounded-2xl bg-dusk-100 p-4 text-sm leading-relaxed text-dusk-700">
          <p className="font-semibold">Untuk siapa?</p>
          Remaja usia 15–19 tahun di sekolah mitra, serta guru BK dan tim PKPR Puskesmas. Untuk usia di bawah 18 tahun,
          dibutuhkan persetujuan orang tua/wali, dan analisis otomatis tetap dimatikan sampai ada kajian hukum.
        </div>

        <Link
          href="/masuk"
          className="mt-8 inline-flex min-h-12 items-center justify-center rounded-2xl bg-sea-600 px-6 text-base font-semibold text-white hover:bg-sea-700"
        >
          Masuk ke demo
        </Link>
        <p className="mt-3 text-center text-xs text-ink-500">
          Prototype tim PKSMW · STACK 2026 · hanya menggunakan data sintetis
        </p>
      </main>
    </div>
  );
}
