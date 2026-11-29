"use client";
import Link from "next/link";
import {AppointmentPanel} from "@/components/appointments";
import {useSession} from "@/lib/session";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { SharePacket, StatusHeader, StatusHistory } from "@/components/referral-view";
import { Button, Card, ErrorBox, Loading, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import { NOTE_CATEGORIES, STAFF_NEXT, STATUS_LABEL } from "@/lib/copy";
import type { Referral } from "@/lib/types";

export default function StaffReferral() {
  const {me}=useSession();
  const { id } = useParams<{ id: string }>();
  const [r, setR] = useState<Referral | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [to, setTo] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [ok, setOk] = useState<string | null>(null);

  const load = useCallback(() => {
    api.staffReferral(id).then(setR).catch((e) => setError(e.message));
  }, [id]);
  useEffect(load, [load]);

  async function update() {
    if (!to) return;
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      const next = await api.staffEvent(id, to, note || null);
      setR(next);
      setOk(`Status diperbarui: ${STATUS_LABEL[to]}`);
      setTo("");
      setNote("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal.");
    } finally {
      setSaving(false);
    }
  }

  if (error && !r) return <ErrorBox message={error} onRetry={load} />;
  if (!r) return <Loading />;
  const next = STAFF_NEXT[r.status] ?? [];
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <Link href="/staff/permintaan" className="text-sm font-semibold text-sea-700">← Kembali ke daftar</Link>
        <StatusHeader r={r} staffView />
        <SharePacket r={r} staffView />
        <Notice tone="sand">
          Anda hanya melihat data yang dipilih remaja. Jurnal lain, riwayat check-in lengkap, dan keluaran AI tidak
          tersedia bagi petugas. Persetujuan berbagi v{r.consent_version}.
        </Notice>
      </div>
      <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Card>
          <p className="sapa-eyebrow">Tindakan layanan</p><h2 className="mt-2 text-xl font-bold">Catat tindak lanjut</h2>
          {next.length === 0 ? (
            <p className="mt-2 text-sm text-ink-500">Permintaan ini sudah ditutup.</p>
          ) : (
            <>
              <label htmlFor="to" className="mt-3 block text-sm font-semibold">Status baru</label>
              <select id="to" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 w-full rounded-xl border border-sand-300 bg-white p-2.5 text-sm">
                <option value="">Pilih…</option>
                {next.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
              <label htmlFor="note" className="mt-3 block text-sm font-semibold">Kategori catatan (opsional)</label>
              <select id="note" value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 w-full rounded-xl border border-sand-300 bg-white p-2.5 text-sm">
                <option value="">—</option>
                {Object.entries(NOTE_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <p className="mt-2 text-[11px] text-ink-500">
                Catatan teks bebas dan diagnosis tidak tersedia di aplikasi ini. Catatan klinis mengikuti sistem dan
                kebijakan layanan Anda.
              </p>
              <Button className="mt-3 w-full" onClick={update} disabled={!to || saving}>
                {saving ? "Menyimpan…" : "Simpan status"}
              </Button>
            </>
          )}
          {ok && <p className="mt-2 text-sm text-sea-700" role="status">{ok}</p>}
          {error && <div className="mt-2"><ErrorBox message={error} /></div>}
        </Card>
        {me.demo_mode&&me.is_synthetic&&<AppointmentPanel id={r.id} staff open={!["completed","cancelled_by_user","closed_by_service"].includes(r.status)}/>}
        <StatusHistory r={r} />
      </div>
    </div>
  );
}
