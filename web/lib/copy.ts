import type { Domain } from "./types";

// Check-in wording pending adolescent + professional consultation (PRD FR-012).
export const DOMAIN_COPY: Record<Domain, { label: string; question: string; low: string; high: string }> = {
  sleep: { label: "Tidur", question: "Bagaimana tidurmu beberapa hari ini?", low: "Sangat kurang", high: "Sangat cukup" },
  mood: { label: "Suasana hati", question: "Bagaimana suasana hatimu secara umum?", low: "Berat", high: "Ringan" },
  energy: { label: "Energi", question: "Seberapa berenergi kamu belakangan ini?", low: "Lemas", high: "Bertenaga" },
  concentration: {
    label: "Konsentrasi",
    question: "Seberapa mudah kamu fokus, misalnya saat belajar?",
    low: "Sulit sekali",
    high: "Mudah",
  },
  interest: {
    label: "Minat",
    question: "Seberapa kamu menikmati kegiatan yang biasanya kamu suka?",
    low: "Tidak menikmati",
    high: "Sangat menikmati",
  },
  social: {
    label: "Rasa terhubung",
    question: "Seberapa terhubung kamu dengan orang-orang di sekitarmu?",
    low: "Jauh",
    high: "Dekat",
  },
};

export const SCALE = [1, 2, 3, 4, 5] as const;

export const BLOCK_REASON: Record<string, string> = {
  guardian_pending:
    "Akunmu masih menunggu konfirmasi orang tua/wali. Sampai itu selesai, SAPA belum menyimpan check-in atau jurnal.",
  guardian_refused: "Orang tua/wali tidak memberikan konfirmasi, jadi fitur pencatatan tidak tersedia.",
  service_consent_missing: "Kamu belum menyetujui penggunaan layanan SAPA.",
  under18_legal_gate:
    "Tidak tersedia untuk pengguna di bawah 18 tahun, sesuai PP 17/2025 tentang perlindungan anak di ruang digital.",
  consent_required: "Membutuhkan persetujuanmu. Atur di Privasi & Persetujuan.",
  model_disabled: "Belum diaktifkan untuk akun ini.",
  feature_disabled: "Fitur ini nonaktif.",
};

export const PURPOSE_COPY: Record<string, { title: string; desc: string }> = {
  service: { title: "Memakai SAPA", desc: "Dasar untuk memakai aplikasi." },
  checkins: { title: "Menyimpan check-in", desc: "Jawaban check-in disimpan untuk kamu lihat sendiri." },
  journal_storage: { title: "Menyimpan jurnal", desc: "Jurnal pribadi, tidak dibaca siapa pun kecuali kamu bagikan." },
  journal_nlp: { title: "Saran tema jurnal (opsional)", desc: "Mesin menyarankan tema umum. Bisa keliru, boleh ditolak." },
  visual_processing: { title: "Refleksi visual (opsional)", desc: "Kamera diproses di perangkatmu saja. Tidak membaca emosi, tidak disimpan." },
  referral_sharing: { title: "Berbagi saat minta dukungan", desc: "Diberikan per permintaan, hanya untuk data yang kamu pilih." },
};

export const CONSENT_STATE: Record<string, string> = {
  granted: "Disetujui",
  withdrawn: "Ditarik",
  refused: "Ditolak",
  not_given: "Belum diberikan",
  needs_revalidation: "Perlu diperbarui (teks berubah)",
  per_request: "Per permintaan",
};

export const NOTE_CATEGORIES: Record<string, string> = {
  diterima: "Permintaan diterima",
  dihubungi_lewat_sekolah: "Dihubungi lewat sekolah",
  dihubungi_lewat_aplikasi: "Dihubungi lewat aplikasi",
  pertemuan_dijadwalkan: "Pertemuan dijadwalkan",
  pertemuan_berlangsung: "Pertemuan berlangsung",
  tidak_dapat_dihubungi: "Belum dapat dihubungi",
  selesai_sesuai_prosedur: "Selesai sesuai prosedur",
  dialihkan_ke_layanan_lain: "Dialihkan ke layanan lain",
};

export const STATUS_LABEL: Record<string, string> = {
  submitted: "Terkirim",
  received: "Diterima layanan",
  contact_attempted: "Sedang dihubungi",
  follow_up_scheduled: "Pertemuan dijadwalkan",
  in_progress: "Sedang ditindaklanjuti",
  completed: "Selesai",
  cancelled_by_user: "Dibatalkan pengguna",
  closed_by_service: "Ditutup layanan",
};

// Mirror of backend STAFF_TRANSITIONS — UI hint only; the server is the authority.
export const STAFF_NEXT: Record<string, string[]> = {
  submitted: ["received", "closed_by_service"],
  received: ["contact_attempted", "follow_up_scheduled", "in_progress", "completed", "closed_by_service"],
  contact_attempted: ["contact_attempted", "follow_up_scheduled", "in_progress", "closed_by_service"],
  follow_up_scheduled: ["contact_attempted", "in_progress", "completed", "closed_by_service"],
  in_progress: ["follow_up_scheduled", "completed", "closed_by_service"],
};

const dtf = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" });
const dtfTime = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});
export const fmtDate = (iso: string) => dtf.format(new Date(iso));
export const fmtDateTime = (iso: string) => dtfTime.format(new Date(iso));

/** Short axis labels for the check-in radar. */
export const DOMAIN_SHORT: Record<string, string> = {
  sleep: "Tidur",
  mood: "Hati",
  energy: "Energi",
  concentration: "Fokus",
  interest: "Minat",
  social: "Terhubung",
};

/**
 * Optional note prompt that changes every day. The six scored questions stay identical on purpose:
 * pattern reflection compares today with the person's own past answers, which only works if the questions do not change.
 */
export const NOTE_PROMPTS = [
  "Satu hal kecil yang bikin kamu senyum hari ini?",
  "Apa yang paling menyita pikiranmu belakangan ini?",
  "Siapa orang yang paling sering kamu ajak ngobrol minggu ini?",
  "Kalau hari ini diberi judul, judulnya apa?",
  "Apa yang membantumu tidur lebih nyenyak?",
  "Satu hal yang ingin kamu katakan pada dirimu sendiri?",
  "Kegiatan apa yang membuatmu lupa waktu?",
  "Apa yang terasa lebih ringan dibanding kemarin?",
  "Ada hal yang sedang kamu tunggu-tunggu?",
  "Apa yang kamu butuhkan lebih banyak minggu ini?",
  "Momen kecil yang ingin kamu ingat dari hari ini?",
  "Apa yang membuatmu merasa didengar?",
  "Satu hal yang berhasil kamu selesaikan, sekecil apa pun?",
  "Kalau energimu baterai, apa yang mengisinya?",
] as const;

export function todayNotePrompt(d = new Date()) {
  const day = Math.floor((d.getTime() + 7 * 3600_000) / 86_400_000); // WIB day number
  return NOTE_PROMPTS[day % NOTE_PROMPTS.length];
}
