"use client";
import {useState} from "react";
import {Card} from "./ui";
import {Icon} from "./icons";
import type {StaffProfile} from "@/lib/types";
export const DAYS=["Senin","Selasa","Rabu","Kamis","Jumat","Sabtu","Minggu"];
export const TOPICS=["Akademik","Pertemanan","Keluarga","Kepercayaan diri","Stres sehari-hari","Perundungan","Rencana masa depan","Kesehatan remaja"];
const guidance:Record<string,string>={
 "Akademik":"Kamu bisa mulai dengan hal yang terasa sulit di sekolah, tanpa harus langsung menjelaskan semuanya.",
 "Pertemanan":"Kamu boleh membicarakan hubungan dengan teman dan apa yang kamu harapkan.",
 "Keluarga":"Kamu dapat memilih sendiri bagian cerita keluarga yang ingin kamu sampaikan.",
 "Kepercayaan diri":"Kamu bisa mulai dari situasi yang membuatmu kurang nyaman dengan diri sendiri.",
 "Stres sehari-hari":"Kamu boleh membicarakan hal-hal yang terasa membebani akhir-akhir ini.",
 "Perundungan":"Kamu dapat meminta bantuan terkait perlakuan yang membuatmu tidak aman. Jika sedang dalam bahaya, cari bantuan langsung.",
 "Rencana masa depan":"Kamu boleh membahas pilihan dan hal-hal yang membuatmu ragu.",
 "Kesehatan remaja":"Kamu boleh menanyakan dukungan kesehatan yang sesuai kepada petugas."
};
export function StaffProfileView({profile:p,org}:{profile:StaffProfile;org:string}){
 const [selected,setSelected]=useState<string|null>(null);
 return <div className="space-y-4">
 <section className="rounded-[32px] bg-gradient-to-br from-[#e0d7fa] via-[#f4f0ff] to-[#d9ecf8] p-7 text-center shadow-card">
 <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-white/80 text-3xl font-semibold text-[#5143a8] shadow-card">{p.name.split(" ").map(x=>x[0]).slice(0,2).join("")}</span>
 <p className="mt-4 text-xs font-medium uppercase tracking-widest text-sea-700">{p.role==="counsellor"?"Guru BK":"Tim PKPR"}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{p.name}</h1><p className="mt-1 text-sm text-ink-500">{org}</p>{p.is_example&&<p className="mt-3 text-xs text-ink-500">Profil contoh · data sintetis</p>}</section>
 <Card><h2 className="text-xl font-semibold">Tentang saya</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-ink-700">{p.bio}</p></Card>
 <Card><h2 className="text-xl font-semibold">Apa yang bisa kita bicarakan?</h2><p className="mt-2 text-sm text-ink-500">Pilih topik untuk melihat ide memulai percakapan.</p><div className="mt-4 flex flex-wrap gap-2">{p.topics.map(t=><button key={t} aria-pressed={selected===t} onClick={()=>setSelected(v=>v===t?null:t)} className={`rounded-full px-4 py-2.5 text-sm font-medium transition active:scale-95 ${selected===t?"sapa-primary":"bg-[#eee9fa] text-[#51457b] hover:bg-[#dfd8f4]"}`}>{t}</button>)}</div>{selected&&<div key={selected} className="sapa-page-enter mt-4 rounded-[20px] bg-[#f1edfc] p-4" role="status"><p className="font-medium">{selected}</p><p className="mt-1 text-sm text-ink-700">{guidance[selected]}</p></div>}<p className="mt-3 text-xs text-ink-500">Pilihan ini tidak disimpan atau dikirim kepada petugas.</p></Card>
 <Card><h2 className="text-xl font-semibold">Informasi layanan</h2><div className="mt-4 space-y-4"><div className="flex gap-3"><span className="sapa-row-icon"><Icon name="calendar"/></span><div className="flex-1"><p className="font-medium">Jam ketersediaan · WIB</p>{p.availability.length?p.availability.slice().sort((a,b)=>a.day-b.day).map(h=><div key={h.day} className="mt-1 flex justify-between gap-3 text-sm text-ink-500"><span>{DAYS[h.day]}</span><span>{h.start}–{h.end}</span></div>):<p className="text-sm text-ink-500">Belum ada waktu tersedia.</p>}<p className="mt-2 text-xs text-ink-500">Jam layanan bukan jaminan slot kosong.</p></div></div><div className="flex gap-3"><span className="sapa-row-icon"><Icon name="target"/></span><div><p className="font-medium">Lokasi pertemuan</p><p className="text-sm text-ink-500">{p.location}</p></div></div><div className="flex gap-3"><span className="sapa-row-icon"><Icon name="lifebuoy"/></span><div><p className="font-medium">Nomor telepon</p><p className="text-sm text-ink-500">{p.phone}</p><p className="text-xs text-ink-500">Nomor fiktif · tidak dapat dihubungi</p></div></div></div></Card>
 </div>;
}
