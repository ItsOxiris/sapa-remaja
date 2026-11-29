"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ServiceBlocked } from "@/components/blocked";
import { Icon } from "@/components/icons";
import { Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { DOMAIN_COPY } from "@/lib/copy";
import { useSession } from "@/lib/session";
import { DOMAINS, type CheckIn } from "@/lib/types";

const MOMENTS=[
  {id:"pause",title:"Sejenak untuk dirimu",subtitle:"Bernapas dengan nyaman",art:"sapa-hero-ocean"},
  {id:"ground",title:"Hadir di sini",subtitle:"Perhatikan hal-hal kecil",art:"sapa-hero-forest"},
  {id:"unwind",title:"Akhiri hari dengan lembut",subtitle:"Beri ruang untuk beristirahat",art:"sapa-hero-dusk"},
] as const;
const FACES=["😞","🙁","😐","🙂","😄"];
function greeting(){const h=new Date().getHours();return h<11?"Selamat pagi":h<15?"Selamat siang":h<19?"Selamat sore":"Selamat malam";}
export default function Beranda(){
  const {me}=useSession();
  const [today,setToday]=useState<CheckIn|null|undefined>(undefined);
  const [failed,setFailed]=useState(false);
  const [active,setActive]=useState(0);
  const carousel=useRef<HTMLDivElement>(null);
  const cards=useRef<(HTMLAnchorElement|null)[]>([]);
  const allowed=!!me.capabilities?.checkins;
  function load(){setFailed(false);setToday(undefined);if(!allowed){setToday(null);return;}api.todayCheckIn().then(t=>setToday(t.checkin)).catch(()=>{setFailed(true);setToday(null);});}
  useEffect(()=>{load();/* fetch on capability change only */ // eslint-disable-next-line react-hooks/exhaustive-deps
  },[allowed]);
  function move(i:number){const node=cards.current[i],track=carousel.current;if(!node||!track)return;track.scrollTo({left:node.offsetLeft-track.offsetLeft,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});setActive(i);}
  const [paused,setPaused]=useState(false);
  const [held,setHeld]=useState(false);
  const activeRef=useRef(0);
  useEffect(()=>{activeRef.current=active;},[active]);
  useEffect(()=>{
    if(paused||held||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const id=window.setInterval(()=>{if(!document.hidden)move((activeRef.current+1)%MOMENTS.length);},5000);
    return()=>window.clearInterval(id);
  },[paused,held]);
  function sync(){const track=carousel.current;if(!track)return;const left=track.getBoundingClientRect().left;let best=0,dist=Infinity;cards.current.forEach((node,i)=>{if(node){const d=Math.abs(node.getBoundingClientRect().left-left);if(d<dist){dist=d;best=i;}}});if(track.scrollLeft+track.clientWidth>=track.scrollWidth-3)best=MOMENTS.length-1;setActive(best);}
  return <div className="mx-auto max-w-3xl space-y-7">
    <header className="text-center"><p className="mb-3 text-sm text-ink-500">{new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long"}).format(new Date())}</p><h1 className="sapa-question-title mx-auto max-w-lg">{greeting()},<br/>{me.display_name.split(" ")[0]}.</h1><p className="mt-3 text-sm text-ink-500">Hari ini, luangkan sedikit waktu untuk dirimu.</p></header>
    <ServiceBlocked me={me}/>
    <section aria-label="Moments"><div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-semibold">Ambil jeda</h2><Link href="/jelajahi" className="text-sm font-medium text-sea-700">Lihat semua</Link></div>
    <div ref={carousel} onScroll={sync} onMouseEnter={()=>setHeld(true)} onMouseLeave={()=>setHeld(false)} onFocus={()=>setHeld(true)} onBlur={()=>setHeld(false)} onTouchStart={()=>setHeld(true)} onTouchEnd={()=>setTimeout(()=>setHeld(false),4000)} className="sapa-hero-carousel relative">{MOMENTS.map((m,i)=><Link key={m.id} ref={el=>{cards.current[i]=el;}} href={`/jelajahi?moment=${m.id}`} className={`sapa-hero-art ${m.art} flex flex-col justify-between rounded-[32px] p-5 text-white shadow-card`}><span className="ml-auto flex h-10 w-10 items-center justify-center rounded-full bg-white/25 backdrop-blur-md"><Icon name="arrow" size={19}/></span><div className="rounded-[22px] bg-[#182541]/65 p-4 backdrop-blur-md"><p className="text-xs text-white/90">{m.subtitle}</p><h3 className="mt-1 text-xl font-medium">{m.title}</h3></div></Link>)}</div>
    <div className="flex justify-center gap-2">{MOMENTS.map((m,i)=><button key={m.id} onClick={()=>move(i)} aria-label={m.title} aria-pressed={active===i} className="flex h-8 w-8 items-center justify-center"><span className={`h-2 rounded-full transition-all ${active===i?"w-6 bg-sea-600":"w-2 bg-sea-200"}`}/></button>)}<button onClick={()=>setPaused(p=>!p)} aria-label={paused?"Putar carousel":"Jeda carousel"} className="ml-1 flex h-8 w-8 items-center justify-center rounded-full text-xs text-sea-700 hover:bg-sea-50">{paused?"▶":"❚❚"}</button></div></section>
    {today===undefined?<Loading label="Memuat check-in hari ini…"/>:failed?<div className="sapa-panel rounded-[24px] p-4 text-sm" role="alert">Check-in belum dapat dimuat. <button onClick={load} className="font-semibold text-sea-700 underline">Coba lagi</button></div>:<section className="space-y-3" aria-label="Check-in dan jurnal">
      {allowed?<Link href="/check-in" className="sapa-row-action"><span className="sapa-row-icon"><Icon name={today?"check":"sun"}/></span><span className="min-w-0 flex-1"><span className="block font-semibold">{today?"Check-in tersimpan":"Bagaimana perasaanmu?"}</span><span className="block text-xs text-ink-500">{today?"Lihat atau ubah jawaban hari ini":"Enam pertanyaan singkat, opsional"}</span></span><Icon name="chevron" size={18}/></Link>:<p className="rounded-2xl bg-white/70 p-4 text-sm text-ink-500">Check-in belum tersedia untuk akunmu.</p>}
      {today&&<div className="grid grid-cols-3 gap-2 rounded-[24px] bg-white/70 p-3 sm:grid-cols-6">{DOMAINS.map(d=><div key={d} className="rounded-2xl bg-sand-50 p-2 text-center"><span className="block text-xl" aria-label={today[d]==null?"Dilewati":`${today[d]} dari 5`}>{today[d]==null?"–":FACES[today[d]-1]}</span><span className="mt-1 block text-[11px] text-ink-700">{DOMAIN_COPY[d].label}</span></div>)}</div>}
      <Link href="/jurnal" className="sapa-row-action"><span className="sapa-row-icon"><Icon name="book"/></span><span className="min-w-0 flex-1"><span className="block font-semibold">Tulis ceritamu</span><span className="block text-xs text-ink-500">Jurnal pribadi dan panduan menulis</span></span><Icon name="chevron" size={18}/></Link>
    </section>}
    <section className="space-y-3"><h2 className="text-lg font-semibold">Mengenal diri</h2><Link href="/refleksi" className="sapa-row-action"><span className="sapa-row-icon"><Icon name="chart"/></span><span className="flex-1"><span className="block font-semibold">Refleksi pola</span><span className="text-xs text-ink-500">Lihat perubahan dari jawabanmu sendiri</span></span><Icon name="chevron" size={18}/></Link><Link href="/refleksi-visual" className="sapa-row-action"><span className="sapa-row-icon"><Icon name="target"/></span><span className="flex-1"><span className="block font-semibold">Refleksi visual</span><span className="text-xs text-ink-500">Opsional, di perangkatmu</span></span><Icon name="chevron" size={18}/></Link></section>
  </div>;
}
