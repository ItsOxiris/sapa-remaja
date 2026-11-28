"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/ui";
import { SessionProvider, useSession } from "@/lib/session";

const NAV = [
  { href: "/beranda", label: "Beranda", icon: "home" },
  { href: "/jurnal", label: "Jurnal", icon: "book" },
  { href: "/check-in", label: "Check-in", icon: "plus", primary: true },
  { href: "/riwayat", label: "Riwayat", icon: "clock" },
  { href: "/dukungan", label: "Dukungan", icon: "heart" },
] as const;

function AccountMenu() {
  const { me, logout } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="Menu akun"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-ink-900 text-sm font-bold text-white ring-4 ring-white shadow-sm transition hover:bg-sea-700">
        {me.display_name.charAt(0)}
      </button>
      {open && <div role="menu" className="absolute right-0 top-14 z-30 w-64 overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-xl">
        <div className="border-b border-sand-200 px-4 py-4"><p className="font-bold">{me.display_name}</p><p className="mt-1 text-xs text-ink-500">{me.org?.name} · usia {me.age_band}</p></div>
        <Link role="menuitem" href="/privasi" className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-sand-50"><Icon name="shield" size={18} className="text-sea-600" /> Privasi & Persetujuan</Link>
        <Link role="menuitem" href="/refleksi" className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-sand-50"><Icon name="chart" size={18} className="text-sea-600" /> Refleksi pola</Link>
        <button role="menuitem" onClick={logout} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-ink-700 hover:bg-sand-50"><Icon name="logout" size={18} className="text-ink-500" /> Keluar</button>
      </div>}
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <div className="min-h-screen pb-28 md:pb-12">
      <header className="sticky top-0 z-20 border-b border-sand-200/70 bg-white/80 backdrop-blur-xl">
        <div className="sapa-shell flex items-center justify-between py-3.5">
          <Link href="/beranda" aria-label="Beranda" className="rounded-xl"><Logo className="text-xl" /></Link>
          <div className="flex items-center gap-3">
            <Link href="/bantuan" className="inline-flex h-11 items-center gap-2 rounded-full border border-sand-200 bg-white px-4 text-sm font-semibold text-dusk-700 transition hover:border-dusk-500 hover:bg-dusk-100">
              <Icon name="lifebuoy" size={18} /><span className="hidden sm:inline">Bantuan</span>
            </Link>
            <AccountMenu />
          </div>
        </div>
      </header>
      <main id="main" className="sapa-shell pt-7 md:pt-10">{children}</main>
      <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(env(safe-area-inset-bottom),12px)] md:bottom-5 md:px-6 md:pb-0">
        <ul className="mx-auto grid max-w-xl grid-cols-5 items-end rounded-[26px] border border-sand-200/90 bg-white/95 p-2 shadow-[0_16px_50px_-24px_rgba(20,27,53,.35)] backdrop-blur-xl md:max-w-2xl">
          {NAV.map((n) => {
            const active = path === n.href || path.startsWith(n.href + "/");
            if ("primary" in n) return <li key={n.href} className="flex justify-center">
              <Link href={n.href} aria-current={active ? "page" : undefined} className="group -mt-7 flex flex-col items-center gap-1 pb-0.5 text-[11px] font-bold text-ink-900">
                <span className={`flex h-14 w-14 items-center justify-center rounded-[20px] text-white shadow-lg shadow-sea-600/25 ring-[5px] ring-white transition duration-200 group-hover:-translate-y-1 group-active:scale-95 ${active ? "bg-ink-900" : "bg-sapa"}`}><Icon name="plus" size={28} /></span>{n.label}
              </Link>
            </li>;
            return <li key={n.href}><Link href={n.href} aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] font-semibold transition-colors ${active ? "bg-sea-50 text-sea-700" : "text-ink-500 hover:bg-sand-50 hover:text-ink-700"}`}>
              <Icon name={n.icon} size={21} />{n.label}
            </Link></li>;
          })}
        </ul>
      </nav>
    </div>
  );
}

export default function RemajaLayout({ children }: { children: ReactNode }) {
  return <SessionProvider roles={["adolescent"]}>{() => <Shell>{children}</Shell>}</SessionProvider>;
}
