"use client";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "quiet" | "accent";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-sapa text-white shadow-md shadow-sea-600/25 hover:brightness-105 active:scale-[0.98] disabled:bg-sea-100 disabled:text-sea-700 disabled:shadow-none",
  accent: "bg-sapa-soft text-ink-900 shadow-sm hover:brightness-105 active:scale-[0.98] disabled:opacity-50",
  secondary: "bg-white text-ink-900 ring-1 ring-sand-300 hover:ring-sea-600 hover:text-sea-700 disabled:opacity-50",
  ghost: "bg-transparent text-sea-700 hover:bg-sea-50 disabled:opacity-50",
  quiet: "bg-sand-100 text-ink-700 hover:bg-sand-200 disabled:opacity-50",
};
const BTN = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed";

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
  return <section className={`rounded-[24px] bg-white p-5 shadow-card ring-1 ring-sand-200/70 ${className}`}>{children}</section>;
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
    <div className={`rounded-[20px] p-4 text-sm ${tones[tone]}`} role="note">
      {title && <p className="mb-1 font-semibold">{title}</p>}
      <div className="leading-relaxed">{children}</div>
    </div>
  );
}

export function Loading({ label = "Memuat…" }: { label?: string }) {
  return (
    <div className="space-y-3 py-2" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {[0, 1].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-[24px] bg-sand-100" aria-hidden />
      ))}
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
    <div className="rounded-[24px] border-2 border-dashed border-sand-300 bg-white/50 p-6 text-center">
      <p className="font-semibold text-ink-700">{title}</p>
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
