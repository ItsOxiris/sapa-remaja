import Link from "next/link";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/ui";

const ITEMS = [
 { n:"01", icon:"sun", title:"Check-in", text:"Luangkan satu menit untuk mencatat bagaimana harimu berjalan." },
 { n:"02", icon:"book", title:"Jurnal pribadi", text:"Tulis apa pun yang sedang memenuhi pikiran. Tidak harus rapi." },
 { n:"03", icon:"heart", title:"Dukungan", text:"Temukan orang yang bisa menemanimu ketika kamu membutuhkannya." },
] as const;

const VALUES = [["Privasi","Jurnal hanya bisa dibaca olehmu."],["Pilihan","Kamu menentukan apa yang ingin dibagikan."],["Pendampingan","Dukungan dari manusia, bukan diagnosis otomatis."]];

export default function Welcome() {
 return <div className="sapa-landing min-h-screen text-[#141b35]">
  <main id="main" className="sapa-editorial pb-14">
   <header className="flex h-[76px] items-center justify-between">
    <Logo className="text-xl"/>
    <Link href="/masuk" className="inline-flex h-11 items-center rounded-full bg-white/80 px-5 text-sm font-semibold text-[#141b35] shadow-card ring-1 ring-white transition hover:bg-white">Masuk</Link>
   </header>
   <section className="grid gap-10 py-12 md:grid-cols-[1.25fr_.75fr] md:items-end md:py-20">
    <div>
     <p className="sapa-eyebrow">SAPA Remaja · ruang untuk dirimu</p>
     <h1 className="mt-5 max-w-3xl text-[clamp(2.9rem,7.5vw,6rem)] font-extrabold leading-[1] tracking-[-.05em]">Tidak apa-apa untuk <span className="sapa-landing-accent">berhenti</span> sebentar.</h1>
    </div>
    <div className="max-w-sm md:pb-2">
     <p className="text-[15px] leading-7 text-[#4f5870]">Tempat sederhana untuk mengenali perasaan, mencatat hal-hal kecil, dan mencari dukungan saat kamu siap. Tidak ada penilaian. Tidak perlu berpura-pura baik-baik saja.</p>
     <Link href="/masuk" className="sapa-primary mt-7 inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold">Mulai dari sini <Icon name="arrow" size={17}/></Link>
     <p className="mt-3 text-xs text-[#6b7287]">Untuk remaja usia 15–19 tahun.</p>
    </div>
   </section>
   <section className="py-8 md:py-12">
    <p className="sapa-eyebrow">Bagaimana SAPA membantu</p>
    <h2 className="mt-3 max-w-md text-3xl font-bold leading-tight tracking-[-.03em] md:text-4xl">Mulai dari hal yang terasa mungkin.</h2>
    <ol className="mt-7 grid gap-3 md:grid-cols-3">
     {ITEMS.map(x=><li key={x.n} className="rounded-[28px] bg-white/85 p-6 shadow-card ring-1 ring-white">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ECE8FF] text-[#6C5FD6]"><Icon name={x.icon} size={20}/></span>
      <h3 className="mt-4 text-lg font-semibold">{x.title}</h3>
      <p className="mt-1 text-sm leading-6 text-[#4f5870]">{x.text}</p>
     </li>)}
    </ol>
   </section>
   <section className="grid gap-3 py-6 sm:grid-cols-3">
    {VALUES.map(([a,b])=><div key={a} className="rounded-[24px] bg-[#141b35] p-5 text-white"><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#b9b0f2]">{a}</p><p className="mt-2 text-sm leading-6 text-white/85">{b}</p></div>)}
   </section>
   <footer className="flex flex-col gap-3 pt-8 text-xs leading-6 text-[#6b7287] sm:flex-row sm:items-end sm:justify-between"><p>SAPA bukan layanan darurat. Untuk pengguna di bawah 18 tahun dibutuhkan persetujuan orang tua/wali.</p><p className="shrink-0">SAPA Remaja · Tim PKSMW</p></footer>
  </main>
 </div>;
}
