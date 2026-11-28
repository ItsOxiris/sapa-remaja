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
  // Main action in the middle, like a "new post" button.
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
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Menu akun"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-sea-600 text-sm font-bold text-white ring-2 ring-white"
      >
        {me.display_name.charAt(0)}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-30 w-60 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-sand-200">
          <div className="border-b border-sand-200 px-4 py-3">
            <p className="text-sm font-semibold">{me.display_name}</p>
            <p className="text-xs text-ink-500">{me.org?.name} · usia {me.age_band}</p>
          </div>
          <Link role="menuitem" href="/privasi" className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-sand-50">
            <Icon name="shield" size={18} className="text-sea-600" /> Privasi & Persetujuan
          </Link>
          <Link role="menuitem" href="/refleksi" className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-sand-50">
            <Icon name="chart" size={18} className="text-sea-600" /> Refleksi pola
          </Link>
          <button role="menuitem" onClick={logout} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-ink-700 hover:bg-sand-50">
            <Icon name="logout" size={18} className="text-ink-500" /> Keluar
          </button>
        </div>
      )}
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <div className="min-h-screen pb-28">
      <header className="sticky top-0 z-20 border-b border-sand-200/70 bg-sand-50/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-xl items-center justify-between px-5 py-2.5">
          <Link href="/beranda" aria-label="Beranda">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/bantuan"
              className="flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold text-dusk-700 ring-1 ring-sand-200 hover:ring-dusk-500"
            >
              <Icon name="lifebuoy" size={18} /> Bantuan
            </Link>
            <AccountMenu />
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-xl px-5 pt-5">
        {children}
      </main>
      <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(env(safe-area-inset-bottom),12px)]">
        <ul className="mx-auto grid max-w-md grid-cols-5 items-end rounded-3xl bg-white/95 p-1.5 shadow-lg shadow-ink-900/10 ring-1 ring-sand-200 backdrop-blur">
          {NAV.map((n) => {
            const active = path === n.href || path.startsWith(n.href + "/");
            if ("primary" in n)
              return (
                <li key={n.href} className="flex justify-center">
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className="group -mt-8 flex flex-col items-center gap-1 pb-1 text-[11px] font-semibold text-ink-900"
                  >
                    <span
                      className={`flex h-14 w-14 items-center justify-center rounded-[20px] text-white shadow-lg shadow-sea-600/35 ring-4 ring-sand-50 transition-transform duration-200 group-hover:-translate-y-0.5 group-active:scale-95 ${
                        active ? "bg-ink-900" : "bg-sea-600"
                      }`}
                    >
                      <Icon name="plus" size={28} />
                    </span>
                    {n.label}
                  </Link>
                </li>
              );
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition-colors ${
                    active ? "bg-sea-50 text-sea-700" : "text-ink-500 hover:text-ink-700"
                  }`}
                >
                  <Icon name={n.icon} size={21} />
                  {n.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

export default function RemajaLayout({ children }: { children: ReactNode }) {
  return <SessionProvider roles={["adolescent"]}>{() => <Shell>{children}</Shell>}</SessionProvider>;
}
