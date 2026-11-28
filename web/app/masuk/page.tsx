"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { Button, ErrorBox, Logo } from "@/components/ui";
import { api } from "@/lib/api";
import { homeFor } from "@/lib/session";

const ACCOUNTS: { id: string; name: string; desc: string; group: "Siswa" | "Petugas" | "Pengelola" }[] = [
  { id: "siswa18", name: "Raka Pratama", desc: "Siswa · 18 th · SMA Mitra 1", group: "Siswa" },
  { id: "siswa16", name: "Nadia Putri", desc: "Siswa · 16 th · SMA Mitra 1", group: "Siswa" },
  { id: "siswa17", name: "Dimas Aditya", desc: "Siswa · 17 th · menunggu konfirmasi wali", group: "Siswa" },
  { id: "siswa19", name: "Sari Lestari", desc: "Siswa · 19 th · SMA Mitra 2", group: "Siswa" },
  { id: "konselor_a", name: "Bu Rina Wulandari", desc: "Guru BK · SMA Mitra 1", group: "Petugas" },
  { id: "konselor_b", name: "Pak Hendra Saputra", desc: "Guru BK · SMA Mitra 2", group: "Petugas" },
  { id: "pkpr", name: "Tim PKPR", desc: "Puskesmas Mitra Bandung", group: "Petugas" },
  { id: "admin", name: "Admin SAPA", desc: "Pengelola sistem", group: "Pengelola" },
];

export default function SignIn() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function enter(id: string) {
    setBusy(id);
    setError(null);
    try {
      const me = await api.demoLogin(id.trim().toLowerCase());
      router.push(homeFor(me.role));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal masuk.");
      setBusy(null);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (username.trim()) void enter(username);
  }

  return (
    <div className="sapa-login">
      <main id="main" className="mx-auto max-w-5xl px-5 pb-14 pt-8 md:pt-16">
        <Link href="/" aria-label="Kembali ke halaman awal">
          <Logo />
        </Link>
        <div className="mt-8 grid items-start gap-6 md:grid-cols-2"><section className="sapa-login-art sapa-login-enter rounded-[36px] p-7 text-ink-900 md:min-h-[400px] md:p-10"><p className="text-xs font-bold uppercase tracking-widest text-sea-900">Ruang untuk dirimu</p><h1 className="mt-16 text-4xl font-semibold leading-tight tracking-tight md:text-5xl">Setiap hari punya ceritanya.</h1><p className="mt-4 max-w-sm text-sm leading-7 text-ink-700">Kenali perasaanmu, tulis ceritamu, dan cari dukungan saat kamu menginginkannya.</p></section><div className="sapa-login-enter-late rounded-[32px] bg-white/85 p-6 shadow-lift ring-1 ring-sand-200/70 md:p-8">
          <h2 className="text-2xl font-extrabold tracking-tight">Masuk ke SAPA</h2>
          <p className="mt-1 text-sm text-ink-500">Gunakan akun yang diberikan sekolah atau Puskesmas-mu.</p>
          <form onSubmit={submit} className="mt-5 space-y-3">
            <div>
              <label htmlFor="username" className="text-sm font-semibold">Nama pengguna</label>
              <input id="username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username"
                className="mt-1.5 w-full rounded-2xl border border-sand-300 bg-sand-50 px-4 py-3 text-sm focus:border-sea-600 focus:bg-white"
                placeholder="mis. siswa18" />
            </div>
            <Button type="submit" className="w-full" disabled={!username.trim() || busy !== null}>
              {busy && busy === username ? "Masuk…" : "Masuk"}
            </Button>
          </form>
          {error && <div className="mt-3"><ErrorBox message={error} /></div>}
        </div>

        </div><details className="sapa-login-enter-late mt-8 rounded-[28px] bg-white/65 p-5 ring-1 ring-sand-200"><summary className="cursor-pointer font-bold text-sea-900">Pilih akun contoh</summary><section className="mt-4" aria-labelledby="quick">
          <h2 id="quick" className="px-1 text-xs font-bold uppercase tracking-wider text-ink-500">Akun contoh · data sintetis</h2>
          {(["Siswa", "Petugas", "Pengelola"] as const).map((g) => (
            <ul key={g} className="mt-2 divide-y divide-sand-200 overflow-hidden rounded-[24px] bg-white shadow-card ring-1 ring-sand-200/70">
              {ACCOUNTS.filter((a) => a.group === g).map((a) => (
                <li key={a.id}>
                  <button onClick={() => enter(a.id)} disabled={busy !== null}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-sand-50 disabled:opacity-60">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      g === "Siswa" ? "bg-sun-500 text-ink-900" : g === "Petugas" ? "bg-dusk-500 text-white" : "bg-ink-900 text-white"}`}>
                      {a.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink-900">{a.name}</span>
                      <span className="block truncate text-xs text-ink-500">{busy === a.id ? "Masuk…" : a.desc}</span>
                    </span>
                    <Icon name="arrow" size={18} className="text-ink-500" />
                  </button>
                </li>
              ))}
            </ul>
          ))}
        </section></details>
      </main>
    </div>
  );
}
