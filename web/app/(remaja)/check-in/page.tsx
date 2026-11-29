"use client";
import Link from "next/link";
import {SupportAfterCheckin} from "@/components/appointments";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ServiceBlocked } from "@/components/blocked";
import { DOMAIN_ICON, DOMAIN_TINT, Icon } from "@/components/icons";
import { Button, Card, ErrorBox, Loading, Notice } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { DOMAIN_COPY, SCALE, fmtDateTime, todayNotePrompt } from "@/lib/copy";
import { useSession } from "@/lib/session";
import { DOMAINS, type CheckIn, type CheckInValues, type Domain } from "@/lib/types";

const FACES = ["😞", "🙁", "😐", "🙂", "😄"];
const LEVELS = ["1", "2", "3", "4", "5"];

type Step = Domain | "note" | "review";
const STEPS: Step[] = [...DOMAINS, "note", "review"];
const isDomain = (s: Step): s is Domain => (DOMAINS as readonly string[]).includes(s);

function ScaleInput({ domain, value, onChange }: { domain: Domain; value: number | null | undefined; onChange: (v: number) => void }) {
  const c = DOMAIN_COPY[domain];
  return (
    <fieldset className="sapa-mood-question min-w-0">
      <div className="flex items-center justify-center gap-2">
        <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${DOMAIN_TINT[domain]}`}>
          <Icon name={DOMAIN_ICON[domain]} size={24} />
        </span>
        <span className="text-xs font-bold uppercase tracking-wider text-ink-500">{c.label}</span>
      </div>
      <legend className="sr-only">{c.question}</legend>
      <p className="sapa-question-title mx-auto mt-6 max-w-lg text-center font-semibold text-ink-900" aria-hidden>
        {c.question}
      </p>
      <div className="sapa-mood-grid mt-9 grid grid-cols-5 gap-1.5 sm:gap-3" role="radiogroup" aria-label={c.label}>
        {SCALE.map((n) => {
          const checked = value === n;
          return (
            <label
              key={n}
              className={`sapa-mood-choice flex min-w-0 cursor-pointer flex-col items-center justify-center rounded-[18px] font-medium ring-1 transition-all duration-200 hover:-translate-y-1 active:scale-95 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-dusk-500 ${
                checked ? "is-picked bg-white text-sea-900 ring-2 ring-dusk-500" : "bg-white/90 text-ink-700 ring-white hover:bg-sea-50 hover:ring-sea-300"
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
              <span className="check-face text-[clamp(1.5rem,5vw,2.7rem)] leading-none" aria-hidden>{FACES[n-1]}</span>
              <span className="sr-only">{LEVELS[n-1]}</span>
            </label>
          );
        })}
      </div>
      <div className="mt-4 flex justify-between gap-4 text-xs font-medium text-ink-500"><span>{c.low}</span><span className="text-right">{c.high}</span></div><p className="mt-5 min-h-6 text-center text-sm font-medium text-sea-900" aria-live="polite">{value==null?"Pilih yang paling sesuai":value===1?c.low:value===5?c.high:`Pilihan ${value} dari 5`}</p>
    </fieldset>
  );
}

