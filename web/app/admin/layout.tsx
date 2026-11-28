"use client";
import type { ReactNode } from "react";
import { DemoRibbon } from "@/components/ui";
import { SessionProvider } from "@/lib/session";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider roles={["admin"]}>
      {() => (
        <div className="min-h-screen bg-sand-100">
          <DemoRibbon />
          {children}
        </div>
      )}
    </SessionProvider>
  );
}
