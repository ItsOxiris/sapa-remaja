"use client";
import Link from "next/link";
import { Notice } from "./ui";
import { BLOCK_REASON } from "@/lib/copy";
import type { Me } from "@/lib/types";

/** Explains why processing is blocked and what the next step is (Journey A.5). */
export function ServiceBlocked({ me }: { me: Me }) {
  const reason = me.capabilities?.service_block_reason;
  if (!reason) return null;
  return (
    <Notice tone="dusk" title="Akunmu belum bisa mencatat">
      <p>{BLOCK_REASON[reason] ?? "Persetujuan belum lengkap."}</p>
      {reason === "guardian_pending" && (
        <p className="mt-2">
          Langkah berikutnya: orang tua/wali mengonfirmasi lewat proses yang ditetapkan sekolah. Kamu tetap bisa membaca
          info di <Link href="/bantuan" className="font-semibold underline">Bantuan</Link> dan{" "}
          <Link href="/privasi" className="font-semibold underline">Privasi</Link>.
        </p>
      )}
      <p className="mt-2 text-xs opacity-80">
        Alur persetujuan wali untuk usia 15–17 masih menunggu pengesahan konsultan hukum dan institusi (PP 17/2025 Pasal 9).
      </p>
    </Notice>
  );
}