function AlreadyToday({ today, onEdit }: { today: CheckIn; onEdit: () => void }) {
  return (
    <div className="space-y-4">
      <Card className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sea-50 text-sea-600">
          <Icon name="check" size={28} />
        </span>
        <h1 className="mt-3 text-xl font-bold">Kamu sudah check-in hari ini</h1>
        <p className="mt-1 text-sm text-ink-500">
          Tersimpan {fmtDateTime(today.created_at)}. Check-in bisa dilakukan sekali sehari. Kalau ada yang ingin diubah,
          kamu bisa memperbarui jawaban hari ini.
        </p>
        <ul className="mt-5 grid grid-cols-3 gap-2 text-left">
          {DOMAINS.map((d) => (
            <li key={d} className="rounded-2xl bg-sand-50 p-3 ring-1 ring-sand-200">
              <span className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${DOMAIN_TINT[d]}`}>
                <Icon name={DOMAIN_ICON[d]} size={15} />
              </span>
              <p className="mt-1.5 text-[11px] text-ink-500">{DOMAIN_COPY[d].label}</p>
              <p className="text-lg font-bold">{today[d] ?? <span className="text-sm font-normal text-ink-500">dilewati</span>}</p>
            </li>
          ))}
        </ul>
        {today.note && <p className="mt-3 rounded-2xl bg-sand-50 p-3 text-left text-sm italic text-ink-700">“{today.note}”</p>}
        <div className="mt-5 flex flex-col gap-2">
          <Button onClick={onEdit}><Icon name="pencil" size={16} /> Ubah jawaban hari ini</Button>
          <Link href="/riwayat" className="py-2 text-sm font-semibold text-sea-700">Lihat riwayat</Link>
        </div>
      </Card>
      <SupportAfterCheckin/><p className="text-center text-xs text-ink-500">Besok kamu bisa check-in lagi, kalau mau. Tidak ada target, tidak apa-apa kalau terlewat.</p>
    </div>
  );
}

export default function CheckInPage() {
  const { me } = useSession();
  const router = useRouter();
  const [today, setToday] = useState<CheckIn | null | undefined>(undefined);
  const [editing, setEditing] = useState<CheckIn | null>(null);
  const [i, setI] = useState(0);
  const [vals, setVals] = useState<CheckInValues>({});
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<"created" | "updated" | null>(null);
  const requestId = useMemo(() => `ci-${crypto.randomUUID()}`, []);
  const allowed = !!me.capabilities?.checkins;

  useEffect(() => {
    if (!allowed) return;
    api.todayCheckIn().then((t) => setToday(t.checkin)).catch((e) => setError(e.message));
  }, [allowed]);

  if (!allowed) {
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
  if (today === undefined && !error) return <Loading />;

  function startEdit(c: CheckIn) {
    setEditing(c);
    setVals(Object.fromEntries(DOMAINS.map((d) => [d, c[d]])));
    setNote(c.note ?? "");
    setI(0);
  }

  if (done) {
    return (
      <div className="space-y-4"><Card className="relative overflow-hidden text-center">
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-sea-50 to-transparent" aria-hidden />
        <span className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sea-600 text-white shadow-lg shadow-sea-600/30">
          <Icon name="check" size={30} />
        </span>
        <h1 className="relative mt-4 text-xl font-bold">{done === "created" ? "Tersimpan. Terima kasih sudah meluangkan waktu." : "Jawaban hari ini sudah diperbarui."}</h1>
        <p className="mt-2 text-sm text-ink-500">Check-in ini hanya bisa kamu lihat sendiri.</p>
        <div className="mt-6 flex flex-col gap-2">
          {me.capabilities?.journal && <Button onClick={() => router.push("/jurnal?from=check-in")}>Tulis refleksi hari ini</Button>}
          <Button variant="secondary" onClick={() => router.push("/refleksi")}>Lihat refleksi pola</Button>
          <Button variant="ghost" onClick={() => router.push("/beranda")}>Kembali ke beranda</Button>
        </div>
      </Card><SupportAfterCheckin/></div>
    );
  }

  if (today && !editing) return <AlreadyToday today={today} onEdit={() => startEdit(today)} />;

  const step = STEPS[i];
  const answered = DOMAINS.filter((d) => vals[d] != null).length;
  // A domain step must be answered (Lanjut) or explicitly skipped (Lewati) — never silently passed.
  const needsAnswer = isDomain(step) && vals[step] == null;

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await api.updateCheckIn(editing.id, { ...vals, note: note.trim() || null });
        setDone("updated");
      } else {
        await api.createCheckIn({ ...vals, note: note.trim() || null, client_request_id: requestId });
        setDone("created");
      }
    } catch (e) {
      if (e instanceof ApiError && e.code === "already_checked_in_today") {
        const t = await api.todayCheckIn().catch(() => null);
        setToday(t?.checkin ?? null);
      }
      setError(e instanceof Error ? e.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="sapa-checkin mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <div><p className="sapa-eyebrow">Satu langkah kecil untuk dirimu</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight">{editing ? "Ubah check-in hari ini" : "Check-in"}</h1></div>
        <Link href="/beranda" className="rounded-full px-3 py-1.5 text-sm font-medium text-ink-500 hover:bg-sand-100">Batal</Link>
      </div>
      <div className="mb-6 flex gap-2" aria-hidden>
        {STEPS.map((s, idx) => (
          <span key={s} className={`h-2 flex-1 rounded-full transition-colors ${idx <= i ? "bg-sea-500" : "bg-sand-200"}`} />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">Langkah {i + 1} dari {STEPS.length}</p>

      <Card className="sapa-checkin-panel !rounded-[32px] !p-4 sm:!p-8"><div key={step} className="sapa-page-enter">
        {isDomain(step) && <ScaleInput domain={step} value={vals[step]} onChange={(v) => setVals((s) => ({ ...s, [step]: v }))} />}

        {step === "note" && (
          <div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sand-100 text-ink-700"><Icon name="pencil" size={22} /></span>
            <label htmlFor="note" className="mt-4 block text-xl font-bold">
              Ada yang ingin kamu tambahkan? <span className="text-base font-normal text-ink-500">(opsional)</span>
            </label>
            <p className="mt-3 rounded-2xl bg-sun-100 px-4 py-3 text-sm text-sun-800">
              <span className="block text-[11px] font-bold uppercase tracking-wider opacity-80">Pemantik hari ini</span>
              {todayNotePrompt()}
            </p>
            <p className="mt-2 text-xs text-ink-500">Boleh dijawab, boleh menulis hal lain. Catatan ini hanya untukmu.</p>
            <textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={4}
              className="mt-4 w-full rounded-2xl border border-sand-300 bg-[#faf9ff] p-4 text-[15px] leading-7 transition focus:border-sea-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sea-50" />
          </div>
        )}

        {step === "review" && (
          <div>
            <h2 className="text-xl font-bold">Periksa sebelum disimpan</h2>
            <p className="mt-1 text-sm text-ink-500">Ini catatan refleksi pribadi, bukan tes kesehatan.</p>
            <ul className="mt-4 space-y-2">
              {DOMAINS.map((d, idx) => (
                <li key={d} className="flex items-center gap-3 rounded-2xl bg-sand-50 p-3">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${DOMAIN_TINT[d]}`}><Icon name={DOMAIN_ICON[d]} size={18} /></span>
                  <span className="flex-1 text-sm font-medium">{DOMAIN_COPY[d].label}</span>
                  <span className="text-base font-bold">{vals[d] ?? <span className="text-sm font-normal text-ink-500">dilewati</span>}</span>
                  <button onClick={() => setI(idx)} className="text-xs font-semibold text-sea-700 underline" aria-label={`Ubah ${DOMAIN_COPY[d].label}`}>Ubah</button>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm"><span className="text-ink-500">Catatan:</span> {note.trim() || "—"}</p>
            {answered === 0 && <div className="mt-3"><Notice tone="sand">Semua pertanyaan dilewati. Jawab minimal satu pertanyaan untuk menyimpan, atau tekan Batal.</Notice></div>}
            {error && <div className="mt-3"><ErrorBox message={error} /></div>}
          </div>
        )}
      </div></Card>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-2">
        <Button variant="quiet" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0}>Kembali</Button>
        {step === "review" ? (
          <Button onClick={submit} disabled={saving || answered === 0}>{saving ? "Menyimpan…" : editing ? "Simpan perubahan" : "Simpan check-in"}</Button>
        ) : (
          <div className="flex gap-2">
            {isDomain(step) && (
              <Button variant="ghost" onClick={() => { setVals((s) => ({ ...s, [step]: null })); setI((x) => x + 1); }}>Lewati</Button>
            )}
            <Button onClick={() => setI((x) => x + 1)} disabled={needsAnswer} aria-describedby={needsAnswer ? "pick-hint" : undefined}>
              Lanjut <Icon name="arrow" size={16} />
            </Button>
          </div>
        )}
      </div>
      {needsAnswer && (
        <p id="pick-hint" className="mt-3 text-center text-xs text-ink-500">Pilih satu ekspresi, atau tekan Lewati kalau tidak ingin menjawab.</p>
      )}
    </div>
  );
}
