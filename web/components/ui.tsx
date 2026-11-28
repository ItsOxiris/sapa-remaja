"use client";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "quiet" | "accent";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-[#20283b] text-white hover:bg-[#38435d] active:scale-[0.99] disabled:bg-[#e7e5e0] disabled:text-[#777b83] disabled:shadow-none",
  accent: "bg-[#dcd5f1] text-[#29243d] hover:bg-[#cfc5eb] active:scale-[0.99] disabled:opacity-50",
  secondary: "bg-transparent text-[#38435d] ring-1 ring-[#d7d4cc] hover:bg-white hover:ring-[#a99ae0] disabled:opacity-50",
  ghost: "bg-transparent text-[#62558f] hover:bg-[#eeebf5] disabled:opacity-50",
  quiet: "bg-[#eeece6] text-[#38435d] hover:bg-[#e4e1d9] disabled:opacity-50",
};
const BTN = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full sapa-interactive px-5 py-2.5 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed";

export function Button({ variant = "primary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button {...props} className={`${BTN} ${VARIANTS[variant]} ${className}`} />;
}

export function LinkButton({ href, variant = "primary", className = "", children }: { href: string; variant?: Variant; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={`${BTN} ${VARIANTS[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`sapa-panel rounded-[26px] border border-sand-200 bg-[#fbfaff] p-5 shadow-[0_5px_20px_-18px_rgba(32,40,59,.35)] ${className}`}>{children}</section>;
}

export function Badge({ children, tone = "sand" }: { children: ReactNode; tone?: "sand" | "sea" | "dusk" | "sun" | "navy" }) {
  const tones = {
    sand: "bg-sand-100 text-ink-700",
    sea: "bg-sea-50 text-sea-700",
    dusk: "bg-dusk-100 text-dusk-700",
    sun: "bg-sun-100 text-sun-800",
    navy: "bg-ink-900 text-white",
  };
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

/** Distinguishes machine-generated content from user entries (PRD FR-026). */
export function MachineLabel() {
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      <Badge tone="dusk">Dibuat mesin</Badge>
      <Badge>Bukan diagnosis</Badge>
    </span>
  );
}

export function Notice({ children, tone = "sea", title }: { children: ReactNode; tone?: "sea" | "dusk" | "sun" | "sand"; title?: string }) {
  const tones = {
    sea: "bg-sea-50 text-sea-900",
    dusk: "bg-dusk-100 text-dusk-700",
    sun: "bg-sun-100 text-sun-800",
    sand: "bg-sand-100 text-ink-700",
  };
  return (
    <div className={`rounded-lg border border-[#e2dfd7] p-4 text-sm ${tones[tone]}`} role="note">
      {title && <p className="mb-1 font-semibold">{title}</p>}
      <div className="leading-relaxed">{children}</div>
    </div>
  );
}

export function Loading({ label = "Memuat…" }: { label?: string }) {
  return (
    <div className="sapa-loading space-y-4 rounded-[28px] p-5" role="status" aria-live="polite">
      <div className="flex items-center gap-3"><span className="sapa-loading-orb" aria-hidden/><span className="text-sm font-semibold text-sea-900">{label}</span></div>
      {[0,1].map(i=><div key={i} className="sapa-skeleton h-20 rounded-[22px]" aria-hidden/>)}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-[20px] bg-white p-4 text-sm text-ink-700 shadow-card ring-1 ring-sand-300" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-2 font-semibold text-sea-700 underline">
          Coba lagi
        </button>
      )}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[26px] border border-dashed border-sand-300 bg-sand-50/70 p-8 text-center">
      <span className="mx-auto mb-4 block h-10 w-10 rounded-full bg-gradient-to-br from-sea-200 to-dusk-100" aria-hidden/><p className="font-semibold text-ink-700">{title}</p>
      {children && <div className="mt-1 text-sm text-ink-500">{children}</div>}
    </div>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="mb-5">
      <h1 className="text-[28px] font-bold leading-tight tracking-tight text-ink-900">{title}</h1>
      {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{subtitle}</p>}
    </header>
  );
}

export function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-ink-900"} ${className}`}>
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="10" fill="#141B35" />
        <path d="M6 19c3-3 5-3 8 0s5 3 8 0 4-3 5-1.5" stroke="#9C91E8" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M8 24c3-2 5-2 8 0s5 2 8 0" stroke="#59BBD4" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.9" />
        <circle cx="16" cy="11" r="3.2" fill="#D9DFFC" />
      </svg>
      SAPA<span className={`font-semibold ${light ? "text-sun-500" : "text-sea-600"}`}>Remaja</span>
    </span>
  );
}
