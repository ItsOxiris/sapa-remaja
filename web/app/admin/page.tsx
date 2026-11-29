"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Badge, Button, Card, ErrorBox, Loading, Logo, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import { PURPOSE_COPY, fmtDateTime } from "@/lib/copy";
import { useSession } from "@/lib/session";
import type { AdminOrg, AuditEvent, ConsentVersion, Flag, PartnerContact, Purpose, Staff } from "@/lib/types";

const TABS = [
  ["ringkasan", "Ringkasan"],
  ["flags", "Feature Flags"],
  ["org", "Organisasi"],
  ["staf", "Pengguna & Peran"],
  ["persetujuan", "Persetujuan"],
  ["kontak", "Kontak Dukungan"],
  ["demo", "Konfirmasi Wali"],
  ["audit", "Audit Log"],
  ["retensi", "Retensi"],
] as const;
type Tab = (typeof TABS)[number][0];

function useLoad<T>(fn: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    setError(null);
    fn().then(setData).catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(load, [load]);
  return { data, error, load };
}

function Section({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div>
      <h1 className="text-xl font-bold">{title}</h1>
      {sub && <p className="mt-1 max-w-2xl text-sm text-ink-500">{sub}</p>}
      <div className="mt-5 space-y-4">{children}</div>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-sand-200">
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-ink-500">{label}</p>
    </div>
  );
}

function Overview() {
  const m = useLoad(api.metrics);
  const f = useLoad(api.flags);
  if (m.error) return <ErrorBox message={m.error} />;
  if (!m.data || !f.data) return <Loading />;
  const on = f.data.filter((x) => x.effective).length;
  return (
    <Section title="Ringkasan operasional" sub="Angka agregat saja. Kelompok kecil (<5) disembunyikan. Tidak ada peringkat sekolah atau siswa.">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Check-in tercatat" value={m.data.synthetic_checkins} />
        <Kpi label="Permintaan dukungan" value={m.data.referrals} />
        <Kpi label="Akses AI yang diblokir gerbang" value={m.data.gated_ai_attempts_blocked} />
        <Kpi label="Flag aktif" value={`${on}/${f.data.length}`} />
      </div>
      <Notice tone="sand">{String(m.data.notice)}</Notice>
      <Notice tone="dusk" title="Akses admin dibatasi">
        Admin tidak bisa membaca jurnal, check-in, atau isi paket rujukan. Akses darurat (break-glass) belum
        dirancang dan memerlukan persetujuan terpisah.
      </Notice>
    </Section>
  );
}

