"use client";
import type { ReactNode } from "react";
import { SessionProvider } from "@/lib/session";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider roles={["admin"]}>
      {() => (
        <div className="min-h-screen bg-sand-50">
          {children}
        </div>
      )}
    </SessionProvider>
  );
}
