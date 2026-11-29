"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ServiceBlocked } from "@/components/blocked";
import { Icon } from "@/components/icons";
import { Badge, Button, Card, Empty, ErrorBox, Loading, Notice, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { DOMAIN_COPY, fmtDate, fmtDateTime } from "@/lib/copy";
import { useSession } from "@/lib/session";
import { DOMAINS, type CheckIn, type ContactPreference, type JournalEntry, type ReferralSummary, type SupportOptions, type SupportProfile } from "@/lib/types";
import { StaffAvatar } from "@/components/staff-avatar";

const PREFS: Record<ContactPreference, string> = {
  di_sekolah: "Bertemu di sekolah",
  di_puskesmas: "Bertemu di Puskesmas",
  lewat_aplikasi: "Lewat aplikasi",
  belum_tahu: "Belum tahu / terserah petugas",
};

const ciSummary = (c: CheckIn) =>
  DOMAINS.map((d) => `${DOMAIN_COPY[d].label} ${c[d] ?? "–"}`).join(" · ");

export default function Dukungan() {
  const { me } = useSession();
  const router = useRouter();
  const [profiles,setProfiles]=useState<SupportProfile[]>([]);
  const [opts, setOpts] = useState<SupportOptions | null>(null);
  const [mine, setMine] = useState<ReferralSummary[] | null>(null);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [step, setStep] = useState<"list" | "compose" | "review">("list");
  const [target, setTarget] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [pref, setPref] = useState<ContactPreference>("belum_tahu");
  const [selCi, setSelCi] = useState<string[]>([]);
  const [selJ, setSelJ] = useState<string[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if(me.demo_mode&&me.is_synthetic&&me.capabilities?.service)api.supportProfiles().then(setProfiles).catch(()=>setProfiles([]));
    const serviceId = new URLSearchParams(window.location.search).get("layanan");
    let active = true;
    api.supportOptions().then((options) => {
      if (!active) return;
      setOpts(options);
      const service = options.options.find((o) => o.org_id === serviceId);
      if (!me.capabilities?.referral || !service) return;
      if (service.open_referral_id) {
        router.replace(`/dukungan/${service.open_referral_id}`);
      } else {
        setTarget(service.org_id);
        setStep("compose");
      }
    }).catch((e) => { if (active) setError(e.message); });
    api.referrals().then(setMine).catch(() => setMine([]));
    if (me.capabilities?.service) {
      api.checkIns(10).then(setCheckins).catch(() => null);
      api.journals().then(setJournals).catch(() => null);
    }
    return () => { active = false; };
  }, [me.capabilities?.referral, me.capabilities?.service, me.demo_mode, me.is_synthetic, router]);

  const option = opts?.options.find((o) => o.org_id === target);
  const toggle = (arr: string[], set: (v: string[]) => void, id: string) =>
    set(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  async function send() {
    if (!target) return;
    setSending(true);
    setError(null);
    try {
      const r = await api.createReferral({
        target_org_id: target,
        message: message.trim() || null,
        contact_preference: pref,
        checkin_ids: selCi,
        journal_ids: selJ,
        confirm_reviewed: confirmed,
      });
      router.push(`/dukungan/${r.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengirim.");
      setSending(false);
    }
  }

  if (step === "compose" && option) {
    return (
      <div className="space-y-4">
        <PageTitle title="Apa yang ingin kamu bagikan?" subtitle={`Penerima: ${option.label}`} />
        <Notice tone="sea">
          Secara bawaan, <strong>tidak ada</strong> jurnal atau riwayat check-in yang ikut terkirim. Centang hanya yang
          ingin kamu tunjukkan.
        </Notice>
        <Card>
          <label htmlFor="msg" className="font-semibold">Pesan singkat <span className="font-normal text-ink-500">(opsional)</span></label>
          <textarea id="msg" rows={3} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)}
            placeholder="Misalnya: aku pengen ngobrol soal susah tidur akhir-akhir ini."
            className="mt-2 w-full rounded-2xl border border-sand-300 bg-sand-50 p-3 text-sm" />
          <fieldset className="mt-4">
            <legend className="font-semibold">Cara dihubungi</legend>
            <div className="mt-2 grid gap-2">
              {(Object.keys(PREFS) as ContactPreference[]).map((p) => (
                <label key={p} className="flex items-center gap-2 text-sm">
                  <input type="radio" name="pref" checked={pref === p} onChange={() => setPref(p)} className="h-4 w-4 accent-sea-600" />
                  {PREFS[p]}
                </label>
              ))}
            </div>
          </fieldset>
        </Card>
        <Card>
          <p className="font-semibold">Check-in yang ikut dibagikan <span className="font-normal text-ink-500">(opsional)</span></p>
          {checkins.length === 0 && <p className="mt-1 text-sm text-ink-500">Belum ada check-in.</p>}
          <ul className="mt-2 space-y-1.5">
            {checkins.map((c) => (
              <li key={c.id}>
                <label className="flex gap-2 rounded-xl p-2 text-sm hover:bg-sand-50">
                  <input type="checkbox" checked={selCi.includes(c.id)} onChange={() => toggle(selCi, setSelCi, c.id)} className="mt-1 h-4 w-4 accent-sea-600" />
                  <span><strong>{fmtDate(c.created_at)}</strong> <span className="text-ink-500">· {ciSummary(c)}</span></span>
                </label>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <p className="font-semibold">Entri jurnal yang ikut dibagikan <span className="font-normal text-ink-500">(opsional)</span></p>
          {journals.length === 0 && <p className="mt-1 text-sm text-ink-500">Belum ada jurnal.</p>}
          <ul className="mt-2 space-y-1.5">
            {journals.map((j) => (
              <li key={j.id}>
                <label className="flex gap-2 rounded-xl p-2 text-sm hover:bg-sand-50">
                  <input type="checkbox" checked={selJ.includes(j.id)} onChange={() => toggle(selJ, setSelJ, j.id)} className="mt-1 h-4 w-4 accent-sea-600" />
                  <span><strong>{fmtDate(j.created_at)}</strong> <span className="line-clamp-2 text-ink-500">{j.content}</span></span>
                </label>
              </li>
            ))}
          </ul>
        </Card>
        <div className="flex justify-between gap-2">
          <Button variant="quiet" onClick={() => setStep("list")}>Batal</Button>
          <Button onClick={() => { setConfirmed(false); setStep("review"); }}>Tinjau</Button>
        </div>
      </div>
    );
  }

  if (step === "review" && option) {
    const ci = checkins.filter((c) => selCi.includes(c.id));
    const js = journals.filter((j) => selJ.includes(j.id));
    return (
      <div className="space-y-4">
        <PageTitle title="Periksa sebelum mengirim" subtitle="Ini persis yang akan dilihat penerima, tidak lebih." />
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Penerima</p>
          <p className="mt-1 font-semibold">{option.label}</p>
          <p className="text-sm text-ink-500">Mereka juga akan melihat nama akunmu ({me.display_name}) dan kelompok usiamu ({me.age_band}).</p>
          <hr className="my-4 border-sand-200" />
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Yang dibagikan</p>
          <ul className="mt-2 space-y-2 text-sm">
            <li>• Cara dihubungi: <strong>{PREFS[pref]}</strong></li>
            <li>• Pesan: {message.trim() ? <q>{message.trim()}</q> : <span className="text-ink-500">tidak ada</span>}</li>
            <li>• Check-in: {ci.length ? ci.map((c) => <div key={c.id} className="ml-3 text-ink-700">{fmtDate(c.created_at)} · {ciSummary(c)}{c.note ? ` · “${c.note}”` : ""}</div>) : <span className="text-ink-500">tidak ada</span>}</li>
            <li>• Jurnal: {js.length ? js.map((j) => <div key={j.id} className="ml-3 whitespace-pre-wrap rounded-lg bg-sand-50 p-2 text-ink-700">{j.content}</div>) : <span className="text-ink-500">tidak ada</span>}</li>
          </ul>
          <hr className="my-4 border-sand-200" />
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Yang TIDAK dibagikan</p>
          <p className="mt-1 text-sm text-ink-700">Check-in, jurnal, dan refleksi lain milikmu, termasuk saran dari mesin.</p>
        </Card>
        {opts && <Notice tone="sand">{opts.notice}</Notice>}
        <Notice tone="sand">
          Petugas membalas sesuai jam layanan mereka. Kalau kamu dalam bahaya sekarang, lihat <Link href="/bantuan" className="font-semibold underline">Bantuan</Link>.
        </Notice>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-sea-600" />
          Saya sudah memeriksa data di atas dan setuju membagikannya kepada penerima ini.
        </label>
        {error && <ErrorBox message={error} />}
        <div className="flex justify-between gap-2">
          <Button variant="quiet" onClick={() => setStep("compose")}>Ubah</Button>
          <Button onClick={send} disabled={!confirmed || sending}>{sending ? "Mengirim…" : "Kirim permintaan"}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageTitle title="Cari dukungan" />
      <Link href="/kalender" className="sapa-row-action"><span className="sapa-row-icon"><Icon name="calendar"/></span><span className="flex-1 font-semibold">Kalender pertemuan</span><Icon name="chevron"/></Link><ServiceBlocked me={me} />
      {error && <ErrorBox message={error} />}
      {!opts && !error && <Loading />}
      {opts && opts.options.length === 0 && <Empty title="Belum ada layanan yang dikonfigurasi untuk sekolahmu" />}
      {opts && me.capabilities?.referral && (
        <ul className="space-y-3">
          {opts.options.map((o) => (
            <li key={o.org_id}>
              <Card>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={o.recipient_kind === "pkpr" ? "dusk" : "sea"}>{o.recipient_kind === "pkpr" ? "Puskesmas" : "Sekolah"}</Badge>
                </div>
                <p className="mt-2 text-xl font-semibold">{o.label}</p>{profiles.find(p=>p.org_id===o.org_id)?.staff.map(s=><Link key={s.id} href={`/dukungan/profil/${s.id}`} className="mt-3 flex items-center gap-3 rounded-2xl bg-sand-50 p-3 hover:bg-sea-50"><StaffAvatar name={s.name}/><div><p className="font-semibold">{s.name}</p><p className="text-xs text-ink-500">{s.role==="counsellor"?"Guru BK":"Tim PKPR"} · Lihat profil</p></div><Icon name="chevron" className="ml-auto"/></Link>)}
                <p className="mt-1 text-sm text-ink-500">{o.description}</p>
                {o.response_expectation && <p className="mt-1 text-xs text-ink-500">{o.response_expectation}</p>}
                {o.open_referral_id ? (
                  <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-sea-50 p-3">
                    <p className="flex-1 text-sm text-sea-900">Kamu sudah punya permintaan aktif ke layanan ini.</p>
                    <Link href={`/dukungan/${o.open_referral_id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-sea-700">
                      Lihat status <Icon name="arrow" size={15} />
                    </Link>
                  </div>
                ) : (
                  <Button className="mt-3" onClick={() => { setTarget(o.org_id); setStep("compose"); }}>
                    Minta dukungan / ajukan pertemuan
                  </Button>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="mine">
        <h2 id="mine" className="mb-2 mt-6 text-lg font-bold">Permintaanmu</h2>
        {mine === null && <Loading />}
        {mine?.length === 0 && <Empty title="Belum ada permintaan" />}
        <ul className="space-y-2">
          {mine?.map((r) => (
            <li key={r.id}>
              <Link href={`/dukungan/${r.id}`} className="flex items-center justify-between rounded-2xl bg-white p-4 ring-1 ring-sand-200 hover:ring-sea-200">
                <span>
                  <span className="block text-sm font-semibold">{r.recipient_kind === "pkpr" ? "Tim PKPR" : "Guru BK"}</span>
                  <span className="text-xs text-ink-500">{fmtDateTime(r.created_at)} · {r.item_count} item dibagikan</span>
                </span>
                <Badge tone="sea">{r.status_label}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
