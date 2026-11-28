import Link from "next/link";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/ui";

const POINTS = [
  { icon: "chart", t: "Kenali polamu sendiri", d: "Check-in singkat tentang tidur, suasana hati, energi, konsentrasi, minat, dan rasa terhubung. Yang dibandingkan hanya kamu dengan dirimu sendiri.", tint: "bg-sun-100 text-sun-800" },
  { icon: "book", t: "Jurnal yang benar-benar pribadi", d: "Isinya tidak dibagikan ke konselor, Puskesmas, sekolah, atau orang tua, kecuali kamu sendiri memilih entri tertentu.", tint: "bg-dusk-100 text-dusk-700" },
  { icon: "heart", t: "Dukungan saat kamu siap", d: "Kamu yang memutuskan kapan minta bantuan dan apa yang dibagikan. Guru BK atau tim PKPR yang menindaklanjuti, bukan AI.", tint: "bg-sea-50 text-sea-700" },
] as const;

export default function Welcome() {
  return <div className="brand-bg min-h-screen overflow-hidden">
    <main id="main" className="sapa-shell max-w-6xl pb-16 pt-6 md:pt-9">
      <header className="flex items-center justify-between"><Logo className="text-2xl" /><Link href="/masuk" className="inline-flex h-11 items-center rounded-full border border-sand-300 bg-white/80 px-6 text-sm font-bold text-ink-900 transition hover:border-sea-500 hover:bg-white">Masuk</Link></header>
      <section className="relative mt-8 grid overflow-hidden rounded-[34px] bg-ink-900 text-white shadow-lift md:mt-12 md:min-h-[520px] md:grid-cols-[1.15fr_.85fr]">
        <div className="pointer-events-none absolute -right-28 -top-36 h-[430px] w-[430px] rounded-full border-[48px] border-sun-500/80" aria-hidden />
        <div className="pointer-events-none absolute -bottom-32 left-[38%] h-80 w-80 rounded-full bg-dusk-500/30 blur-3xl" aria-hidden />
        <div className="relative z-10 flex flex-col items-start p-7 md:justify-center md:p-14">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-bold tracking-wide text-sun-500 ring-1 ring-white/10"><Icon name="sparkle" size={15} /> RUANG AMAN UNTUK REMAJA 15–19 TAHUN</p>
          <h1 className="mt-7 max-w-2xl text-[clamp(2.5rem,6vw,4.7rem)] font-extrabold leading-[1.02] tracking-[-.06em]">Ruang tenang untuk <span className="text-sun-500">mengenali dirimu.</span></h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-white/75 md:text-lg">Catat apa yang kamu rasakan, kenali perubahan dari waktu ke waktu, dan terhubung dengan guru BK atau Puskesmas saat kamu siap. Bukan tes, bukan diagnosis.</p>
          <Link href="/masuk" className="mt-8 inline-flex min-h-14 items-center gap-3 rounded-full bg-sapa-soft px-7 text-base font-extrabold text-ink-900 shadow-lg shadow-sea-500/20 transition hover:-translate-y-0.5 hover:brightness-105">Mulai sekarang <Icon name="arrow" size={19} /></Link>
          <p className="mt-4 text-xs text-white/50">Tidak perlu sempurna. Mulai dari yang kamu rasakan hari ini.</p>
        </div>
        <div className="relative hidden items-center justify-center p-10 md:flex">
          <div className="relative w-full max-w-[360px] rounded-[30px] border border-white/15 bg-white/[.07] p-6 shadow-2xl backdrop-blur-sm">
            <div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-[.18em] text-white/60">Ruang refleksi</span><span className="h-2.5 w-2.5 rounded-full bg-[#59BBD4] shadow-[0_0_18px_#59BBD4]" /></div>
            <p className="mt-8 text-2xl font-bold leading-snug">Pelan-pelan juga tetap sebuah kemajuan.</p>
            <div className="mt-8 space-y-4">
              {["Tidur", "Suasana hati", "Energi"].map((label, i) => <div key={label}><div className="mb-2 flex justify-between text-xs text-white/65"><span>{label}</span><span>{["Sedang mengenali", "Hari ini", "Pelan-pelan"][i]}</span></div><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-sapa-soft" style={{width:["72%","54%","64%"][i]}} /></div></div>)}
            </div>
            <div className="mt-8 rounded-2xl bg-white/10 p-4"><p className="text-sm leading-relaxed text-white/80">“Kamu tidak harus punya semua jawabannya sekarang.”</p></div>
            <div className="absolute -bottom-6 -left-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-sun-500 text-ink-900 shadow-xl"><Icon name="heart" size={28} /></div>
          </div>
        </div>
      </section>
      <section className="mt-12 md:mt-16">
        <div className="mb-6 max-w-xl"><p className="sapa-eyebrow">Dibuat untuk ruang yang lebih aman</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink-900 md:text-4xl">Kenali diri, dengan caramu sendiri.</h2><p className="mt-3 leading-7 text-ink-500">Tidak ada perbandingan dengan orang lain. Kamu yang menentukan apa yang ingin dicatat dan kapan ingin mencari dukungan.</p></div>
        <ul className="grid gap-4 md:grid-cols-3">{POINTS.map((p,i)=><li key={p.t} className="sapa-surface sapa-hover rounded-[28px] p-6 md:p-7"><span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${p.tint}`}><Icon name={p.icon} size={23}/></span><p className="mt-6 text-lg font-extrabold tracking-tight text-ink-900">{p.t}</p><p className="mt-2 text-sm leading-7 text-ink-500">{p.d}</p><span className="mt-6 block text-xs font-bold tracking-widest text-sea-600">0{i+1} / SAPA</span></li>)}</ul>
      </section>
      <section className="mt-8 grid gap-3 rounded-[28px] border border-sand-200 bg-white/65 p-5 sm:grid-cols-3 md:p-7">
        {[["shield","Privat secara bawaan"],["users","Bersama BK & Puskesmas"],["lock","Data tidak dijual"]].map(([icon,label])=><div key={label} className="flex items-center gap-3 rounded-2xl p-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sea-50 text-sea-700"><Icon name={icon as "shield"} size={20}/></span><span className="text-sm font-bold text-ink-700">{label}</span></div>)}
      </section>
      <footer className="mt-10 text-center text-xs leading-6 text-ink-500">SAPA bukan layanan darurat. Untuk pengguna di bawah 18 tahun dibutuhkan persetujuan orang tua/wali.<br/>SAPA Remaja · Tim PKSMW</footer>
    </main>
  </div>;
}
