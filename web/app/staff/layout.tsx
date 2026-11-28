"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui";
import { SessionProvider, useSession } from "@/lib/session";

function Shell({ children }: { children: ReactNode }) {
  const { me, logout } = useSession();
  return (
    <div className="sapa-staff-shell">
      <header className="sticky top-0 z-20 border-b border-white/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Link href="/staff" className="flex items-center gap-3">
            <Logo />
            <span className="hidden rounded-full bg-sea-50 px-2.5 py-0.5 text-xs font-semibold text-sea-700 sm:inline">
              Petugas
            </span>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-right sm:block">
              <span className="block font-semibold">{me.display_name}</span>
              <span className="block text-xs text-ink-500">
                {me.role === "pkpr" ? "Tim PKPR" : "Guru BK"} · {me.org?.name}
              </span>
            </span>
            <button onClick={logout} className="rounded-xl px-3 py-2 text-ink-500 hover:bg-sand-100">Keluar</button>
          </div>
        </div>
      </header>
      <div className="border-b border-dusk-100 bg-dusk-100/70">
        <p className="mx-auto max-w-5xl px-5 py-2 text-xs text-dusk-700" role="note">
          <strong>AI tidak mendiagnosis dan tidak membuat keputusan.</strong> Semua permintaan di sini dibuat sendiri oleh
          remaja. Tindak lanjut adalah tanggung jawab profesional. Setiap akses tercatat di audit.
        </p>
      </div>
      <main id="main" className="mx-auto max-w-5xl px-5 py-10 sapa-page-enter">{children}</main>
    </div>
  );
}

export default function StaffLayout({ children }: { children: ReactNode }) {
  return <SessionProvider roles={["counsellor", "pkpr"]}>{() => <Shell>{children}</Shell>}</SessionProvider>;
}
