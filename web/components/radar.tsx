/**
 * Radar ("stats") chart in plain SVG. Values are 0..1. The filled shape grows from the centre on mount.
 * Used for the expression estimate (7 axes) and today's check-in (6 axes).
 */
export interface RadarAxis {
  key: string;
  label: string;
  value: number; // 0..1
  display?: string; // text under the label, e.g. "62%" or "4"
}

export function Radar({
  axes,
  highlight,
  size = 280,
  rings = 4,
  tone = "dark",
  className = "",
  title,
}: {
  axes: RadarAxis[];
  highlight?: string;
  size?: number;
  rings?: number;
  tone?: "dark" | "light";
  className?: string;
  title: string;
}) {
  const pad = 58;
  const c = size / 2;
  const r = c - pad;
  const n = axes.length;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [c + Math.cos(a) * r * v, c + Math.sin(a) * r * v] as const;
  };
  const poly = (v: (i: number) => number) => axes.map((_, i) => pt(i, v(i)).join(",")).join(" ");
  const dark = tone === "dark";
  const grid = dark ? "rgba(255,255,255,0.14)" : "rgba(20,27,53,0.12)";
  const label = dark ? "rgba(255,255,255,0.85)" : "#141B35";
  const sub = dark ? "rgba(255,255,255,0.6)" : "rgba(20,27,53,0.6)";
  const fill = dark ? "rgba(156,145,232,0.35)" : "rgba(108,95,214,0.18)";
  const stroke = dark ? "#B4ABF2" : "#6C5FD6";

  return (
    <svg viewBox={`0 0 ${size} ${size}`} overflow="visible" className={`h-auto w-full ${className}`} role="img" aria-label={title}>
      <title>{title}</title>
      {Array.from({ length: rings }, (_, k) => (
        <polygon key={k} points={poly(() => (k + 1) / rings)} fill="none" stroke={grid} strokeWidth={1} />
      ))}
      {axes.map((_, i) => {
        const [x, y] = pt(i, 1);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke={grid} strokeWidth={1} />;
      })}
      <g className="radar-grow" style={{ transformOrigin: `${c}px ${c}px` }}>
        <polygon points={poly((i) => Math.max(0.04, axes[i].value))} fill={fill} stroke={stroke} strokeWidth={2.2} strokeLinejoin="round" />
        {axes.map((a, i) => {
          const [x, y] = pt(i, Math.max(0.04, a.value));
          return <circle key={a.key} cx={x} cy={y} r={a.key === highlight ? 5 : 3} fill={stroke} />;
        })}
      </g>
      {axes.map((a, i) => {
        const [x, y0] = pt(i, 1.2);
        // Two-line labels: above the chart, grow upward so they never cover the shape.
        const y = y0 < c - 8 && a.display ? y0 - 10 : y0;
        const anchor = Math.abs(x - c) < 8 ? "middle" : x > c ? "start" : "end";
        const hi = a.key === highlight;
        return (
          <text key={a.key} x={x} y={y} textAnchor={anchor} dominantBaseline="middle" className="radar-label" style={{ animationDelay: `${0.25 + i * 0.05}s` }}>
            <tspan x={x} fontSize={12} fontWeight={hi ? 800 : 600} fill={hi ? stroke : label}>{a.label}</tspan>
            {a.display && <tspan x={x} dy={14} fontSize={11} fontWeight={700} fill={hi ? stroke : sub}>{a.display}</tspan>}
          </text>
        );
      })}
    </svg>
  );
}
