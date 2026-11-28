"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DemoRibbon, ErrorBox, Logo } from "@/components/ui";
import { api } from "@/lib/api";
import { homeFor } from "@/lib/session";

const GROUPS: { title: string; accounts: { id: string; name: string; desc: string }[] }[] = [
  {
    title: "Remaja",
    accounts: [
      { id: "siswa18", name: "Raka · 18–19 th", desc: "Persetujuan lengkap. Punya riwayat 10 minggu, jadi refleksi simulasi tersedia." },
      { id: "siswa16", name: "Nadia · 15–16 th", desc: "Wali sudah konfirmasi. Analisis AI dikunci oleh gerbang hukum untuk usia di bawah 18." },
      { id: "siswa17", name: "Dimas · 17 th", desc: "Konfirmasi wali masih menunggu, jadi pencatatan diblokir." },
      { id: "siswa19", name: "Sari · 18–19 th", desc: "Riwayat masih sedikit. Tren tidak dibuat dari data yang terlalu sedikit." },
    ],
  },
  {
    title: "Petugas",
    accounts: [
      { id: "konselor_a", name: "Konselor · Sekolah Mitra A", desc: "Hanya melihat permintaan ke BK sekolah A." },
      { id: "konselor_b", name: "Konselor · Sekolah Mitra B", desc: "Hanya melihat permintaan ke BK sekolah B." },
      { id: "pkpr", name: "Tim PKPR · Puskesmas Mitra", desc: "Hanya melihat permintaan ke PKPR dari wilayah kerjanya." },
    ],
  },
  { title: "Pengelola", accounts: [{ id: "admin", name: "Admin proyek", desc: "Konfigurasi, feature flag, audit. Tidak bisa membaca jurnal." }] },
];

export default function DemoSignIn() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function enter(id: string) {
    setBusy(id);
    setError(null);
    try {
      const me = await api.demoLogin(id);
      router.push(homeFor(me.role));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal masuk.");
      setBusy(null);
    }
  }

  return (
    <div className="wave-bg min-h-screen">
      <DemoRibbon />
      <main id="main" className="mx-auto max-w-xl px-5 pb-16 pt-8">
        <Link href="/" aria-label="Kembali ke halaman awal">
          <Logo />
        </Link>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">Pilih akun demo</h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-500">
          Semua akun di bawah ini fiktif (sintetis). Pada versi nyata, akun dibuat lewat undangan sekolah dan proses
          persetujuan yang sudah disahkan.
        </p>
        {error && (
          <div className="mt-4">
            <ErrorBox message={error} />
          </div>
        )}
        {GROUPS.map((g) => (
          <section key={g.title} className="mt-6" aria-labelledby={`g-${g.title}`}>
            <h2 id={`g-${g.title}`} className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-500">
              {g.title}
            </h2>
            <ul className="space-y-2">
              {g.accounts.map((a) => (
                <li key={a.id}>
                  <button
                    onClick={() => enter(a.id)}
                    disabled={busy !== null}
                    className="w-full rounded-2xl bg-white p-4 text-left ring-1 ring-sand-200 transition hover:ring-sea-500 disabled:opacity-60"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink-900">{a.name}</span>
                      <span className="rounded-full bg-sun-100 px-2 py-0.5 text-[10px] font-bold text-sun-800">DEMO</span>
                    </span>
                    <span className="mt-1 block text-sm text-ink-500">{busy === a.id ? "Masuk…" : a.desc}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
