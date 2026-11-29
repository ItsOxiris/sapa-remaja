import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/ui";

const ITEMS = [
 { icon:"sun", title:"Check-in", text:"Luangkan satu menit untuk mencatat bagaimana harimu berjalan." },
 { icon:"book", title:"Jurnal pribadi", text:"Tulis apa pun yang sedang memenuhi pikiran. Tidak harus rapi." },
 { icon:"heart", title:"Dukungan", text:"Temukan orang yang bisa menemanimu ketika kamu membutuhkannya." },
] as const;

const VALUES = [["Privasi","Jurnal hanya bisa dibaca olehmu."],["Pilihan","Kamu menentukan apa yang ingin dibagikan."],["Pendampingan","Dukungan dari manusia, bukan diagnosis otomatis."]];

export default function Welcome() {
 return <div className="sapa-landing min-h-screen text-[#141b35]">
  <main id="main" className="sapa-editorial pb-14">
   <header className="flex h-[84px] items-center justify-between">
    <Link href="/" aria-label="SAPA Remaja"><Logo className="h-12 md:h-14"/></Link>
    <Link href="/masuk" className="inline-flex h-11 items-center rounded-full bg-white/85 px-5 text-sm font-semibold text-[#141b35] shadow-card ring-1 ring-white transition hover:bg-white">Masuk</Link>
   </header>

   <section className="grid items-center gap-8 py-8 md:grid-cols-[1.1fr_.9fr] md:py-16">
    <div className="order-2 md:order-1">
     <p className="sapa-eyebrow">Kenali Diri. Rawat Diri. Tumbuh Bersama.</p>
     <h1 className="mt-5 max-w-2xl text-[clamp(2.7rem,6.4vw,5.2rem)] font-extrabold leading-[1.02] tracking-[-.05em]">Tidak apa-apa untuk <span className="sapa-landing-accent">berhenti</span> sebentar.</h1>
     <p className="mt-6 max-w-md text-[15px] leading-7 text-[#4f5870]">Tempat sederhana untuk mengenali perasaan, mencatat hal-hal kecil, dan mencari dukungan saat kamu siap. Tidak ada penilaian. Tidak perlu berpura-pura baik-baik saja.</p>
     <div className="mt-8 flex flex-wrap items-center gap-4">
      <Link href="/masuk" className="sapa-primary inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold">Mulai dari sini <Icon name="arrow" size={17}/></Link>
      <span className="text-xs text-[#6b7287]">Untuk remaja usia 15–19 tahun</span>
     </div>
    </div>
    <div className="order-1 flex justify-center md:order-2">
     <div className="sapa-landing-art relative">
      <Image src="/brand/sapa-mark.png" alt="" width={342} height={332} priority className="relative z-10 h-auto w-[min(62vw,340px)]"/>
      <span className="sapa-landing-chip left-[-6%] top-[14%]"><Icon name="sun" size={16}/> Check-in 1 menit</span>
      <span className="sapa-landing-chip bottom-[12%] right-[-8%]"><Icon name="heart" size={16}/> Guru BK & Puskesmas</span>
     </div>
    </div>
   </section>

   <section className="py-8 md:py-12">
    <p className="sapa-eyebrow">Bagaimana SAPA membantu</p>
    <h2 className="mt-3 max-w-md text-3xl font-bold leading-tight tracking-[-.03em] md:text-4xl">Mulai dari hal yang terasa mungkin.</h2>
    <ul className="mt-7 grid gap-3 md:grid-cols-3">
     {ITEMS.map(x=><li key={x.title} className="rounded-[28px] bg-white/85 p-6 shadow-card ring-1 ring-white">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ECE8FF] text-[#6C5FD6]"><Icon name={x.icon} size={20}/></span>
      <h3 className="mt-4 text-lg font-semibold">{x.title}</h3>
      <p className="mt-1 text-sm leading-6 text-[#4f5870]">{x.text}</p>
     </li>)}
    </ul>
   </section>

   <section className="grid gap-3 py-6 sm:grid-cols-3">
    {VALUES.map(([a,b])=><div key={a} className="rounded-[24px] bg-[#141b35] p-5 text-white"><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#b9b0f2]">{a}</p><p className="mt-2 text-sm leading-6 text-white/85">{b}</p></div>)}
   </section>

   <footer className="mt-8 flex flex-col gap-5 border-t border-[#e2dcf7] pt-8 sm:flex-row sm:items-center sm:justify-between">
    <Logo className="h-10"/>
    <div className="text-xs leading-6 text-[#6b7287] sm:text-right"><p>SAPA bukan layanan darurat. Untuk pengguna di bawah 18 tahun dibutuhkan persetujuan orang tua/wali.</p><p>SAPA Remaja · Tim PKSMW</p></div>
   </footer>
  </main>
 </div>;
}
