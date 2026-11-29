"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Empty, ErrorBox, Loading, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { STATUS_LABEL, fmtDateTime } from "@/lib/copy";
import type { ReferralSummary } from "@/lib/types";

const FILTERS = ["", "submitted", "received", "contact_attempted", "follow_up_scheduled", "in_progress", "completed"];

export default function StaffInbox() {
  const [rows, setRows] = useState<ReferralSummary[] | null>(null);
  const [summary, setSummary] = useState<{ open: number; total: number; notice: string } | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setRows(null);
    setError(null);
    api.staffReferrals(status || undefined).then(setRows).catch((e) => setError(e.message));
    api.staffSummary().then(setSummary).catch(() => null);
  }, [status]);
  useEffect(load, [load]);

  return (
    <div>
      <p className="sapa-eyebrow mb-2">Ruang kerja petugas</p><PageTitle title="Permintaan dukungan" subtitle="Hanya permintaan yang ditujukan ke layanan Anda, berisi data yang dipilih sendiri oleh remaja." />
      <Link href="/staff/kalender" className="sapa-premium-action mb-5">Buka agenda layanan</Link>
      {summary && (
        <div className="mb-5 grid grid-cols-2 gap-4 sm:max-w-xl">
          <div className="rounded-[26px] bg-gradient-to-br from-[#e8e2fb] to-[#faf8ff] p-6 ring-1 ring-white shadow-card">
            <p className="text-3xl font-bold">{summary.open}</p>
            <p className="text-xs text-ink-500">Perlu tindak lanjut</p>
          </div>
          <div className="rounded-2xl bg-white p-4 ring-1 ring-sand-200">
            <p className="text-3xl font-bold">{summary.total}</p>
            <p className="text-xs text-ink-500">Total dalam lingkup Anda</p>
          </div>
          <p className="col-span-2 text-[11px] text-ink-500">{summary.notice}</p>
        </div>
      )}
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter status">
        {FILTERS.map((f) => (
          <Button key={f || "all"} variant={status === f ? "primary" : "quiet"} className="min-h-9 px-3 text-xs" onClick={() => setStatus(f)} aria-pressed={status === f}>
            {f ? STATUS_LABEL[f] : "Semua"}
          </Button>
        ))}
      </div>
      {error && <ErrorBox message={error} onRetry={load} />}
      {!rows && !error && <Loading />}
      {rows?.length === 0 && <Empty title="Tidak ada permintaan">Belum ada permintaan dengan status ini.</Empty>}
      {rows && rows.length > 0 && (
        <div className="overflow-x-auto rounded-3xl bg-white/90 ring-1 ring-sand-200 shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-sand-100 text-xs uppercase tracking-wider text-ink-500">
              <tr>
                <th className="px-4 py-3">Pemohon</th>
                <th className="px-4 py-3">Dikirim</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"><span className="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-200">
              {rows.map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-sand-50">
                  <td className="px-4 py-3 font-semibold">
                    {r.requester_label}
                  </td>
                  <td className="px-4 py-3 text-ink-500">{fmtDateTime(r.created_at)}</td>
                  <td className="px-4 py-3 text-ink-500">{r.item_count}</td>
                  <td className="px-4 py-3"><Badge tone="sea">{r.status_label}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/staff/rujukan/${r.id}`} className="inline-flex rounded-full bg-sea-50 px-4 py-2 font-semibold text-sea-900 hover:bg-sea-100">Buka</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