function FlagRow({ f, onDone }: { f: Flag; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [ref, setRef] = useState("");
  const [by, setBy] = useState("");
  const [date, setDate] = useState("");
  const [err, setErr] = useState<string | null>(null);
  async function save(enabled: boolean) {
    setErr(null);
    try {
      await api.patchFlag(f.key, enabled ? { enabled, approval_reference: ref, approved_by: by, review_date: date } : { enabled });
      setOpen(false);
      onDone();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal.");
    }
  }
  return (
    <li className="rounded-2xl bg-white p-4 ring-1 ring-sand-200">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-sm font-semibold">{f.key}</p>
          <p className="mt-0.5 text-sm text-ink-500">{f.description}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone={f.effective ? "sea" : "sand"}>{f.effective ? "Aktif" : "Nonaktif"}</Badge>
            {f.legal_gated && <Badge tone="dusk">Butuh persetujuan</Badge>}
            {f.hard_locked && <Badge tone="sun">🔒 Terkunci gerbang hukum</Badge>}
          </div>
          {f.approval_reference && <p className="mt-1 text-xs text-ink-500">Ref: {f.approval_reference} · {f.approved_by} · review {f.review_date}</p>}
        </div>
        {f.enabled ? (
          <Button variant="quiet" className="min-h-9 px-3 text-xs" onClick={() => save(false)}>Matikan</Button>
        ) : (
          <Button variant="secondary" className="min-h-9 px-3 text-xs" onClick={() => (f.legal_gated ? setOpen(!open) : save(true))}>
            Aktifkan…
          </Button>
        )}
      </div>
      {open && (
        <div className="mt-3 grid gap-2 rounded-xl bg-sand-50 p-3 sm:grid-cols-3">
          <input aria-label="Referensi persetujuan" placeholder="Referensi persetujuan" value={ref} onChange={(e) => setRef(e.target.value)} className="rounded-lg border border-sand-300 p-2 text-sm" />
          <input aria-label="Disetujui oleh" placeholder="Disetujui oleh" value={by} onChange={(e) => setBy(e.target.value)} className="rounded-lg border border-sand-300 p-2 text-sm" />
          <input aria-label="Tanggal review" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-sand-300 p-2 text-sm" />
          <Button className="sm:col-span-3" onClick={() => save(true)}>Aktifkan dengan persetujuan ini</Button>
        </div>
      )}
      {err && <p className="mt-2 text-sm font-semibold text-dusk-700" role="alert">{err}</p>}
    </li>
  );
}

function Flags() {
  const { data, error, load } = useLoad(api.flags);
  return (
    <Section title="Feature flags" sub="Diterapkan di server. Flag sensitif butuh referensi persetujuan. Flag profil anak di bawah 18 terkunci sampai SAPA_LEGAL_GATE_CLEARED=true diset setelah kajian hukum PP 17/2025 Pasal 19.">
      {error && <ErrorBox message={error} />}
      {!data ? <Loading /> : <ul className="space-y-2">{data.map((f) => <FlagRow key={f.key} f={f} onDone={load} />)}</ul>}
    </Section>
  );
}

function Orgs() {
  const { data, error, load } = useLoad(api.orgs);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"school" | "puskesmas">("school");
  const pusk = data?.filter((o) => o.kind === "puskesmas") ?? [];
  const [catchment, setCatchment] = useState("");
  async function add() {
    await api.createOrg({ name, kind, catchment_puskesmas_id: kind === "school" ? catchment || pusk[0]?.id : null }).catch(() => null);
    setName("");
    load();
  }
  const nameOf = (id: string | null) => data?.find((o: AdminOrg) => o.id === id)?.name ?? "—";
  return (
    <Section title="Organisasi" sub="Sekolah mitra dan Puskesmas beserta wilayah kerjanya.">
      {error && <ErrorBox message={error} />}
      <Card className="p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-sand-100 text-xs uppercase text-ink-500"><tr><th className="p-3">Nama</th><th className="p-3">Jenis</th><th className="p-3">Wilayah kerja</th></tr></thead>
          <tbody className="divide-y divide-sand-200">
            {data?.map((o) => <tr key={o.id}><td className="p-3 font-semibold">{o.name}</td><td className="p-3">{o.kind === "school" ? "Sekolah" : "Puskesmas"}</td><td className="p-3 text-ink-500">{o.kind === "school" ? nameOf(o.catchment_puskesmas_id) : "—"}</td></tr>)}
          </tbody>
        </table>
      </Card>
      <Card>
        <p className="font-semibold">Tambah organisasi</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-4">
          <input aria-label="Nama" placeholder="Nama" value={name} onChange={(e) => setName(e.target.value)} className="rounded-lg border border-sand-300 p-2 text-sm sm:col-span-2" />
          <select aria-label="Jenis" value={kind} onChange={(e) => setKind(e.target.value as "school" | "puskesmas")} className="rounded-lg border border-sand-300 p-2 text-sm"><option value="school">Sekolah</option><option value="puskesmas">Puskesmas</option></select>
          {kind === "school" && <select aria-label="Puskesmas wilayah" value={catchment} onChange={(e) => setCatchment(e.target.value)} className="rounded-lg border border-sand-300 p-2 text-sm">{pusk.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
        </div>
        <Button className="mt-3" onClick={add} disabled={name.trim().length < 3}>Tambah</Button>
      </Card>
    </Section>
  );
}

function StaffTab() {
  const { data, error, load } = useLoad(api.staff);
  const orgs = useLoad(api.orgs);
  const [f, setF] = useState({ handle: "", display_name: "", role: "counsellor" as "counsellor" | "pkpr", org_id: "" });
  const [err, setErr] = useState<string | null>(null);
  async function invite() {
    setErr(null);
    try {
      await api.inviteStaff({ ...f, org_id: f.org_id || orgs.data?.find((o) => o.kind === (f.role === "pkpr" ? "puskesmas" : "school"))?.id || "" });
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal.");
    }
  }
  const orgName = (id: string | null) => orgs.data?.find((o) => o.id === id)?.name ?? "—";
  return (
    <Section title="Pengguna & peran" sub="Undang atau nonaktifkan akun petugas. Menonaktifkan akun langsung mencabut sesinya.">
      {error && <ErrorBox message={error} />}
      <Card className="p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-sand-100 text-xs uppercase text-ink-500"><tr><th className="p-3">Nama</th><th className="p-3">Peran</th><th className="p-3">Organisasi</th><th className="p-3">Status</th><th className="p-3" /></tr></thead>
          <tbody className="divide-y divide-sand-200">
            {data?.map((s: Staff) => (
              <tr key={s.id}>
                <td className="p-3"><span className="font-semibold">{s.display_name}</span><span className="block font-mono text-xs text-ink-500">{s.handle}</span></td>
                <td className="p-3">{s.role}</td>
                <td className="p-3 text-ink-500">{orgName(s.org_id)}</td>
                <td className="p-3"><Badge tone={s.status === "active" ? "sea" : "sand"}>{s.status}</Badge></td>
                <td className="p-3 text-right">{s.role !== "admin" && <Button variant="quiet" className="min-h-8 px-3 text-xs" onClick={() => api.setStaffStatus(s.id, s.status === "active" ? "disabled" : "active").then(load)}>{s.status === "active" ? "Nonaktifkan" : "Aktifkan"}</Button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card>
        <p className="font-semibold">Undang petugas</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-4">
          <input aria-label="Handle" placeholder="handle (a-z, 0-9, _)" value={f.handle} onChange={(e) => setF({ ...f, handle: e.target.value })} className="rounded-lg border border-sand-300 p-2 text-sm" />
          <input aria-label="Nama" placeholder="Nama tampilan" value={f.display_name} onChange={(e) => setF({ ...f, display_name: e.target.value })} className="rounded-lg border border-sand-300 p-2 text-sm" />
          <select aria-label="Peran" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as "counsellor" | "pkpr", org_id: "" })} className="rounded-lg border border-sand-300 p-2 text-sm"><option value="counsellor">Guru BK</option><option value="pkpr">PKPR</option></select>
          <select aria-label="Organisasi" value={f.org_id} onChange={(e) => setF({ ...f, org_id: e.target.value })} className="rounded-lg border border-sand-300 p-2 text-sm">
            {orgs.data?.filter((o) => o.kind === (f.role === "pkpr" ? "puskesmas" : "school")).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>
        <Button className="mt-3" onClick={invite}>Undang</Button>
        {err && <p className="mt-2 text-sm text-dusk-700" role="alert">{err}</p>}
      </Card>
    </Section>
  );
}

function Consents() {
  const { data, error, load } = useLoad(api.consentVersions);
  const [purpose, setPurpose] = useState<Purpose>("service");
  const [text, setText] = useState("");
  return (
    <Section title="Versi teks persetujuan" sub="Menerbitkan versi baru membuat persetujuan lama berstatus 'perlu diperbarui', sehingga pengguna diminta menyetujui ulang.">
      {error && <ErrorBox message={error} />}
      <ul className="space-y-2">
        {data?.map((c: ConsentVersion) => (
          <li key={c.id} className="rounded-2xl bg-white p-4 ring-1 ring-sand-200">
            <div className="flex items-center gap-2"><span className="font-semibold">{PURPOSE_COPY[c.purpose]?.title}</span><Badge>v{c.version}</Badge>{c.is_current && <Badge tone="sea">Berlaku</Badge>}</div>
            <p className="mt-1 text-sm text-ink-500">{c.text}</p>
          </li>
        ))}
      </ul>
      <Card>
        <p className="font-semibold">Terbitkan versi baru</p>
        <select aria-label="Tujuan" value={purpose} onChange={(e) => setPurpose(e.target.value as Purpose)} className="mt-2 rounded-lg border border-sand-300 p-2 text-sm">
          {Object.keys(PURPOSE_COPY).map((p) => <option key={p} value={p}>{PURPOSE_COPY[p].title}</option>)}
        </select>
        <textarea aria-label="Teks" rows={3} value={text} onChange={(e) => setText(e.target.value)} className="mt-2 w-full rounded-lg border border-sand-300 p-2 text-sm" />
        <Button className="mt-2" disabled={text.trim().length < 10} onClick={() => api.publishConsent(purpose, text).then(() => { setText(""); load(); })}>Terbitkan</Button>
      </Card>
    </Section>
  );
}

function Contacts() {
  const { data, error, load } = useLoad(api.partnerContacts);
  const [label, setLabel] = useState("");
  const [route, setRoute] = useState("");
  const [by, setBy] = useState("");
  return (
    <Section title="Kontak dukungan" sub="Kontak hanya tampil ke remaja setelah diverifikasi mitra. Jangan masukkan nomor yang belum dikonfirmasi langsung oleh layanannya.">
      {error && <ErrorBox message={error} />}
      <ul className="space-y-2">
        {data?.map((c: PartnerContact) => (
          <li key={c.id} className="flex items-center justify-between rounded-2xl bg-white p-4 ring-1 ring-sand-200">
            <div><p className="font-semibold">{c.label}</p><p className="text-xs text-ink-500">{c.contact_route ?? "Belum ada rute kontak"} · {c.kind}</p></div>
            <Badge tone={c.verified ? "sea" : "sand"}>{c.verified ? `Terverifikasi oleh ${c.verified_by}` : "Belum diverifikasi"}</Badge>
          </li>
        ))}
      </ul>
      <Card>
        <p className="font-semibold">Tambah kontak bantuan</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          <input aria-label="Label" placeholder="Label" value={label} onChange={(e) => setLabel(e.target.value)} className="rounded-lg border border-sand-300 p-2 text-sm" />
          <input aria-label="Rute kontak" placeholder="Rute kontak" value={route} onChange={(e) => setRoute(e.target.value)} className="rounded-lg border border-sand-300 p-2 text-sm" />
          <input aria-label="Diverifikasi oleh" placeholder="Diverifikasi oleh (nama mitra)" value={by} onChange={(e) => setBy(e.target.value)} className="rounded-lg border border-sand-300 p-2 text-sm" />
        </div>
        <Button className="mt-2" disabled={label.length < 2} onClick={() => api.addPartnerContact({ kind: "urgent_help", label, contact_route: route || null, verified_by: by || null }).then(() => { setLabel(""); setRoute(""); setBy(""); load(); })}>Simpan</Button>
      </Card>
    </Section>
  );
}

function GuardianDemo() {
  const { data, error, load } = useLoad(api.demoAdolescents);
  return (
    <Section title="Konfirmasi wali" sub="Catat hasil verifikasi orang tua/wali yang dilakukan sekolah untuk pengguna di bawah 18 tahun (PP 17/2025 Pasal 9). Tidak menampilkan data kesejahteraan.">
      {error && <ErrorBox message={error} />}
      <ul className="space-y-2">
        {data?.filter((u) => u.age_band !== "18-19").map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-4 ring-1 ring-sand-200">
            <div><p className="font-semibold">{u.display_name}</p><p className="text-xs text-ink-500">Usia {u.age_band} · wali: <strong>{u.guardian_status}</strong></p></div>
            <div className="flex gap-1.5">
              {(["pending", "confirmed", "refused"] as const).map((s) => (
                <Button key={s} variant={u.guardian_status === s ? "primary" : "quiet"} className="min-h-8 px-3 text-xs" onClick={() => api.setGuardian(u.id, s).then(load)}>{s}</Button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Audit() {
  const [filter, setFilter] = useState("");
  const [rows, setRows] = useState<AuditEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setRows(null);
    api.audit(filter || undefined).then(setRows).catch((e) => setError(e.message));
  }, [filter]);
  return (
    <Section title="Audit log" sub="Siapa melakukan apa, terhadap objek apa. Tidak menyimpan isi data sensitif.">
      <div className="flex flex-wrap gap-2">
        {["", "staff.", "referral.", "consent.", "ai.", "admin.", "privacy.", "auth."].map((f) => (
          <Button key={f || "all"} variant={filter === f ? "primary" : "quiet"} className="min-h-8 px-3 text-xs" onClick={() => setFilter(f)}>{f || "Semua"}</Button>
        ))}
      </div>
      {error && <ErrorBox message={error} />}
      {!rows ? <Loading /> : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-sand-100 uppercase text-ink-500"><tr><th className="p-2.5">Waktu</th><th className="p-2.5">Peran</th><th className="p-2.5">Aksi</th><th className="p-2.5">Objek</th><th className="p-2.5">Hasil</th><th className="p-2.5">Detail</th></tr></thead>
            <tbody className="divide-y divide-sand-200">
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap p-2.5">{fmtDateTime(a.created_at)}</td>
                  <td className="p-2.5">{a.actor_role ?? "sistem"}</td>
                  <td className="p-2.5 font-mono">{a.action}</td>
                  <td className="p-2.5 font-mono text-ink-500">{a.object_type}{a.object_ref ? `:${a.object_ref.slice(0, 8)}` : ""}</td>
                  <td className="p-2.5"><Badge tone={a.outcome === "success" ? "sea" : "dusk"}>{a.outcome}</Badge></td>
                  <td className="p-2.5 text-ink-500">{a.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </Section>
  );
}

function Retention() {
  const rows = [
    ["Check-in", "Menunggu kebijakan mitra", "Dihapus saat pengguna menghapus akun"],
    ["Jurnal & saran tema", "Menunggu kebijakan mitra", "Dihapus saat pengguna menghapus akun; saran tema dihapus saat persetujuan NLP ditarik"],
    ["Paket rujukan (sudah dibuka layanan)", "Mengikuti kebijakan mitra", "Dilepas dari akun saat akun dihapus"],
    ["Catatan persetujuan", "Mengikuti ketentuan hukum", "Disimpan sebagai bukti"],
    ["Audit log", "Menunggu kebijakan mitra", "Tidak berisi data sensitif"],
    ["Foto / data wajah", "Tidak disimpan sama sekali", "Fitur foto belum tersedia"],
  ];
  return (
    <Section title="Konfigurasi retensi" sub="Jangka waktu retensi ditetapkan bersama mitra dan konsultan hukum.">
      <Card className="p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-sand-100 text-xs uppercase text-ink-500"><tr><th className="p-3">Data</th><th className="p-3">Periode</th><th className="p-3">Perilaku sistem</th></tr></thead>
          <tbody className="divide-y divide-sand-200">{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={`p-3 ${i ? "text-ink-500" : "font-semibold"}`}>{c}</td>)}</tr>)}</tbody>
        </table>
      </Card>
    </Section>
  );
}

export default function AdminPage() {
  const { me, logout } = useSession();
  const [tab, setTab] = useState<Tab>("ringkasan");
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="bg-ink-900 text-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0">
        <div className="px-5 py-5">
          <div className="flex items-center gap-3"><Logo compact className="h-10" /><p className="text-lg font-extrabold leading-tight">SAPA Remaja<span className="block text-xs font-semibold uppercase tracking-[.14em] text-sun-500">Admin</span></p></div>
          <p className="mt-0.5 text-xs text-white/60">{me.display_name}</p>
        </div>
        <nav aria-label="Menu admin" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
          {TABS.map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              aria-current={tab === k ? "page" : undefined}
              className={`whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${tab === k ? "bg-sun-500 text-ink-900" : "text-white/75 hover:bg-white/10 hover:text-white"}`}
            >
              {label}
            </button>
          ))}
          <button onClick={logout} className="whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-sm text-white/60 hover:bg-white/10 md:mt-4">Keluar</button>
        </nav>
      </aside>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 p-5 md:p-10">
        {tab === "ringkasan" && <Overview />}
        {tab === "flags" && <Flags />}
        {tab === "org" && <Orgs />}
        {tab === "staf" && <StaffTab />}
        {tab === "persetujuan" && <Consents />}
        {tab === "kontak" && <Contacts />}
        {tab === "demo" && <GuardianDemo />}
        {tab === "audit" && <Audit />}
        {tab === "retensi" && <Retention />}
      </main>
    </div>
  );
}
