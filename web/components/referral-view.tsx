"use client";
import { Badge, Card } from "./ui";
import { NOTE_CATEGORIES, STATUS_LABEL, fmtDate, fmtDateTime } from "@/lib/copy";
import type { Referral } from "@/lib/types";

const ROLE: Record<string, string> = { adolescent: "Kamu / remaja", counsellor: "Guru BK", pkpr: "Tim PKPR" };

export function SharePacket({ r, staffView = false }: { r: Referral; staffView?: boolean }) {
  return (
    <Card>
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
        {staffView ? "Data yang dipilih remaja untuk dibagikan" : "Yang kamu bagikan"}
      </p>
      <ul className="mt-3 space-y-3 text-sm">
        {r.items.map((it, i) => {
          const s = it.snapshot as Record<string, unknown>;
          if (it.item_type === "contact_preference")
            return <li key={i}><span className="text-ink-500">Cara dihubungi:</span> <strong>{String(s.label)}</strong></li>;
          if (it.item_type === "message")
            return <li key={i} className="rounded-xl bg-sand-50 p-3"><p className="text-xs text-ink-500">Pesan</p><p className="mt-1">{String(s.text)}</p></li>;
          if (it.item_type === "checkin") {
            const answers = s.answers as Record<string, number | null>;
            return (
              <li key={i} className="rounded-xl bg-sand-50 p-3">
                <p className="text-xs text-ink-500">Check-in {fmtDate(String(s.created_at))} (penilaian diri, bukan tes)</p>
                <p className="mt-1">{Object.entries(answers).map(([k, v]) => `${k}: ${v ?? "dilewati"}`).join(" · ")}</p>
                {s.note ? <p className="mt-1 italic">“{String(s.note)}”</p> : null}
              </li>
            );
          }
          return (
            <li key={i} className="rounded-xl bg-sand-50 p-3">
              <p className="text-xs text-ink-500">Entri jurnal {fmtDate(String(s.created_at))}</p>
              <p className="mt-1 whitespace-pre-wrap">{String(s.text)}</p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function StatusHistory({ r }: { r: Referral }) {
  return (
    <Card>
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Riwayat status</p>
      <ol className="mt-3 space-y-3 border-l-2 border-sea-100 pl-4">
        {r.events.map((e, i) => (
          <li key={i} className="relative">
            <span className="absolute -left-[23px] top-1.5 h-3 w-3 rounded-full bg-sea-500 ring-4 ring-white" aria-hidden />
            <p className="text-sm font-semibold">{STATUS_LABEL[e.to_status] ?? e.to_status}</p>
            <p className="text-xs text-ink-500">
              {fmtDateTime(e.created_at)} · oleh {ROLE[e.actor_role] ?? e.actor_role}
              {e.note_category ? ` · ${NOTE_CATEGORIES[e.note_category] ?? e.note_category}` : ""}
            </p>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export function StatusHeader({ r }: { r: Referral }) {
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {r.is_synthetic && <Badge tone="sun">DEMO</Badge>}
        <Badge tone="sea">{r.status_label}</Badge>
      </div>
      <h1 className="mt-2 text-2xl font-bold tracking-tight">{r.target_org_name}</h1>
      <p className="mt-1 text-sm text-ink-700">{r.status_explanation}</p>
    </div>
  );
}
