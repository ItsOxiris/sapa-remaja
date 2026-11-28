"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, ErrorBox, Loading, Notice, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { CONSENT_STATE, PURPOSE_COPY } from "@/lib/copy";
import { useSession } from "@/lib/session";
import type { ConsentState, Purpose } from "@/lib/types";

const TOGGLEABLE: Purpose[] = ["checkins", "journal_storage", "journal_nlp", "visual_processing"];

export default function Privasi() {
  const { me, refresh } = useSession();
  const [consents, setConsents] = useState<ConsentState[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [effect, setEffect] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [deleted, setDeleted] = useState<Record<string, unknown> | null>(null);

  const load = useCallback(() => {
    api.consents().then(setConsents).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function change(p: Purpose, grant: boolean) {
    if (!grant && !confirm(`Tarik persetujuan "${PURPOSE_COPY[p].title}"?`)) return;
    setBusy(p);
    setError(null);
    setEffect(null);
    try {
      const r = grant ? await api.grantConsent(p) : await api.withdrawConsent(p);
      setEffect(r.effect ?? (grant ? "Persetujuan diberikan." : "Persetujuan ditarik."));
      load();
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal.");
    } finally {
      setBusy(null);
    }
  }

  async function exportData() {
    const data = await api.exportData().catch((e) => {
      setError(e.message);
      return null;
    });
    if (!data) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "sapa-data-saya.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function deleteAll() {
    if (!confirm("Hapus akun dan data pribadimu? Tindakan ini tidak bisa dibatalkan.")) return;
    try {
      const r = await api.requestDeletion();
      setDeleted(r.result_summary);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal.");
    }
  }

  if (deleted) {
    const s = deleted as { removed: Record<string, number>; retention_note: string };
    return (
      <Card>
        <h1 className="text-xl font-bold">Akunmu sudah dihapus</h1>
        <p className="mt-2 text-sm text-ink-700">
          Dihapus: {s.removed.checkins} check-in, {s.removed.journal_entries} jurnal, dan {s.removed.unopened_referrals} permintaan yang belum dibuka.
        </p>
        <Notice tone="sand" title="Yang masih tersimpan & alasannya">
          <ul className="list-disc pl-4">
            <li>Catatan persetujuan, sebagai bukti hukum (tanpa isi pribadimu).</li>
            <li>Jejak audit, untuk akuntabilitas (tanpa isi sensitif).</li>
            <li>{s.retention_note}</li>
          </ul>
        </Notice>
        <Link href="/" className="mt-4 inline-block font-semibold text-sea-700 underline">Kembali ke awal</Link>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <PageTitle title="Privasi & Persetujuan" subtitle="Kamu yang mengendalikan datamu. Tidak ada pilihan yang tersembunyi." />
      <Notice tone="sea" title="Ringkasnya">
        <ul className="list-disc space-y-1 pl-4">
          <li>Check-in dan jurnal hanya bisa kamu lihat sendiri.</li>
          <li>Guru BK atau PKPR hanya melihat apa yang kamu pilih saat meminta dukungan.</li>
          <li>Admin sistem tidak bisa membaca jurnalmu.</li>
          <li>Kalau kamu melewatkan check-in, itu tidak dianggap tanda apa pun.</li>
          <li>Tidak ada iklan, pelacak, atau perbandingan dengan teman.</li>
        </ul>
      </Notice>

      {me.age_band !== "18-19" && (
        <Notice tone="dusk">
          Karena usiamu di bawah 18 tahun, persetujuan orang tua/wali diperlukan (status: <strong>{me.guardian_status}</strong>), dan analisis pola otomatis dimatikan sampai ada kajian hukum. Orang tua/wali tidak otomatis bisa membaca jurnalmu.
        </Notice>
      )}

      {error && <ErrorBox message={error} />}
      {effect && <Notice tone="sand" title="Perubahan tersimpan">{effect}</Notice>}
      {!consents && !error && <Loading />}

      {consents && (
        <section aria-labelledby="consents-h">
          <h2 id="consents-h" className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-ink-500">Persetujuan</h2>
          <ul className="divide-y divide-sand-200 overflow-hidden rounded-[24px] bg-white shadow-card ring-1 ring-sand-200/70">
            {consents.map((c) => {
              const canToggle = TOGGLEABLE.includes(c.purpose) && !!me.capabilities?.service;
              const granted = c.state === "granted";
              return (
                <li key={c.purpose} className="px-4 py-3.5">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{PURPOSE_COPY[c.purpose].title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-500">{PURPOSE_COPY[c.purpose].desc}</p>
                      {c.text && (
                        <details className="mt-1 text-xs text-ink-500">
                          <summary className="font-semibold text-sea-700">Baca teks persetujuan (v{c.current_version})</summary>
                          <p className="mt-1 leading-relaxed">{c.text}</p>
                        </details>
                      )}
                    </div>
                    {canToggle ? (
                      <button
                        role="switch"
                        aria-checked={granted}
                        aria-label={PURPOSE_COPY[c.purpose].title}
                        disabled={busy === c.purpose}
                        onClick={() => change(c.purpose, !granted)}
                        className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-50 ${granted ? "bg-sea-600" : "bg-sand-300"}`}
                      >
                        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all duration-200 ${granted ? "left-[22px]" : "left-0.5"}`} />
                      </button>
                    ) : (
                      <Badge tone={granted ? "sea" : "sand"}>{CONSENT_STATE[c.state] ?? c.state}</Badge>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Card>
        <p className="font-semibold">Datamu</p>
        <p className="mt-1 text-sm text-ink-500">Unduh salinan semua datamu, atau hapus akun beserta isinya.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={exportData}>Unduh data</Button>
          <Button variant="quiet" onClick={deleteAll}>Hapus akun</Button>
        </div>
        <p className="mt-2 text-xs text-ink-500">
          Penghapusan bersifat permanen dan tidak bisa dibatalkan.
        </p>
      </Card>
    </div>
  );
}
