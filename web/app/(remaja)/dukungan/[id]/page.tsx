"use client";
import Link from "next/link";
import {AppointmentPanel} from "@/components/appointments";
import {useSession} from "@/lib/session";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { SharePacket, StatusHeader, StatusHistory } from "@/components/referral-view";
import { Button, ErrorBox, Loading, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import type { Referral } from "@/lib/types";

export default function ReferralStatus() {
  const {me}=useSession();
  const { id } = useParams<{ id: string }>();
  const [r, setR] = useState<Referral | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api.referral(id).then(setR).catch((e) => setError(e.message));
  }, [id]);
  useEffect(load, [load]);

  async function cancel() {
    if (!confirm("Batalkan permintaan ini?")) return;
    try {
      setR(await api.cancelReferral(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal.");
    }
  }

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!r) return <Loading />;
  return (
    <div className="space-y-4">
      <Link href="/dukungan" className="text-sm font-semibold text-sea-700">← Semua permintaan</Link>
      <StatusHeader r={r} />
      <Notice tone="sand">{r.delivery_notice}</Notice>
      {me.demo_mode&&me.is_synthetic&&me.capabilities?.service&&<AppointmentPanel id={r.id} open={!["completed","cancelled_by_user","closed_by_service"].includes(r.status)}/>}
      <StatusHistory r={r} />
      <SharePacket r={r} />
      <p className="text-xs text-ink-500">Dibagikan dengan persetujuan berbagi v{r.consent_version}. Setiap akses petugas tercatat.</p>
      {["submitted", "received"].includes(r.status) && (
        <Button variant="quiet" onClick={cancel}>Batalkan permintaan</Button>
      )}
    </div>
  );
}
