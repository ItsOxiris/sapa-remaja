"use client";
import { Icon } from "@/components/icons";
import { Card, LinkButton, PageTitle } from "@/components/ui";

const FAQ = [
  ["Apakah SAPA bisa tahu aku depresi atau tidak?", "Tidak. SAPA hanya mencatat jawabanmu dan menunjukkan perubahan dibanding jawabanmu sendiri. Hanya profesional yang bisa menilai kesehatan mental."],
  ["Kalau aku tidak check-in seminggu, apa artinya?", "Tidak ada artinya. Check-in yang terlewat tidak pernah dianggap tanda apa pun."],
  ["Apakah aku perlu mengunggah foto?", "Tidak. Kamu tidak harus mengunggah foto untuk menggunakan SAPA."],
  ["Analisis otomatis bisa salah?", "Bisa. Kamu boleh mengabaikan atau mengoreksi saran yang muncul."],
  ["Siapa yang bisa membaca jurnalku?", "Hanya kamu. Petugas hanya melihat entri yang kamu pilih sendiri saat meminta dukungan."],
];

export default function Bantuan() {
  return (
    <div className="space-y-5">
      <PageTitle title="Bantuan" subtitle="Kamu tidak harus menghadapi semuanya sendiri." />

      <section className="relative overflow-hidden rounded-[28px] bg-ink-900 p-6 text-white shadow-lift">
        <div className="pointer-events-none absolute -right-20 -top-20 h-36 w-36 rounded-full border-[18px] border-sun-500/90" aria-hidden />
        <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-sun-500 text-ink-900">
          <Icon name="lifebuoy" size={22} />
        </span>
        <p className="relative mt-4 text-lg font-bold leading-snug">Kalau kamu merasa tidak aman sekarang</p>
        <ul className="relative mt-3 space-y-2 text-sm text-white/85">
          <li className="flex gap-2"><Icon name="check" size={18} className="shrink-0 text-sun-500" /> Segera temui orang dewasa yang kamu percaya di dekatmu: keluarga, guru, atau tetangga.</li>
          <li className="flex gap-2"><Icon name="check" size={18} className="shrink-0 text-sun-500" /> Datangi guru BK di sekolah atau Puskesmas terdekat.</li>
          <li className="flex gap-2"><Icon name="check" size={18} className="shrink-0 text-sun-500" /> Jangan sendirian. Minta seseorang menemanimu.</li>
        </ul>
        <p className="relative mt-4 text-xs text-white/60">
          SAPA bukan layanan darurat dan tidak memantau isi catatanmu. Tidak ada yang otomatis diberi tahu ketika kamu menulis sesuatu.
        </p>
      </section>

      <Card>
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sea-600 text-white"><Icon name="heart" size={22} /></span>
          <div>
            <p className="font-bold">Bicara dengan guru BK atau tim PKPR</p>
            <p className="mt-1 text-sm text-ink-500">Kirim permintaan dukungan kapan pun. Kamu yang memilih apa yang dibagikan.</p>
            <LinkButton href="/dukungan" className="mt-3">Cari dukungan</LinkButton>
          </div>
        </div>
      </Card>

      <Card>
        <p className="font-bold">Pertanyaan umum</p>
        <div className="mt-2 divide-y divide-sand-200">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-3">
              <summary className="flex list-none items-center justify-between gap-3 text-sm font-semibold">
                {q}
                <Icon name="plus" size={18} className="shrink-0 text-ink-500 transition-transform group-open:rotate-45" />
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{a}</p>
            </details>
          ))}
        </div>
      </Card>
    </div>
  );
}
