/**
 * Observable facial patterns → reflection prompts.
 *
 * Input: MediaPipe Face Landmarker blendshape scores (0..1), averaged over a short on-device observation window.
 * Output: DESCRIPTIONS OF VISIBLE FACIAL MOVEMENT ("alis tampak berkerut") plus a reflection question.
 * Never outputs emotion or mental-state labels (sad/happy/anxious/depressed), never a score. The user then
 * confirms ("Cocok") or corrects it with their own words. Mirrors the team abstract: "analyses observable facial
 * patterns and provides reflection prompts ... does not claim to determine actual emotions".
 */

export type Blendshapes = Record<string, number>;

export interface Observation {
  key: "smile" | "brow_down" | "brow_inner_up" | "eyes_narrow" | "relaxed";
  seen: string; // what the camera saw (physical description)
  prompt: string; // reflection question
  strength: number; // 0..1, used only for ordering / the bar in the UI
}

const avg = (b: Blendshapes, ...keys: string[]) => keys.reduce((s, k) => s + (b[k] ?? 0), 0) / keys.length;

export const THRESHOLDS = { smile: 0.35, brow_down: 0.3, brow_inner_up: 0.3, eyes_narrow: 0.4 } as const;

export function observe(b: Blendshapes): Observation[] {
  const out: Observation[] = [];
  const smile = avg(b, "mouthSmileLeft", "mouthSmileRight");
  const browDown = avg(b, "browDownLeft", "browDownRight");
  const browInnerUp = b.browInnerUp ?? 0;
  const eyes = avg(b, "eyeSquintLeft", "eyeSquintRight", "eyeBlinkLeft", "eyeBlinkRight");

  if (smile >= THRESHOLDS.smile)
    out.push({ key: "smile", seen: "Sudut bibirmu tampak terangkat.", prompt: "Apa yang membuatmu tersenyum hari ini?", strength: smile });
  if (browDown >= THRESHOLDS.brow_down)
    out.push({ key: "brow_down", seen: "Alismu tampak sedikit berkerut.", prompt: "Ada yang sedang kamu pikirkan atau kerjakan dengan serius?", strength: browDown });
  if (browInnerUp >= THRESHOLDS.brow_inner_up)
    out.push({ key: "brow_inner_up", seen: "Bagian dalam alismu tampak terangkat.", prompt: "Bagaimana harimu berjalan sejauh ini?", strength: browInnerUp });
  if (eyes >= THRESHOLDS.eyes_narrow)
    out.push({ key: "eyes_narrow", seen: "Matamu tampak lebih menyipit.", prompt: "Bagaimana tidur dan istirahatmu belakangan ini?", strength: eyes });

  out.sort((a, b) => b.strength - a.strength);
  if (out.length === 0)
    return [{ key: "relaxed", seen: "Wajahmu tampak rileks, tanpa banyak gerakan.", prompt: "Apa yang ingin kamu sampaikan pada dirimu hari ini?", strength: 0.2 }];
  return out.slice(0, 2);
}

/** Feelings are named by the USER (only when they say the suggestion doesn't fit). */
export const FEELINGS = ["Lelah", "Cemas", "Sedih", "Kesal", "Bingung", "Biasa saja", "Tenang", "Senang"] as const;

export interface NextStep {
  text: string;
  href?: string;
  cta?: string;
}

/** Gentle next steps — never clinical advice; support is always offered. */
export function nextSteps(feeling: string | null, obsKey: Observation["key"] | null): NextStep[] {
  const f = (feeling ?? "").toLowerCase();
  const steps: NextStep[] = [];
  if (f === "lelah" || obsKey === "eyes_narrow")
    steps.push({ text: "Istirahat sejenak bisa membantu. Catat tidurmu lewat check-in hari ini.", href: "/check-in", cta: "Buka check-in" });
  if (f === "cemas" || f === "bingung" || f === "kesal" || obsKey === "brow_down")
    steps.push({ text: "Coba tarik napas 4 detik, tahan 4 detik, hembuskan 6 detik. Ulangi 3 kali." });
  if (f === "sedih")
    steps.push({ text: "Menuliskan apa yang terjadi kadang membantu. Kamu juga bisa ngobrol dengan guru BK.", href: "/dukungan", cta: "Cari dukungan" });
  if (f === "senang" || f === "tenang" || obsKey === "smile")
    steps.push({ text: "Simpan momen baik ini di jurnal supaya bisa kamu baca lagi nanti." });
  if (steps.length === 0) steps.push({ text: "Tulis satu-dua kalimat tentang harimu. Tidak perlu panjang." });
  if (!steps.some((s) => s.href === "/dukungan"))
    steps.push({ text: "Kalau ingin ngobrol dengan seseorang, guru BK dan tim PKPR siap membantu.", href: "/dukungan", cta: "Cari dukungan" });
  return steps;
}

/** Guard used by tests: no emotion or mental-state words may appear in machine-generated observations. */
export const FORBIDDEN_WORDS = ["sedih", "senang", "bahagia", "marah", "takut", "cemas", "depresi", "stres", "emosi", "perasaan"];
