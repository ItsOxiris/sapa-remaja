"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ServiceBlocked } from "@/components/blocked";
import { Button, Card, ErrorBox, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import { DOMAIN_COPY, SCALE } from "@/lib/copy";
import { useSession } from "@/lib/session";
import { DOMAINS, type CheckInValues, type Domain } from "@/lib/types";

type Step = Domain | "note" | "review" | "done";
const STEPS: Step[] = [...DOMAINS, "note", "review"];

function ScaleInput({
  domain,
  value,
  onChange,
}: {
  domain: Domain;
  value: number | null | undefined;
  onChange: (v: number) => void;
}) {
  const c = DOMAIN_COPY[domain];
  return (
    <fieldset>
      <legend className="text-lg font-semibold leading-snug text-ink-900">{c.question}</legend>
      <div className="mt-5 grid grid-cols-5 gap-2" role="radiogroup" aria-label={c.label}>
        {SCALE.map((n) => {
          const checked = value === n;
          return (
            <label
              key={n}
              className={`flex aspect-square cursor-pointer items-center justify-center rounded-2xl text-lg font-bold ring-1 transition has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-dusk-500 ${
                checked ? "bg-sea-600 text-white ring-sea-600" : "bg-white text-ink-700 ring-sand-300 hover:ring-sea-500"
              }`}
            >
              <input
                type="radio"
                name={domain}
                value={n}
                checked={checked}
                onChange={() => onChange(n)}
                className="sr-only"
                aria-label={`${n} dari 5${n === 1 ? ` (${c.low})` : n === 5 ? ` (${c.high})` : ""}`}
              />
              {n}
            </label>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-xs text-ink-500">
        <span>1 = {c.low}</span>
        <span>5 = {c.high}</span>
      </div>
    </fieldset>
  );
}

export default function CheckInPage() {
  const { me } = useSession();
  const router = useRouter();
  const [i, setI] = useState(0);
  const [vals, setVals] = useState<CheckInValues>({});
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const requestId = useMemo(() => `ci-${crypto.randomUUID()}`, []);

  if (!me.capabilities?.checkins) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Check-in</h1>
        <ServiceBlocked me={me} />
        {me.capabilities?.service && (
          <Notice tone="sand">
            Persetujuan menyimpan check-in belum aktif. Kamu bisa mengaktifkannya di{" "}
            <Link href="/privasi" className="font-semibold underline">Privasi & Persetujuan</Link>.
          </Notice>
        )}
      </div>
    );
  }

  const step = STEPS[i];
  const answered = DOMAINS.filter((d) => vals[d] != null).length;

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      await api.createCheckIn({ ...vals, note: note.trim() || null, client_request_id: requestId });
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <Card className="text-center">
        <p className="text-4xl" aria-hidden>🌊</p>
        <h1 className="mt-2 text-xl font-bold">Tersimpan. Terima kasih sudah meluangkan waktu.</h1>
        <p className="mt-2 text-sm text-ink-500">Check-in ini hanya bisa kamu lihat sendiri di Riwayat.</p>
        <div className="mt-5 flex flex-col gap-2">
          <Button onClick={() => router.push("/riwayat")}>Lihat riwayat</Button>
          <Button variant="ghost" onClick={() => router.push("/beranda")}>Kembali ke beranda</Button>
        </div>
      </Card>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Check-in</h1>
        <Link href="/beranda" className="rounded-xl px-3 py-2 text-sm text-ink-500 hover:bg-sand-100">
          Batal
        </Link>
      </div>
      <div className="mb-5" aria-hidden>
        <div className="h-1.5 rounded-full bg-sand-200">
          <div className="h-1.5 rounded-full bg-sea-500 transition-all" style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-500" aria-live="polite">
        Langkah {i + 1} dari {STEPS.length}
      </p>

      <Card>
        {DOMAINS.includes(step as Domain) && (
          <ScaleInput
            domain={step as Domain}
            value={vals[step as Domain]}
            onChange={(v) => setVals((s) => ({ ...s, [step]: v }))}
          />
        )}

        {step === "note" && (
          <div>
            <label htmlFor="note" className="text-lg font-semibold">
              Ada yang ingin kamu tambahkan? <span className="font-normal text-ink-500">(opsional)</span>
            </label>
            <p className="mt-1 text-sm text-ink-500">Misalnya “minggu ujian”. Catatan ini hanya untukmu.</p>
            <textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              rows={4}
              className="mt-3 w-full rounded-2xl border border-sand-300 bg-sand-50 p-3 text-sm"
            />
          </div>
        )}

        {step === "review" && (
          <div>
            <h2 className="text-lg font-semibold">Periksa sebelum disimpan</h2>
            <p className="mt-1 text-sm text-ink-500">Ini catatan refleksi pribadi, bukan tes kesehatan.</p>
            <dl className="mt-4 divide-y divide-sand-200">
              {DOMAINS.map((d, idx) => (
                <div key={d} className="flex items-center justify-between py-2.5">
                  <dt className="text-sm text-ink-700">{DOMAIN_COPY[d].label}</dt>
                  <dd className="flex items-center gap-3">
                    <span className="text-sm font-semibold">{vals[d] ?? <span className="font-normal text-ink-500">dilewati</span>}</span>
                    <button onClick={() => setI(idx)} className="text-xs font-semibold text-sea-700 underline">
                      Ubah
                    </button>
                  </dd>
                </div>
              ))}
              <div className="py-2.5">
                <dt className="text-sm text-ink-700">Catatan</dt>
                <dd className="mt-1 text-sm">{note.trim() || <span className="text-ink-500">—</span>}</dd>
              </div>
            </dl>
            {answered === 0 && (
              <Notice tone="sand">Semua pertanyaan dilewati. Kamu tetap boleh menyimpan atau membatalkan.</Notice>
            )}
            {error && <div className="mt-3"><ErrorBox message={error} /></div>}
          </div>
        )}
      </Card>

      <div className="mt-4 flex items-center justify-between gap-2">
        <Button variant="quiet" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0}>
          Kembali
        </Button>
        {step === "review" ? (
          <Button onClick={submit} disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan check-in"}
          </Button>
        ) : (
          <div className="flex gap-2">
            {DOMAINS.includes(step as Domain) && (
              <Button
                variant="ghost"
                onClick={() => {
                  setVals((s) => ({ ...s, [step]: null }));
                  setI((x) => x + 1);
                }}
              >
                Lewati
              </Button>
            )}
            <Button onClick={() => setI((x) => x + 1)}>Lanjut</Button>
          </div>
        )}
      </div>
    </div>
  );
}
