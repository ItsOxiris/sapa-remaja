"use client";
import Link from "next/link";
import {AppointmentCard,useAppointments} from "@/components/appointments";
import {PageTitle,Loading,ErrorBox,Empty} from "@/components/ui";
export default function StaffCalendar(){const {rows,error,load}=useAppointments(true);return <div className="space-y-4"><Link href="/staff" className="text-sea-700">← Permintaan dukungan</Link><PageTitle title="Agenda layanan" subtitle="Usulan jadwal dan pertemuan dalam lingkup layanan Anda." />{error?<ErrorBox message={error} onRetry={load}/>:!rows?<Loading/>:rows.length?rows.map(a=><AppointmentCard key={a.referral_id} a={a} staff/>):<Empty title="Belum ada agenda"/>}</div>}
