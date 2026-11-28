"use client";
import { Card, LinkButton, Notice, PageTitle } from "@/components/ui";

export default function Bantuan() {
  return (
    <div className="space-y-5">
      <PageTitle title="Bantuan" subtitle="Informasi bantuan segera dan cara memakai SAPA." />

      <Card className="ring-2 ring-dusk-500/30">
        <p className="text-xs font-bold uppercase tracking-wider text-dusk-700">Kalau kamu merasa tidak aman sekarang</p>
        <p className="mt-2 text-base font-semibold">
          Segera hubungi orang dewasa yang kamu percaya di dekatmu: keluarga, guru, atau petugas kesehatan.
        </p>
        <div className="mt-3 rounded-2xl border-2 border-dashed border-sand-300 p-4">
          <p className="text-sm font-semibold text-ink-700">Kontak layanan bantuan segera: BELUM DIKONFIGURASI</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-500">
            Nomor dan jam layanan hanya akan ditampilkan setelah diverifikasi langsung oleh mitra (Puskesmas / sekolah)
            dan disetujui pimpinan safeguarding. SAPA tidak menampilkan nomor yang belum terverifikasi.
          </p>
        </div>
        <p className="mt-3 text-xs text-ink-500">
          SAPA bukan layanan darurat dan tidak memantau isi catatanmu. Tidak ada yang otomatis diberi tahu ketika kamu
          menulis sesuatu.
        </p>
      </Card>

      <Card>
        <p className="font-semibold">Bicara dengan guru BK atau tim PKPR</p>
        <p className="mt-1 text-sm text-ink-500">Kamu bisa meminta dukungan manusia kapan pun lewat pilihan yang tersedia.</p>
        <LinkButton href="/dukungan" variant="secondary" className="mt-3">Cari dukungan</LinkButton>
      </Card>

      <Card>
        <p className="font-semibold">Pertanyaan umum</p>
        <dl className="mt-3 space-y-3 text-sm">
          <div>
            <dt className="font-semibold">Apakah SAPA bisa tahu aku depresi atau tidak?</dt>
            <dd className="text-ink-500">Tidak. SAPA hanya mencatat jawabanmu dan menunjukkan perubahan dibanding jawabanmu sendiri. Hanya profesional yang bisa menilai kesehatan mental.</dd>
          </div>
          <div>
            <dt className="font-semibold">Kalau aku tidak check-in seminggu, apa artinya?</dt>
            <dd className="text-ink-500">Tidak ada artinya. Check-in yang terlewat tidak pernah dianggap tanda apa pun.</dd>
          </div>
          <div>
            <dt className="font-semibold">Apakah aku perlu mengunggah foto?</dt>
            <dd className="text-ink-500">Tidak. Kamu tidak harus mengunggah foto untuk menggunakan SAPA, dan fitur itu sedang nonaktif.</dd>
          </div>
          <div>
            <dt className="font-semibold">Analisis otomatis bisa salah?</dt>
            <dd className="text-ink-500">Bisa. Kamu boleh mengabaikan atau mengoreksi saran yang muncul.</dd>
          </div>
        </dl>
      </Card>
      <Notice tone="sand">Teks bantuan ini masih draf dan perlu ditinjau mitra serta tim safeguarding sebelum digunakan nyata.</Notice>
    </div>
  );
}
