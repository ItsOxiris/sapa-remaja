"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DOMAIN_ICON, DOMAIN_TINT, Icon } from "@/components/icons";
import { Button, Empty, ErrorBox, Loading, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";
import { journalTitle, splitJournal } from "@/lib/journal-format";
import { DOMAIN_COPY } from "@/lib/copy";
import { DOMAINS, type TimelineItem } from "@/lib/types";

const monthFmt = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" });
const dayFmt = new Intl.DateTimeFormat("id-ID", { weekday: "short" });
const timeFmt = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit" });

function DateBlock({ iso }: { iso: string }) {
  const d = new Date(iso);
  return (
    <div className="flex w-12 shrink-0 flex-col items-center rounded-2xl bg-sand-100 py-2">
      <span className="text-[10px] font-semibold uppercase text-ink-500">{dayFmt.format(d)}</span>
      <span className="text-lg font-extrabold leading-tight">{d.getDate()}</span>
    </div>
  );
}

function CheckInRow({ it, onDelete }: { it: TimelineItem; onDelete: () => void }) {
  const c = it.checkin!;
  return (
    <div className="flex gap-3 rounded-[22px] bg-white p-3.5 shadow-card ring-1 ring-sand-200/70">
      <DateBlock iso={it.created_at} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold">Check-in <span className="font-medium text-ink-500">· {timeFmt.format(new Date(it.created_at))}</span></p>
          <button onClick={onDelete} aria-label="Hapus check-in" className="-mr-1 flex h-8 w-8 items-center justify-center rounded-full text-ink-500 hover:bg-sand-100">
            <Icon name="trash" size={16} />
          </button>
        </div>
        <ul className="mt-2 grid grid-cols-6 gap-1.5" aria-label="Jawaban check-in">
          {DOMAINS.map((d) => (
            <li key={d} className={`flex flex-col items-center rounded-xl py-1.5 ${c[d] == null ? "bg-sand-50 text-ink-500" : DOMAIN_TINT[d]}`}>
              <Icon name={DOMAIN_ICON[d]} size={14} />
              <span className="mt-0.5 text-sm font-bold">{c[d] ?? "–"}</span>
              <span className="sr-only">{DOMAIN_COPY[d].label}</span>
            </li>
          ))}
        </ul>
        {c.note && <p className="mt-2 truncate text-xs italic text-ink-500">“{c.note}”</p>}
      </div>
    </div>
  );
}

function JournalRow({ it }: { it: TimelineItem }) {
  const preview=it.journal_preview??"";
  return (
    <Link href="/jurnal" className="flex gap-3 rounded-[22px] bg-white p-3.5 shadow-card ring-1 ring-sand-200/70 transition hover:shadow-lift">
      <DateBlock iso={it.created_at} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-bold">
          {journalTitle(preview)}
        </p>
        <p className="mt-1 flex items-center gap-1 text-xs text-ink-500"><Icon name="book" size={13}/> Jurnal · {timeFmt.format(new Date(it.created_at))}</p><p className="mt-2 line-clamp-2 text-sm text-ink-700">{splitJournal(preview).body}</p>
      </div>
      <Icon name="chevron" size={18} className="self-center text-ink-500" />
    </Link>
  );
}

export default function Riwayat() {
  const [kind, setKind] = useState<"all" | "checkin" | "journal">("all");
  const [items, setItems] = useState<TimelineItem[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [more, setMore] = useState(false);

  const load = useCallback(() => {
    setItems(null);
    setError(null);
    api.timeline(kind).then((t) => { setItems(t.items); setTotal(t.total); }).catch((e) => setError(e.message));
  }, [kind]);
  useEffect(load, [load]);

  async function loadMore() {
    if (!items) return;
    setMore(true);
    try {
      const t = await api.timeline(kind, items.length);
      setItems([...items, ...t.items]);
    } finally {
      setMore(false);
    }
  }

  async function removeCheckIn(id: string) {
    if (!confirm("Hapus check-in ini secara permanen?")) return;
    await api.deleteCheckIn(id).catch((e) => setError(e.message));
    load();
  }

  const groups: [string, TimelineItem[]][] = [];
  for (const it of items ?? []) {
    const m = monthFmt.format(new Date(it.created_at));
    const g = groups.find((x) => x[0] === m);
    if (g) g[1].push(it);
    else groups.push([m, [it]]);
  }

  return (
    <div className="space-y-4">
      <PageTitle title="Perjalananmu" subtitle="Semua catatanmu, dari yang terbaru. Hanya kamu yang bisa melihatnya." />

      <Link href="/refleksi" className="flex items-center gap-3 rounded-[22px] bg-ink-900 p-4 text-white shadow-lift">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sun-500 text-ink-900"><Icon name="chart" size={20} /></span>
        <span className="flex-1">
          <span className="block text-sm font-bold">Lihat refleksi pola</span>
          <span className="block text-xs text-white/70">Bandingkan check-in terbaru dengan polamu sendiri</span>
        </span>
        <Icon name="chevron" size={18} />
      </Link>

      <div className="flex gap-2" role="group" aria-label="Filter jenis">
        {(["all", "checkin", "journal"] as const).map((k) => (
          <Button key={k} variant={kind === k ? "primary" : "secondary"} className="min-h-9 px-4 text-xs" onClick={() => setKind(k)} aria-pressed={kind === k}>
            {k === "all" ? "Semua" : k === "checkin" ? "Check-in" : "Jurnal"}
          </Button>
        ))}
      </div>

      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-500" aria-label="Keterangan ikon">
        {DOMAINS.map((d) => (
          <li key={d} className="flex items-center gap-1"><Icon name={DOMAIN_ICON[d]} size={12} /> {DOMAIN_COPY[d].label}</li>
        ))}
      </ul>

      {error && <ErrorBox message={error} onRetry={load} />}
      {!items && !error && <Loading />}
      {items?.length === 0 && <Empty title="Belum ada catatan">Mulai dengan check-in singkat kapan pun kamu mau.</Empty>}

      {groups.map(([month, list]) => (
        <section key={month} aria-label={month}>
          <h2 className="mb-2 mt-2 text-xs font-bold uppercase tracking-wider text-ink-500">{month}</h2>
          <ol className="space-y-2.5">
            {list.map((it) => (
              <li key={it.id}>{it.kind === "checkin" ? <CheckInRow it={it} onDelete={() => removeCheckIn(it.id)} /> : <JournalRow it={it} />}</li>
            ))}
          </ol>
        </section>
      ))}

      {items && total > items.length && (
        <Button variant="secondary" className="w-full" onClick={loadMore} disabled={more}>
          {more ? "Memuat…" : `Muat lagi (${total - items.length} tersisa)`}
        </Button>
      )}
    </div>
  );
}
