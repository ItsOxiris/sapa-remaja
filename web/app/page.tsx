import Link from "next/link";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/ui";

const ITEMS = [
 { n:"01", title:"Check-in", text:"Luangkan satu menit untuk mencatat bagaimana harimu berjalan." },
 { n:"02", title:"Jurnal pribadi", text:"Tulis apa pun yang sedang memenuhi pikiran. Tidak harus rapi." },
 { n:"03", title:"Dukungan", text:"Temukan orang yang bisa menemanimu ketika kamu membutuhkannya." },
];

export default function Welcome() {
 return <div className="min-h-screen bg-[#f7f5f0] text-[#20283b]">
  <main id="main" className="sapa-editorial pb-14">
   <header className="flex h-[76px] items-center justify-between border-b border-[#dedbd4]">
    <Logo className="text-xl"/>
    <Link href="/masuk" className="text-sm font-semibold underline decoration-[#a99ae0] underline-offset-4 hover:text-[#62558f]">Masuk ke SAPA <span aria-hidden>↗</span></Link>
   </header>
   <section className="grid gap-10 border-b border-[#dedbd4] py-14 md:grid-cols-[1.25fr_.75fr] md:items-end md:py-24">
    <div>
     <p className="sapa-kicker">SAPA REMAJA · RUANG UNTUK DIRIMU</p>
     <h1 className="sapa-serif mt-6 max-w-3xl text-[clamp(3.4rem,8vw,7rem)] leading-[.98]">Tidak apa-apa untuk <em className="text-[#7668a9]">berhenti</em> sebentar.</h1>
    </div>
    <div className="max-w-sm md:pb-2">
     <p className="text-[15px] leading-7 text-[#626a78]">Tempat sederhana untuk mengenali perasaan, mencatat hal-hal kecil, dan mencari dukungan saat kamu siap. Tidak ada penilaian. Tidak perlu berpura-pura baik-baik saja.</p>
     <Link href="/masuk" className="sapa-action mt-7">Mulai dari sini <Icon name="arrow" size={17}/></Link>
     <p className="mt-3 text-xs text-[#777b83]">Untuk remaja usia 15–19 tahun.</p>
    </div>
   </section>
   <section className="grid gap-10 py-12 md:grid-cols-[.7fr_1.3fr] md:py-16">
    <div><p className="sapa-kicker">BAGAIMANA SAPA MEMBANTU</p><h2 className="sapa-serif mt-4 max-w-xs text-4xl leading-tight">Mulai dari hal yang terasa mungkin.</h2></div>
    <ol className="divide-y divide-[#dedbd4] border-y border-[#dedbd4]">
     {ITEMS.map(x=><li key={x.n} className="grid gap-3 py-6 sm:grid-cols-[54px_1fr]"><span className="pt-1 text-xs font-semibold tracking-widest text-[#9186b6]">{x.n}</span><div><h3 className="text-lg font-semibold">{x.title}</h3><p className="mt-1 max-w-lg text-sm leading-6 text-[#626a78]">{x.text}</p></div></li>)}
    </ol>
   </section>
   <section className="grid gap-6 border-y border-[#dedbd4] py-8 sm:grid-cols-3">
    {[["PRIVASI","Jurnal hanya bisa dibaca olehmu."],["PILIHAN","Kamu menentukan apa yang ingin dibagikan."],["PENDAMPINGAN","Dukungan dari manusia, bukan diagnosis otomatis."]].map(([a,b])=><div key={a}><p className="sapa-kicker">{a}</p><p className="mt-2 max-w-xs text-sm leading-6 text-[#626a78]">{b}</p></div>)}
   </section>
   <footer className="flex flex-col gap-3 pt-8 text-xs leading-6 text-[#777b83] sm:flex-row sm:items-end sm:justify-between"><p>SAPA bukan layanan darurat. Untuk pengguna di bawah 18 tahun dibutuhkan persetujuan orang tua/wali.</p><p className="shrink-0">SAPA Remaja · Tim PKSMW</p></footer>
  </main>
 </div>;
}
