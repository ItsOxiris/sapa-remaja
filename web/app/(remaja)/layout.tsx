"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/ui";
import { SessionProvider, useSession } from "@/lib/session";

const NAV = [
  { href: "/beranda", label: "Beranda", icon: "home" },
  { href: "/dukungan", label: "Dukungan", icon: "heart" },
  { href: "/check-in", label: "Check-in", icon: "plus", primary: true },
  { href: "/jurnal", label: "Jurnal", icon: "book" },
  { href: "/riwayat", label: "Perjalanan", icon: "chart" },
] as const;

type Theme = "lavender" | "ocean" | "dusk";
const THEMES: {id:Theme;label:string;color:string}[]=[{id:"lavender",label:"Lavender",color:"#c8baf3"},{id:"ocean",label:"Ocean",color:"#a9d9ef"},{id:"dusk",label:"Dusk",color:"#efc4db"}];
function AccountMenu({theme,onTheme}:{theme:Theme;onTheme:(t:Theme)=>void}) {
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
        className="flex h-11 w-11 items-center justify-center rounded-full bg-[#20283b] text-sm font-bold text-white transition hover:bg-[#38435d]">
        {me.display_name.charAt(0)}
      </button>
      {open && <div role="menu" className="absolute right-0 top-14 z-30 w-64 overflow-hidden rounded-[24px] border border-white bg-white/95 shadow-xl">
        <div className="border-b border-sand-200 px-4 py-4"><p className="font-bold">{me.display_name}</p><p className="mt-1 text-xs text-ink-500">{me.org?.name} · usia {me.age_band}</p></div>
        <Link role="menuitem" href="/privasi" className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-sand-50"><Icon name="shield" size={18} className="text-sea-600" /> Privasi & Persetujuan</Link>
        <Link role="menuitem" href="/refleksi" className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-sand-50"><Icon name="chart" size={18} className="text-sea-600" /> Refleksi pola</Link>
        <div className="border-t border-sand-200 px-4 py-3"><p className="mb-2 text-xs font-semibold text-ink-500">Suasana tampilan</p><div role="group" aria-label="Tema warna" className="flex gap-2">{THEMES.map(t=><button key={t.id} aria-pressed={theme===t.id} onClick={()=>onTheme(t.id)} className="flex flex-1 flex-col items-center gap-1 rounded-xl p-1 text-xs"><span style={{background:t.color}} className={`h-7 w-7 rounded-full ${theme===t.id?"ring-2 ring-sea-700 ring-offset-2":""}`}/>{t.label}</button>)}</div></div><button role="menuitem" onClick={logout} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-ink-700 hover:bg-sand-50"><Icon name="logout" size={18} className="text-ink-500" /> Keluar</button>
      </div>}
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [theme,setTheme]=useState<Theme>("lavender");
  useEffect(()=>{try{const t=localStorage.getItem("sapa-display-theme");if(t==="ocean"||t==="dusk"||t==="lavender")setTheme(t);}catch{}},[]);
  function selectTheme(t:Theme){setTheme(t);try{localStorage.setItem("sapa-display-theme",t);}catch{}}
  const activeIndex=NAV.findIndex(n=>path===n.href||path.startsWith(n.href+"/")||(n.href==="/riwayat"&&path==="/refleksi"));
  return (
    <div className="sapa-premium-shell" data-theme={theme}>
      <header className="sapa-topbar sticky top-0 z-20 backdrop-blur-xl">
        <div className="sapa-editorial flex items-center justify-between py-3.5">
          <Link href="/beranda" aria-label="Beranda" className="sapa-header-brand rounded-xl"><Logo className="text-xl" /></Link>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link href="/bantuan" aria-label="Bantuan" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-3 text-sm font-semibold text-sea-900 shadow-[0_2px_10px_-4px_#5a52984d] ring-1 ring-[#e4defa] transition hover:bg-[#f4f1ff]">
              <Icon name="lifebuoy" size={18} /><span className="hidden sm:inline">Bantuan</span>
            </Link>
            <Link href="/kalender" aria-label="Kalender" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-3 text-sm font-semibold text-sea-900 shadow-[0_2px_10px_-4px_#5a52984d] ring-1 ring-[#e4defa] transition hover:bg-[#f4f1ff]"><Icon name="calendar" size={18}/><span className="hidden sm:inline">Kalender</span></Link>
            <AccountMenu theme={theme} onTheme={selectTheme} />
          </div>
        </div>
      </header>
      <main id="main" className="sapa-editorial pt-8 md:pt-12"><div key={path} className="sapa-page-enter">{children}</div></main>
      <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(env(safe-area-inset-bottom),8px)] md:bottom-5 md:px-6 md:pb-0">
        <ul className="sapa-nav-dock mx-auto grid max-w-xl grid-cols-5 items-end rounded-[32px] border border-white/90 bg-white/90 p-2 shadow-[0_12px_44px_-12px_rgba(50,37,100,.3)] backdrop-blur-xl md:max-w-2xl">
          <li aria-hidden className="sapa-nav-indicator" style={{transform:`translateX(${Math.max(activeIndex,0)*100}%)`,opacity:activeIndex<0||activeIndex===2?0:1}}/>{NAV.map((n) => {
            const active = path === n.href || path.startsWith(n.href + "/") || (n.href === "/riwayat" && path === "/refleksi");
            if ("primary" in n) return <li key={n.href} className="flex justify-center">
              <Link href={n.href} aria-current={active ? "page" : undefined} className="group -mt-7 flex flex-col items-center gap-1 pb-0.5 text-[11px] font-bold text-ink-900">
                <span className={`flex h-14 w-14 items-center justify-center rounded-[20px] text-white shadow-lg shadow-sea-600/25 ring-[5px] ring-white transition duration-200 group-hover:-translate-y-1 group-active:scale-95 ${active ? "bg-ink-900" : "bg-sapa"}`}><Icon name="plus" size={28} /></span>{n.label}
              </Link>
            </li>;
            return <li key={n.href}><Link href={n.href} aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] font-semibold transition-colors ${active ? "text-sea-700" : "text-ink-500 hover:bg-sand-50 hover:text-ink-700"}`}>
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
