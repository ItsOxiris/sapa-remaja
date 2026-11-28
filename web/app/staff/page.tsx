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
      <PageTitle title="Permintaan dukungan" subtitle="Hanya permintaan yang ditujukan ke layanan Anda, berisi data yang dipilih sendiri oleh remaja." />
      {summary && (
        <div className="mb-5 grid grid-cols-2 gap-3 sm:max-w-sm">
          <div className="rounded-2xl bg-white p-4 ring-1 ring-sand-200">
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
        <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200">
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
                <tr key={r.id}>
                  <td className="px-4 py-3 font-semibold">
                    {r.requester_label} {r.is_synthetic && <Badge tone="sun">DEMO</Badge>}
                  </td>
                  <td className="px-4 py-3 text-ink-500">{fmtDateTime(r.created_at)}</td>
                  <td className="px-4 py-3 text-ink-500">{r.item_count}</td>
                  <td className="px-4 py-3"><Badge tone="sea">{r.status_label}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/staff/rujukan/${r.id}`} className="font-semibold text-sea-700 underline">Buka</Link>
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
