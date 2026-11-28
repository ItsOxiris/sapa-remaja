"use client";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "quiet";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-sea-600 text-white hover:bg-sea-700 disabled:bg-sea-200 disabled:text-sea-700",
  secondary: "bg-white text-sea-700 ring-1 ring-sea-200 hover:bg-sea-50 disabled:opacity-50",
  ghost: "bg-transparent text-sea-700 hover:bg-sea-50 disabled:opacity-50",
  quiet: "bg-sand-100 text-ink-700 hover:bg-sand-200 disabled:opacity-50",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
    />
  );
}

export function LinkButton({
  href,
  variant = "primary",
  className = "",
  children,
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold transition-colors ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl bg-white p-5 shadow-sm ring-1 ring-sand-200 ${className}`}>{children}</section>;
}

export function Badge({ children, tone = "sand" }: { children: ReactNode; tone?: "sand" | "sea" | "dusk" | "sun" }) {
  const tones = {
    sand: "bg-sand-100 text-ink-700",
    sea: "bg-sea-50 text-sea-700",
    dusk: "bg-dusk-100 text-dusk-700",
    sun: "bg-sun-100 text-sun-800",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Persistent label distinguishing machine-generated content from user entries (PRD FR-026). */
export function MachineLabel({ simulated }: { simulated: boolean }) {
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      <Badge tone="dusk">Dibuat mesin</Badge>
      {simulated && <Badge tone="sun">SIMULASI DEMO</Badge>}
      <Badge>Bukan diagnosis</Badge>
    </span>
  );
}

export function Notice({
  children,
  tone = "sea",
  title,
}: {
  children: ReactNode;
  tone?: "sea" | "dusk" | "sun" | "sand";
  title?: string;
}) {
  const tones = {
    sea: "bg-sea-50 text-sea-900 ring-sea-100",
    dusk: "bg-dusk-100 text-dusk-700 ring-dusk-100",
    sun: "bg-sun-100 text-sun-800 ring-sun-100",
    sand: "bg-sand-100 text-ink-700 ring-sand-200",
  };
  return (
    <div className={`rounded-2xl p-4 text-sm ring-1 ${tones[tone]}`} role="note">
      {title && <p className="mb-1 font-semibold">{title}</p>}
      <div className="leading-relaxed">{children}</div>
    </div>
  );
}

export function Loading({ label = "Memuat…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-8 text-sm text-ink-500" role="status" aria-live="polite">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-sea-200 border-t-sea-600" aria-hidden />
      {label}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl bg-sand-100 p-4 text-sm text-ink-700 ring-1 ring-sand-300" role="alert">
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
    <div className="rounded-3xl border-2 border-dashed border-sand-300 p-6 text-center">
      <p className="font-semibold text-ink-700">{title}</p>
      {children && <div className="mt-1 text-sm text-ink-500">{children}</div>}
    </div>
  );
}

export function DemoRibbon() {
  return (
    <div className="bg-sun-100 px-4 py-1.5 text-center text-xs font-semibold text-sun-800" role="note">
      PROTOTYPE DEMO · semua data sintetis · bukan layanan nyata, bukan diagnosis
    </div>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="mb-5">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">{title}</h1>
      {subtitle && <p className="mt-1 text-sm leading-relaxed text-ink-500">{subtitle}</p>}
    </header>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-bold tracking-tight text-sea-700 ${className}`}>
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
        <circle cx="16" cy="16" r="15" fill="var(--color-sea-100)" />
        <path d="M5 18c3-3 5-3 8 0s5 3 8 0 5-3 6-1" stroke="var(--color-sea-600)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M7 23c3-2 5-2 8 0s5 2 8 0" stroke="var(--color-dusk-500)" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="16" cy="10" r="2.6" fill="var(--color-sun-500)" />
      </svg>
      SAPA <span className="font-medium text-ink-500">Remaja</span>
    </span>
  );
}
