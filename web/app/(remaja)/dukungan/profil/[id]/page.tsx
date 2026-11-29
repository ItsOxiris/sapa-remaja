"use client";
import Link from "next/link";
import {useParams} from "next/navigation";
import {useEffect,useState} from "react";
import {api} from "@/lib/api";
import {StaffProfileView} from "@/components/staff-profile";
import {Empty,ErrorBox,Loading} from "@/components/ui";
import type {SupportProfile} from "@/lib/types";
export default function Profile(){const {id}=useParams<{id:string}>();const [data,setData]=useState<SupportProfile[]|null>(null),[error,setError]=useState("");useEffect(()=>{api.supportProfiles().then(setData).catch(e=>setError(e.message));},[]);const org=data?.find(o=>o.staff.some(s=>s.id===id));const p=org?.staff.find(s=>s.id===id);return <div className="mx-auto max-w-2xl space-y-4"><Link href="/dukungan" className="text-sm font-medium text-sea-700">← Dukungan</Link>{error?<ErrorBox message={error}/>:!data?<Loading/>:p&&org?<><StaffProfileView profile={p} org={org.label}/><Link href={org.open_referral_id?`/dukungan/${org.open_referral_id}`:`/dukungan?layanan=${org.org_id}`} className="sapa-premium-action w-full">Ajukan pertemuan</Link><p className="text-center text-xs text-ink-500">Permintaan dikirim ke layanan, bukan langsung kepada satu petugas. Jadwal perlu konfirmasi.</p></>:<Empty title="Profil tidak tersedia"/>}</div>}
