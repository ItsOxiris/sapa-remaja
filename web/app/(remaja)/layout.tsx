"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { DemoRibbon, Logo } from "@/components/ui";
import { SessionProvider, useSession } from "@/lib/session";

const NAV = [
  { href: "/beranda", label: "Beranda", icon: "M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" },
  { href: "/check-in", label: "Check-in", icon: "M12 3v18M3 12h18" },
  { href: "/jurnal", label: "Jurnal", icon: "M5 4h11l3 3v13H5zM8 9h8M8 13h8M8 17h5" },
  { href: "/riwayat", label: "Riwayat", icon: "M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z" },
  { href: "/dukungan", label: "Dukungan", icon: "M12 21s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.5-7 10-7 10z" },
];

function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { me, logout } = useSession();
  return (
    <div className="min-h-screen pb-24">
      <DemoRibbon />
      <header className="sticky top-0 z-20 border-b border-sand-200 bg-sand-50/90 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between px-5 py-3">
          <Link href="/beranda" aria-label="Beranda">
            <Logo />
          </Link>
          <nav className="flex items-center gap-1 text-sm" aria-label="Menu akun">
            <Link href="/bantuan" className="rounded-xl px-3 py-2 font-semibold text-sea-700 hover:bg-sea-50">
              Bantuan
            </Link>
            <Link href="/privasi" className="rounded-xl px-3 py-2 text-ink-700 hover:bg-sand-100">
              Privasi
            </Link>
            <button onClick={logout} className="rounded-xl px-3 py-2 text-ink-500 hover:bg-sand-100">
              Keluar
            </button>
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-xl px-5 pt-6">
        {children}
      </main>
      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-sand-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-5">
          {NAV.map((n) => {
            const active = path === n.href || path.startsWith(n.href + "/");
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${active ? "text-sea-700" : "text-ink-500"}`}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={n.icon} />
                  </svg>
                  {n.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <span className="sr-only">Masuk sebagai {me.display_name}</span>
    </div>
  );
}

export default function RemajaLayout({ children }: { children: ReactNode }) {
  return <SessionProvider roles={["adolescent"]}>{() => <Shell>{children}</Shell>}</SessionProvider>;
}
