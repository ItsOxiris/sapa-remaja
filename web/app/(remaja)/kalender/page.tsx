"use client";
import Link from "next/link";
import {useState} from "react";
import {AppointmentCard,useAppointments,useNow} from "@/components/appointments";
import {PageTitle,Loading,ErrorBox,Empty} from "@/components/ui";
import {useSession} from "@/lib/session";
function Agenda(){const now=useNow();const {rows,error,load}=useAppointments();const [all,setAll]=useState(false);const visible=rows?.filter(a=>all||(Date.parse(a.starts_at)>now&&["pending","confirmed"].includes(a.status)));return <div className="space-y-4"><PageTitle title="Kalender"/><div className="flex gap-2">{[false,true].map(v=><button key={String(v)} aria-pressed={all===v} onClick={()=>setAll(v)} className={`rounded-full px-5 py-3 text-sm ${all===v?"sapa-primary":"bg-white"}`}>{v?"Semua agenda":"Mendatang"}</button>)}</div>{error?<ErrorBox message={error} onRetry={load}/>:!rows?<Loading/>:visible?.length?visible.map(a=><AppointmentCard key={a.referral_id} a={a}/>):<Empty title="Belum ada agenda"><Link href="/dukungan" className="text-sea-700 underline">Cari dukungan</Link></Empty>}</div>}
export default function Calendar(){const {me}=useSession();return me.capabilities?.service&&me.demo_mode&&me.is_synthetic?<Agenda/>:<Empty title="Kalender belum tersedia untuk akunmu"/>;}
