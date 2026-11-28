"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ServiceBlocked } from "@/components/blocked";
import { DOMAIN_ICON, Icon } from "@/components/icons";
import { api } from "@/lib/api";
import { Radar } from "@/components/radar";
import { DOMAIN_COPY, DOMAIN_SHORT, fmtDate } from "@/lib/copy";
import { useSession } from "@/lib/session";
import { DOMAINS, type CheckIn } from "@/lib/types";

function dailyMoment() {
  const h = new Date().getHours();
  if(h<11)return {title:"Mulai hari dengan pelan.",desc:"Beri dirimu ruang sebelum menjalani hari.",style:"moment-ocean"};
  if(h<15)return {title:"Berhenti sejenak.",desc:"Tidak semua hal harus selesai sekarang.",style:"moment-forest"};
  if(h<19)return {title:"Ambil sedikit waktu untukmu.",desc:"Apa yang ingin kamu bawa dari hari ini?",style:"moment-dusk"};
  return {title:"Hari ini sudah cukup.",desc:"Beri ruang untuk beristirahat.",style:"moment-dusk"};
}

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 19) return "Selamat sore";
  return "Selamat malam";
}

function TodayCard({ today, canCheckIn }: { today: CheckIn | null | undefined; canCheckIn: boolean }) {
  if (today === undefined) return <div className="h-64 animate-pulse rounded-[30px] bg-sand-200" aria-hidden />;
  return <section className="relative isolate overflow-hidden rounded-[32px] bg-gradient-to-br from-[#393260] to-[#20283b] shadow-lift p-6 text-white md:p-8">
    
    
    {today ? <div className="relative">
      <span className="inline-flex items-center gap-2 rounded-full bg-[#dcd5f1] px-3 py-1.5 text-xs font-bold text-[#29243d]"><Icon name="check" size={14}/> Check-in hari ini tersimpan</span>
      <p className="mt-4 max-w-lg text-2xl font-extrabold leading-tight tracking-tight">Terima kasih sudah meluangkan waktu untuk dirimu hari ini.</p>
      <div className="mx-auto mt-3 max-w-[310px]"><Radar title={`Jawaban hari ini: ${DOMAINS.map((d)=>`${DOMAIN_COPY[d].label} ${today[d] ?? "dilewati"}`).join(", ")}`} axes={DOMAINS.map((d)=>({key:d,label:DOMAIN_SHORT[d],value:(today[d]??0)/5,display:today[d]!=null?`${today[d]}/5`:"–"}))}/></div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-white/65">Check-in berikutnya bisa besok. Tidak ada target harian.</p><Link href="/check-in" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-ink-900 transition hover:bg-[#eeebf5]"><Icon name="pencil" size={15}/> Ubah</Link></div>
    </div> : <div className="relative max-w-2xl">
      <p className="sapa-eyebrow !text-sun-500">Check-in singkat · sekitar 1 menit</p>
      <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight md:text-4xl">Enam pertanyaan ringan. <span className="text-white/65">Jawab sesuai yang kamu rasakan.</span></h2>
      <p className="mt-4 max-w-lg text-sm leading-7 text-white/70">Boleh dilewati, boleh berhenti kapan saja. Tidak ada jawaban benar atau salah.</p>
      <div className="mt-5 flex gap-2">{DOMAINS.map(d=><span key={d} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15"><Icon name={DOMAIN_ICON[d]} size={17}/></span>)}</div>
      {canCheckIn ? <Link href="/check-in" className="mt-7 inline-flex min-h-12 items-center gap-3 rounded-full bg-[#dcd5f1] px-6 text-sm font-extrabold text-[#29243d] transition hover:bg-[#cfc5eb]">Mulai check-in <Icon name="arrow" size={17}/></Link> : <p className="mt-6 rounded-2xl bg-white/10 p-3 text-sm">Check-in belum tersedia untuk akunmu.</p>}
    </div>}
  </section>;
}

const TILES = [
  {href:"/refleksi",icon:"chart",title:"Refleksi pola",desc:"Lihat perubahan check-in dari waktu ke waktu.",tint:"bg-dusk-100 text-dusk-700",number:"01"},
  {href:"/refleksi-visual",icon:"target",title:"Refleksi visual",desc:"Panduan posisi wajah di perangkat, tanpa inferensi emosi.",tint:"bg-sun-100 text-sun-800",number:"02"},
] as const;

export default function Beranda() {
  const {me}=useSession();
  const [today,setToday]=useState<CheckIn|null|undefined>(undefined);
  const [stats,setStats]=useState<{checkins:number;journals:number;last_checkin_at:string|null}|null>(null);
  useEffect(()=>{if(me.capabilities?.checkins) api.todayCheckIn().then(t=>setToday(t.checkin)).catch(()=>setToday(null)); else setToday(null);api.historyStats().then(setStats).catch(()=>setStats(null));},[me.capabilities?.checkins]);
  const first=me.display_name.split(" ")[0];
  const moment=dailyMoment();
  return <div className="space-y-8">
    <section className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-sm font-semibold text-ink-500">{greeting()},</p><h1 className="mt-1 text-4xl font-extrabold tracking-[-.05em] text-ink-900 md:text-5xl">{first}<span className="text-[#7668a9]">.</span></h1><p className="mt-3 text-sm text-ink-500">Ruang kecil untuk mengenal dirimu sendiri.</p></div>
      <p className="text-xs font-semibold text-ink-500">{new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long"}).format(new Date())}</p>
    </section>
    <ServiceBlocked me={me}/>
    <TodayCard today={today} canCheckIn={!!me.capabilities?.checkins}/>
    <section className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
      <Link href="/jelajahi" className={`moment-landscape ${moment.style} group block min-h-56 rounded-[30px] p-6 text-white shadow-card`}><p className="text-xs font-bold uppercase tracking-widest text-white/85">Moments · pilihan hari ini</p><h2 className="mt-12 text-3xl font-bold tracking-tight">{moment.title}</h2><p className="mt-2 text-sm text-white/85">{moment.desc}</p><span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-ink-900">Ambil jeda <Icon name="arrow" size={16}/></span></Link>
      <Link href="/jurnal" className="group block rounded-[30px] border border-white bg-white/80 p-6 shadow-card"><Icon name="book" size={26} className="text-sea-700"/><p className="mt-8 text-xs font-bold uppercase tracking-widest text-sea-700">Jurnal · opsional</p><h2 className="mt-2 text-2xl font-bold tracking-tight">Apa yang ingin kamu ceritakan hari ini?</h2><p className="mt-3 text-sm text-ink-500">Ruang pribadi, tanpa penilaian.</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-sea-700">Mulai menulis <Icon name="arrow" size={16}/></span></Link>
    </section>
    <section>
      <div className="mb-4 flex items-end justify-between gap-3"><div><p className="sapa-eyebrow">Ruang mengenali diri</p><h2 className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900">Refleksi</h2></div><span className="text-xs font-medium text-ink-500">Tanpa membandingkan</span></div>
      <div className="grid gap-4 md:grid-cols-2">{TILES.map(t=><Link key={t.href} href={t.href} className="rounded-[28px] border border-white bg-white/80 shadow-card p-5 transition-colors hover:border-[#b9addd] md:p-6"><div className="flex items-start justify-between"><span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${t.tint}`}><Icon name={t.icon} size={22}/></span><span className="text-xs font-extrabold tracking-widest text-ink-300">{t.number}</span></div><h3 className="mt-6 text-xl font-extrabold tracking-tight text-ink-900">{t.title}</h3><p className="mt-2 max-w-sm text-sm leading-6 text-ink-500">{t.desc}</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#62558f]">Buka refleksi <Icon name="arrow" size={16} className="transition group-hover:translate-x-1"/></span></Link>)}</div>
    </section>
    {stats&&<div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-sand-200 pt-5 text-xs font-medium text-ink-500"><span><strong className="text-ink-900">{stats.checkins}</strong> check-in</span><span><strong className="text-ink-900">{stats.journals}</strong> jurnal</span>{stats.last_checkin_at&&<span>Terakhir {fmtDate(stats.last_checkin_at)}</span>}</div>}
  </div>;
}
