"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";

const ACTIVITIES = [
  { id:"pause", title:"Sejenak untuk dirimu", duration:"1 menit", description:"Luangkan waktu tanpa perlu melakukan apa pun.", style:"moment-ocean", icon:"moon" },
  { id:"ground", title:"Hadir di sini", duration:"1–2 menit", description:"Perhatikan hal-hal sederhana di sekitarmu.", style:"moment-forest", icon:"sun" },
  { id:"unwind", title:"Akhiri hari dengan lembut", duration:"2 menit", description:"Beri ruang untuk pikiran sebelum melanjutkan hari.", style:"moment-dusk", icon:"sparkle" },
] as const;
const PROMPTS = {
  ground:["Perhatikan tiga benda di sekitarmu.","Perhatikan dua suara yang dapat kamu dengar.","Rasakan posisi tubuhmu. Kamu boleh berhenti kapan saja."],
  unwind:["Apa satu hal kecil yang sudah kamu lakukan hari ini?","Apa yang ingin kamu lepaskan untuk sementara?","Apa yang kamu butuhkan untuk beristirahat?"],
} as const;
export default function ExplorePage(){
  const [selected,setSelected]=useState<(typeof ACTIVITIES)[number]["id"]>("pause");
  const [running,setRunning]=useState(false);
  const [remaining,setRemaining]=useState(60);
  const [duration,setDuration]=useState(60);
  const [step,setStep]=useState(0);
  useEffect(()=>{
    if(!running)return;
    const started=Date.now(),initial=remaining;
    const id=window.setInterval(()=>{
      const next=Math.max(0,initial-Math.floor((Date.now()-started)/1000));
      setRemaining(next);
      if(next===0)setRunning(false);
    },250);
    return ()=>window.clearInterval(id);
    // Remaining is captured at the start of each session; changing it must not restart the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[running]);
  function choose(id:typeof selected){setRunning(false);setRemaining(duration);setStep(0);setSelected(id);}
  const activity=ACTIVITIES.find(a=>a.id===selected)!;
  return <div className="space-y-8">
    <header className="max-w-2xl"><p className="sapa-eyebrow">Moments · ruang untuk jeda</p><h1 className="sapa-display mt-2">Tidak harus selalu sibuk.</h1><p className="mt-3 text-sm leading-7 text-ink-500">Pilih aktivitas ringan jika kamu menginginkannya. Ini bukan terapi, dan tidak ada target yang harus dicapai.</p></header>
    <div className="grid gap-4 md:grid-cols-3" aria-label="Pilih aktivitas">{ACTIVITIES.map(a=><button key={a.id} aria-pressed={selected===a.id} onClick={()=>choose(a.id)} className={`moment-landscape ${a.style} min-h-48 rounded-[28px] p-5 text-left text-white transition hover:-translate-y-0.5 focus-visible:ring-4 ${selected===a.id?"ring-2 ring-sea-700 ring-offset-4":""}`}><Icon name={a.icon} size={25}/><span className="relative mt-12 block text-xs font-semibold text-white/85">{a.duration}</span><span className="relative block text-xl font-bold tracking-tight">{a.title}</span><span className="relative mt-2 block text-sm leading-5 text-white/85">{a.description}</span></button>)}</div>
    <section className="rounded-[32px] border border-sand-200 bg-white/85 p-6 text-center shadow-card md:p-10" aria-label={activity.title}>
      <p className="sapa-eyebrow">Ruang tenang</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight">{activity.title}</h2>
      {selected==="pause"?<>
        <p className="mx-auto mt-3 max-w-md text-sm text-ink-500">Bernapas dengan ritme yang nyaman. Tidak perlu mengikuti animasi jika terasa tidak nyaman.</p>
        <div className="mx-auto my-8 flex h-48 w-48 items-center justify-center" aria-hidden="true"><div className={`sapa-orb ${running?"sapa-orb-active":""}`}/></div>
        <p className="text-3xl font-bold tabular-nums" role="timer">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")}</p>
        <div className="mt-4 flex justify-center gap-2" role="group" aria-label="Durasi">{[60,120,180].map(n=><button key={n} disabled={running} aria-pressed={duration===n} onClick={()=>{setDuration(n);setRemaining(n);}} className={`rounded-full px-4 py-2 text-sm font-semibold ${duration===n?"bg-sea-100 text-sea-900":"bg-sand-50 text-ink-700"}`}>{n/60} menit</button>)}</div>
        <div className="mt-6 flex flex-wrap justify-center gap-3"><button className="sapa-premium-action" onClick={()=>{if(remaining===0)setRemaining(duration);setRunning(v=>!v);}}>{running?"Jeda":remaining===0?"Mulai lagi":remaining===duration?"Mulai":"Lanjutkan"}</button><button className="rounded-full border border-sand-300 px-5 py-3 text-sm font-bold" onClick={()=>{setRunning(false);setRemaining(duration);}}>Akhiri</button></div>
        {remaining===0&&<p className="mt-4 text-sm text-ink-500" role="status">Waktu jedamu selesai. Lanjutkan sesuai kenyamananmu.</p>}
      </>:<><div className="mx-auto my-8 max-w-lg rounded-[28px] bg-sand-50 p-8"><p className="text-xs font-semibold text-sea-700">{step+1} / 3</p><p className="mt-4 text-2xl font-bold leading-snug">{PROMPTS[selected][step]}</p></div><div className="flex flex-wrap justify-center gap-3"><button className="rounded-full border border-sand-300 px-5 py-3 text-sm font-bold" disabled={step===0} onClick={()=>setStep(s=>s-1)}>Sebelumnya</button>{step<2?<button className="sapa-premium-action" onClick={()=>setStep(s=>s+1)}>Lanjut</button>:<Link className="sapa-premium-action" href="/jurnal">Tulis jurnal (opsional)</Link>}<button className="rounded-full px-5 py-3 text-sm font-bold text-ink-500" onClick={()=>choose("pause")}>Selesai</button></div></>}
      <p className="mt-6 text-xs text-ink-500">Aktivitas ini tidak direkam atau dianalisis.</p>
    </section>
    <Link href="/dukungan" className="inline-flex min-h-11 items-center gap-2 font-semibold text-sea-900"><Icon name="heart"/> Ingin berbicara dengan seseorang? <Icon name="arrow" size={16}/></Link>
  </div>;
}
