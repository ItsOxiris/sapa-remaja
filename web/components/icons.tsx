import type { Domain } from "@/lib/types";

type P = { className?: string; size?: number };
const base = (size: number, className = "") => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className,
  "aria-hidden": true,
});

const PATHS: Record<string, string> = {
  calendar: "M4 6h16v15H4zM8 3v6M16 3v6M4 11h16M8 15h2M14 15h2",
  moon: "M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z",
  sun: "M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6L4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 17a5 5 0 100-10 5 5 0 000 10z",
  bolt: "M13 2L4 14h7l-1 8 9-12h-7l1-8z",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 17l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z",
  users: "M16 20v-1.5a3.5 3.5 0 00-3.5-3.5h-5A3.5 3.5 0 004 18.5V20M10 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM20 20v-1.5a3.5 3.5 0 00-2.5-3.35M15.5 4.15a3.5 3.5 0 010 6.7",
  lifebuoy: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6",
  book: "M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5v-15zM4 20.5A2.5 2.5 0 006.5 23H20v-5",
  chart: "M3 20h18M6 16l4-5 3 3 5-7",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  shield: "M12 3l8 3v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3zM9 12l2 2 4-4",
  heart: "M12 21s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.5-7 10-7 10z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  pencil: "M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4",
  arrow: "M5 12h14M13 6l6 6-6 6",
  lock: "M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 017 0v3",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
  logout: "M15 4h4v16h-4M10 17l5-5-5-5M15 12H3",
  plus: "M12 5v14M5 12h14",
  home: "M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z",
  send: "M4 12l16-8-6 16-2.5-6.5L4 12z",
  inbox: "M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6l2-8z",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6",
  chevron: "M9 6l6 6-6 6",
};

export function Icon({ name, className, size = 20 }: P & { name: keyof typeof PATHS }) {
  return (
    <svg {...base(size, className)}>
      <path d={PATHS[name]} />
    </svg>
  );
}

export const DOMAIN_ICON: Record<Domain, keyof typeof PATHS> = {
  sleep: "moon",
  mood: "sun",
  energy: "bolt",
  concentration: "target",
  interest: "sparkle",
  social: "users",
};

/** Calm per-domain tints (identity only; never a good/bad scale). */
export const DOMAIN_TINT: Record<Domain, string> = {
  sleep: "bg-dusk-100 text-dusk-700",
  mood: "bg-sun-100 text-sun-800",
  energy: "bg-sea-50 text-sea-700",
  concentration: "bg-sand-100 text-ink-700",
  interest: "bg-dusk-100 text-dusk-700",
  social: "bg-sea-50 text-sea-700",
};
