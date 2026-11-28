"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ServiceBlocked } from "@/components/blocked";
import { Icon } from "@/components/icons";
import { Badge, Button, Card, Empty, ErrorBox, Loading, MachineLabel, Notice, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { BLOCK_REASON, fmtDateTime } from "@/lib/copy";
import { useSession } from "@/lib/session";
import { joinJournal, splitJournal, journalTitle, JOURNAL_PROMPTS } from "@/lib/journal-format";
import type { JournalEntry } from "@/lib/types";

function ThemeBlock({ entry, nlpState, onChange }: { entry: JournalEntry; nlpState: string; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const allowed = nlpState.startsWith("allowed");

  async function analyse() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.analyseJournal(entry.id);
      setMsg(r.message);
      onChange();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 border-t border-sand-200 pt-3">
      {entry.themes.length > 0 && (
        <div className="mb-2 space-y-2">
          <MachineLabel />
          {entry.themes.map((t) => (
            <div key={t.id} className={`rounded-2xl bg-dusk-100/60 p-3 ${t.status === "rejected" ? "opacity-50" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">Tema: {t.theme_label}</p>
                {t.status !== "pending" && <Badge tone={t.status === "accepted" ? "sea" : "sand"}>{t.status === "accepted" ? "Kamu terima" : "Kamu tolak"}</Badge>}
              </div>
              <p className="mt-1 text-xs text-ink-500">
                Alasan mesin, berdasarkan kalimat ini: <q className="italic">{t.evidence_span}</q>
              </p>
              {t.status === "pending" && (
                <div className="mt-2 flex gap-2">
                  <Button variant="secondary" className="min-h-9 px-3 text-xs" onClick={() => api.decideTheme(t.id, "accepted").then(onChange)}>
                    Sesuai
                  </Button>
                  <Button variant="quiet" className="min-h-9 px-3 text-xs" onClick={() => api.decideTheme(t.id, "rejected").then(onChange)}>
                    Tidak sesuai
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {allowed ? (
        <button onClick={analyse} disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-full bg-dusk-100 px-3 py-1.5 text-xs font-semibold text-dusk-700 hover:bg-dusk-100/70 disabled:opacity-60">
          <Icon name="sparkle" size={14} />
          {busy ? "Menganalisis…" : entry.themes.length ? "Analisis ulang tema" : "Sarankan tema (opsional)"}
        </button>
      ) : (
        <p className="text-xs text-ink-500">Saran tema otomatis tidak aktif: {BLOCK_REASON[nlpState] ?? nlpState}</p>
      )}
      {msg && <p className="mt-2 text-xs text-ink-700" role="status">{msg}</p>}
    </div>
  );
}

export default function JurnalPage() {
  const { me } = useSession();
  const [entries, setEntries] = useState<JournalEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [title,setTitle]=useState("");
  const [prompt,setPrompt]=useState(0);
  useEffect(()=>{if(new URLSearchParams(window.location.search).get("from")==="check-in") {setPrompt(1);setTitle("Refleksi hari ini");}},[]);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api.journals().then(setEntries).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const canWrite = !!me.capabilities?.journal;

  async function save() {
    if (!draft.trim()) return;
    const content=joinJournal(title,draft);
    if(content.length>5000){setError("Judul dan isi maksimal 5000 karakter.");return;}
    setSaving(true);
    setError(null);
    try {
      if (editing) await api.updateJournal(editing, content);
      else await api.createJournal(content);
      setDraft("");
      setTitle("");setPrompt(0);
      setEditing(null);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Hapus entri jurnal ini secara permanen?")) return;
    await api.deleteJournal(id).catch((e) => setError(e.message));
    load();
  }

  return (
    <div className="space-y-7">
      <div className="max-w-2xl"><p className="sapa-eyebrow">Ruang pribadi</p><PageTitle title="Jurnal" subtitle="Opsional. Tulis apa saja, kapan saja." /></div>
      <Notice tone="sea" title="Siapa yang bisa membaca?">
        Hanya kamu. Isinya tidak dibagikan kepada konselor, Puskesmas, sekolah, atau orang tua, kecuali kamu sendiri
        memilih entri tertentu saat membuat permintaan dukungan. Admin sistem pun tidak bisa membacanya.
      </Notice>
      <ServiceBlocked me={me} />

      {canWrite ? (
        <Card className="!p-6 md:!p-9">
          <div className="mb-5"><p className="sapa-eyebrow">Ruang menulis</p><h2 className="mt-2 text-2xl font-bold tracking-tight">Apa yang ingin kamu ceritakan?</h2></div>
          {!editing&&<div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Panduan menulis">{JOURNAL_PROMPTS.map((p,i)=><button key={p.label} type="button" aria-pressed={prompt===i} onClick={()=>{setPrompt(i);if(!title||JOURNAL_PROMPTS.some(x=>x.title===title))setTitle(p.title);}} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${prompt===i?"bg-sea-700 text-white":"bg-sand-100 text-ink-700 hover:bg-sea-100"}`}>{p.label}</button>)}</div>}
          <label htmlFor="journal-title" className="sr-only">Judul jurnal (opsional)</label><input id="journal-title" value={title} onChange={e=>setTitle(e.target.value)} maxLength={100} placeholder="Judul catatan (opsional)" className="mb-4 w-full border-b border-sand-200 bg-transparent py-3 text-2xl font-bold tracking-tight placeholder:text-ink-500/60"/>
          <p className="mb-4 rounded-2xl bg-sea-50 p-4 text-sm text-sea-900">{JOURNAL_PROMPTS[prompt].prompt}</p>
          <label htmlFor="journal" className="font-semibold">
            {editing ? "Ubah entri" : "Entri baru"}
          </label>
          <textarea
            id="journal"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={5}
            maxLength={title.trim()?Math.max(0,4992-title.trim().length):5000}
            placeholder="Hari ini aku…"
            className="mt-2 min-h-52 w-full resize-y rounded-2xl border border-sand-300 bg-white/60 p-5 text-[15px] leading-7 text-ink-900 placeholder:text-ink-500/70 transition focus:border-sea-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sea-50"
          />
          <p className="mt-1 text-xs text-ink-500">
            Disimpan tanpa analisis. Saran tema bersifat opsional dan baru jalan kalau kamu menekan tombolnya sendiri.
          </p>
          <div className="mt-3 flex gap-2">
            <Button onClick={save} disabled={saving || !draft.trim()}>
              {saving ? "Menyimpan…" : "Simpan"}
            </Button>
            {editing && (
              <Button variant="quiet" onClick={() => { setEditing(null); setDraft("");setTitle("");setPrompt(0); }}>
                Batal
              </Button>
            )}
          </div>
        </Card>
      ) : (
        me.capabilities?.service && (
          <Notice tone="sand">
            Penyimpanan jurnal belum kamu setujui. Atur di <Link href="/privasi" className="font-semibold underline">Privasi</Link>.
          </Notice>
        )
      )}

      {error && <ErrorBox message={error} onRetry={load} />}
      {entries === null && !error && <Loading />}
      {entries?.length === 0 && <Empty title="Belum ada entri jurnal">Jurnal sepenuhnya opsional.</Empty>}
      <ul className="space-y-4">
        {entries?.map((e) => (
          <li key={e.id}>
            <Card>
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-500">
                  <Icon name="lock" size={13} /> {fmtDateTime(e.created_at)}
                </p>
                <div className="-mr-2 flex">
                  <button aria-label="Ubah entri" className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 hover:bg-sand-100 hover:text-sea-700"
                    onClick={() => { setEditing(e.id); const parts=splitJournal(e.content);setDraft(parts.body);setTitle(parts.title); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                    <Icon name="pencil" size={17} />
                  </button>
                  <button aria-label="Hapus entri" className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 hover:bg-sand-100" onClick={() => remove(e.id)}>
                    <Icon name="trash" size={17} />
                  </button>
                </div>
              </div>
              <h2 className="mt-4 text-xl font-bold tracking-tight">{journalTitle(e.content)}</h2><p className="mt-3 whitespace-pre-wrap text-[15px] leading-7 text-ink-700">{splitJournal(e.content).body}</p>
              <ThemeBlock entry={e} nlpState={me.capabilities?.journal_nlp ?? "model_disabled"} onChange={load} />
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
