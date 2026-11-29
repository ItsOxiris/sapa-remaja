"use client";
import Link from "next/link";
import {useEffect,useState,useCallback} from "react";
import {api, ApiError} from "@/lib/api";
import type {Appointment,SupportProfile} from "@/lib/types";
import {Button,Card,ErrorBox,Loading} from "./ui";
import {Icon} from "./icons";
import {useSession} from "@/lib/session";

const dateFmt=new Intl.DateTimeFormat("id-ID",{dateStyle:"full",timeStyle:"short",timeZone:"Asia/Jakarta"});
export const appointmentLabel={pending:"Menunggu konfirmasi",confirmed:"Terkonfirmasi",declined:"Perlu waktu lain",cancelled:"Dibatalkan"};
/** Current time for render-time comparisons, refreshed each minute (now must not run during render). */
export function useNow(){const [now,setNow]=useState(0);useEffect(()=>{const tick=()=>setNow(Date.now());const first=setTimeout(tick,0);const id=setInterval(tick,60000);return()=>{clearTimeout(first);clearInterval(id);};},[]);return now;}
export function useAppointments(staff=false){
 const [rows,setRows]=useState<Appointment[]|null>(null),[error,setError]=useState("");
 const load=useCallback(()=>{setError("");return (staff?api.staffAppointments():api.appointments()).then(setRows).catch(e=>setError(e.message));},[staff]);
 useEffect(()=>{void load();},[load]);return {rows,error,load};
}
export function AppointmentCard({a,staff=false}:{a:Appointment;staff?:boolean}){const now=useNow();
 const soon=a.status==="confirmed"&&Date.parse(a.starts_at)>now&&Date.parse(a.starts_at)-now<=86400000;
 return <Link href={staff?`/staff/rujukan/${a.referral_id}`:`/dukungan/${a.referral_id}`} className="sapa-row-action"><span className="sapa-row-icon"><Icon name="calendar"/></span><span className="min-w-0 flex-1"><span className="block font-semibold">{staff?a.requester_label:a.organisation}</span><span className="block text-sm">{dateFmt.format(new Date(a.starts_at))} WIB</span><span className="block text-xs text-ink-500">{appointmentLabel[a.status]}{a.location?` · ${a.location}`:""}{soon?" · Dalam 24 jam":""}</span></span><Icon name="chevron" size={18}/></Link>;
}
export function SupportAfterCheckin(){
 const {me}=useSession();
 const [profiles,setProfiles]=useState<SupportProfile[]>([]);
 const [upcoming,setUpcoming]=useState<Appointment|null>(null);
 useEffect(()=>{if(!me.capabilities?.referral||!me.is_synthetic||!me.demo_mode)return;api.supportProfiles().then(setProfiles).catch(()=>setProfiles([]));api.appointments().then(rows=>setUpcoming(rows.find(a=>a.status==="confirmed"&&Date.parse(a.starts_at)>Date.now())??null)).catch(()=>setUpcoming(null));},[me.capabilities?.referral,me.is_synthetic,me.demo_mode]);
 if(!me.capabilities?.referral)return null;
 const school=profiles.find(p=>p.staff.some(s=>s.role==="counsellor"));
 return <div className="space-y-3"><Card><p className="sapa-eyebrow">Dukungan manusia</p><h2 className="mt-2 text-xl font-semibold">Ingin bercerita kepada seseorang?</h2><p className="mt-2 text-sm text-ink-500">Kapan pun kamu merasa perlu, kamu bisa memilih untuk menghubungi layanan dukungan.</p>{school&&<div className="mt-4 flex items-center gap-3"><span className="sapa-row-icon"><Icon name="user"/></span><div><p className="font-semibold">{school.staff.filter(s=>s.role==="counsellor").map(s=>s.name).join(", ")}</p><p className="text-xs text-ink-500">Guru BK</p>{school.staff.filter(s=>s.role==="counsellor").map(s=><Link key={s.id} href={`/dukungan/profil/${s.id}`} className="block text-sm font-medium text-sea-700">Lihat profil {s.name}</Link>)}</div></div>}<Link href="/dukungan" className="sapa-premium-action mt-4 w-full">Cari dukungan atau ajukan jadwal</Link></Card>{upcoming&&<><h2 className="font-semibold">Pertemuan mendatang</h2><AppointmentCard a={upcoming}/></>}</div>;
}
export function AppointmentPanel({
  id,
  staff = false,
  open = true,
}: {
  id: string;
  staff?: boolean;
  open?: boolean;
}) {
  const now = useNow();
  const { rows, error, load } = useAppointments(staff);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const appointment = rows?.find((row) => row.referral_id === id);
  const upcoming = appointment && now > 0 && Date.parse(appointment.starts_at) > now;
  const canCancel = appointment && upcoming && (appointment.status === "pending" || appointment.status === "confirmed");
  const proposalTime = day && time ? Date.parse(`${day}T${time}:00+07:00`) : NaN;
  const minDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());

  async function act(action: () => Promise<unknown>) {
    setBusy(true);
    setFailure("");
    try {
      await action();
      setReview(false);
      setLocation("");
      await load();
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Gagal memperbarui jadwal.");
      if (err instanceof ApiError && err.code === "appointment_changed") {
        setLocation("");
        await load();
      }
    } finally {
      setBusy(false);
    }
  }

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!rows) return <Loading label="Memuat jadwal…" />;

  return (
    <Card>
      <h2 className="text-xl font-semibold">Pertemuan</h2>
      {appointment && (
        <div className="my-3 rounded-2xl bg-sand-50 p-4">
          <p className="font-semibold">
            {appointment.status === "pending" && now > 0 && !upcoming
              ? "Waktu usulan sudah lewat"
              : appointmentLabel[appointment.status]}
          </p>
          <p className="text-sm">{dateFmt.format(new Date(appointment.starts_at))} WIB</p>
          {appointment.location && <p className="break-words text-sm">{appointment.location}</p>}
        </div>
      )}
      {!open ? (
        <p className="text-sm text-ink-500">Permintaan dukungan sudah ditutup.</p>
      ) : staff ? (
        <div className="flex flex-wrap gap-3">
          {appointment && canCancel && appointment.status === "pending" && (
            <>
              <label className="block w-full text-sm">
                Lokasi pertemuan
                <input
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  maxLength={160}
                  className="mt-1 w-full rounded-xl border border-sand-300 p-3"
                  placeholder="Lokasi yang disepakati"
                />
              </label>
              <Button disabled={busy || !location.trim()} onClick={() => act(
                () => api.decideAppointment(id, "confirm", appointment.updated_at, location),
              )}>
                Konfirmasi jadwal
              </Button>
              <Button variant="secondary" disabled={busy} onClick={() => act(
                () => api.decideAppointment(id, "decline", appointment.updated_at),
              )}>
                Minta waktu lain
              </Button>
            </>
          )}
          {appointment && canCancel && appointment.status === "confirmed" && (
            <Button variant="secondary" disabled={busy} onClick={() => {
              if (confirm("Batalkan jadwal ini?")) {
                void act(() => api.decideAppointment(id, "cancel", appointment.updated_at));
              }
            }}>
              Batalkan jadwal
            </Button>
          )}
          {!appointment && <p className="text-sm text-ink-500">Belum ada usulan jadwal dari remaja.</p>}
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-ink-500">Ajukan waktu yang nyaman. Jadwal berlaku setelah dikonfirmasi petugas.</p>
          <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
            <label className="min-w-0 text-sm">
              Tanggal
              <input type="date" min={minDate} value={day} onChange={(event) => {
                setDay(event.target.value);
                setReview(false);
              }} className="mt-1 block w-full min-w-0 rounded-xl border border-sand-300 p-2" />
            </label>
            <label className="min-w-0 text-sm">
              Waktu WIB
              <input type="time" step={1800} value={time} onChange={(event) => {
                setTime(event.target.value);
                setReview(false);
              }} className="mt-1 block w-full min-w-0 rounded-xl border border-sand-300 p-2" />
            </label>
          </div>
          <label className="flex gap-2 text-sm">
            <input type="checkbox" checked={review} onChange={(event) => setReview(event.target.checked)} />
            Saya setuju membagikan waktu usulan ini kepada layanan penerima.
          </label>
          {appointment && upcoming && appointment.status === "confirmed" && (
            <p className="text-sm text-ink-700">Mengirim usulan baru akan membatalkan jadwal yang sudah dikonfirmasi.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy || !Number.isFinite(proposalTime) || !review} onClick={() =>
              act(() => api.proposeAppointment(id, new Date(proposalTime).toISOString()))
            }>
              {appointment ? "Ajukan waktu baru" : "Ajukan jadwal"}
            </Button>
            {canCancel && (
              <Button variant="quiet" disabled={busy} onClick={() => {
                if (confirm("Batalkan jadwal ini?")) void act(() => api.cancelAppointment(id));
              }}>
                Batalkan jadwal
              </Button>
            )}
          </div>
        </div>
      )}
      {failure && <ErrorBox message={failure} />}
    </Card>
  );
}
