"use client";
import { useId, useState } from "react";
import { DOMAIN_COPY, fmtDate } from "@/lib/copy";
import type { CheckIn, Domain } from "@/lib/types";

/** Small multiple: ONE dimension of the user's OWN check-ins over time. Single series -> no legend; the title names it.
 *  Dashed line = this person's own baseline average; shaded band = the recent window the observation describes. */
export function OwnTrend({
  checkins,
  domain,
  baselineMean,
  windowStart,
}: {
  checkins: CheckIn[];
  domain: Domain;
  baselineMean: number;
  windowStart: string;
}) {
  const gradientId=useId();
  const [hover, setHover] = useState<number | null>(null);
  const pts = checkins
    .slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((c) => ({ t: c.created_at, v: c[domain] }));
  if (pts.length < 2) return null;

  const W = 320, H = 120, L = 22, R = 8, T = 10, B = 18;
  const x = (i: number) => L + (i / (pts.length - 1)) * (W - L - R);
  const y = (v: number) => T + ((5 - v) / 4) * (H - T - B);
  const firstRecent = pts.findIndex((p) => p.t >= windowStart);
  const answered = pts.map((p, i) => ({ ...p, i })).filter((p) => p.v != null) as { t: string; v: number; i: number }[];
  const path = answered.map((p,k)=>{const prev=answered[k-1];if(!prev||p.i!==prev.i+1)return `M${x(p.i)},${y(p.v)}`;const mid=(x(prev.i)+x(p.i))/2;return `C${mid},${y(prev.v)} ${mid},${y(p.v)} ${x(p.i)},${y(p.v)}`;}).join(" ");
  const label = DOMAIN_COPY[domain].label;

  return (
    <figure className="rounded-[26px] bg-gradient-to-b from-[#f1edff] to-[#fdfcff] p-4 ring-1 ring-sand-200">
      <figcaption className="flex items-baseline justify-between text-xs">
        <span className="font-semibold text-ink-900">{label}</span>
        <span className="text-ink-500">rata-rata biasanya {baselineMean.toFixed(1)}</span>
      </figcaption>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full max-h-64" role="img" aria-label={`Jawaban ${label} dari waktu ke waktu`}>
          <defs><linearGradient id={gradientId}><stop stopColor="#7564c8"/><stop offset="1" stopColor="#398ca9"/></linearGradient></defs>
          {firstRecent >= 0 && (
            <rect x={Math.max(L, x(firstRecent) - 6)} y={T - 4} width={W - R - Math.max(L, x(firstRecent) - 6)} height={H - T - B + 8} rx="6" fill="var(--color-dusk-100)" />
          )}
          {[1, 3, 5].map((g) => (
            <g key={g}>
              <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke="var(--color-sand-200)" strokeWidth="1" />
              <text x={L - 8} y={y(g) + 3} fontSize="9" textAnchor="end" fill="var(--color-ink-500)">{g}</text>
            </g>
          ))}
          <line x1={L} x2={W - R} y1={y(baselineMean)} y2={y(baselineMean)} stroke="#9694af" strokeWidth=".65" strokeDasharray="4 3" />
          <path d={path} fill="none" stroke={`url(#${gradientId})`} strokeWidth="1.5" strokeLinecap="round" />
          {answered.map((p) => (
            <circle
              key={p.i}
              cx={x(p.i)}
              cy={y(p.v)}
              r={hover === p.i ? 3.5 : 1.6}
              fill="var(--color-sea-600)"
              stroke="white"
              strokeWidth=".8"
              className="transition-all duration-200"
            />
          ))}
          {/* Generous invisible hit targets for hover/focus */}
          {answered.map((p) => (
            <rect
              key={`h${p.i}`}
              x={x(p.i) - 10}
              y={0}
              width={20}
              height={H}
              fill="transparent"
              tabIndex={0}
              aria-label={`${fmtDate(p.t)}: ${p.v}`}
              onMouseEnter={() => setHover(p.i)}
              onMouseLeave={() => setHover(null)}
              onClick={() => setHover(p.i)}
              onFocus={() => setHover(p.i)}
              onBlur={() => setHover(null)}
            />
          ))}
          <text x={L} y={H - 4} fontSize="9" fill="var(--color-ink-500)">{fmtDate(pts[0].t)}</text>
          <text x={W - R} y={H - 4} fontSize="9" textAnchor="end" fill="var(--color-ink-500)">{fmtDate(pts[pts.length - 1].t)}</text>
        </svg>
        {hover !== null && pts[hover].v != null && (
          <div
            className="pointer-events-none absolute -translate-x-1/2 rounded-full bg-ink-900 px-2 py-1 text-[11px] text-white shadow"
            style={{ left: `${(x(hover) / W) * 100}%`, top: 0 }}
            role="status"
          >
            {fmtDate(pts[hover].t)} · {pts[hover].v}
          </div>
        )}
      </div>
      <details className="mt-1 text-xs text-ink-500">
        <summary className="cursor-pointer">Lihat sebagai tabel</summary>
        <table className="mt-1 w-full text-left">
          <thead><tr><th className="py-0.5 font-semibold">Tanggal</th><th className="font-semibold">{label}</th></tr></thead>
          <tbody>
            {pts.map((p) => (
              <tr key={p.t}><td className="py-0.5">{fmtDate(p.t)}</td><td>{p.v ?? "dilewati"}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
