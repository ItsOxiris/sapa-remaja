/**
 * On-device inference for the expression-RESEMBLANCE model trained in ml/expression/train.py.
 * Input: 52 MediaPipe blendshape scores. Output: probabilities over posed expression labels.
 * It answers "which posed expression does this face resemble?", not "what does this person feel?".
 * Runs entirely in the browser; inputs and outputs are never sent anywhere.
 */
import type { Blendshapes } from "./face-patterns";

export interface ExpressionModel {
  name: string;
  version: string;
  classes: string[];
  labels_id: string[];
  features: string[];
  scaler: { mean: number[]; scale: number[] };
  layers: { W: number[][]; b: number[]; activation: "relu" | "softmax" }[];
  metrics: {
    external_accuracy: number;
    external_macro_f1: number;
    internal_accuracy: number;
    chance: number;
    external_n: number;
    train_n: number;
    external_nonneutral_accuracy_raw?: number;
    external_nonneutral_accuracy_personal_baseline?: number;
    external_accuracy_mirror?: number;
    external_nonneutral_accuracy_personal_baseline_mirror?: number;
  };
  /** Mean blendshapes of the training set's neutral faces. */
  neutral_reference?: number[];
}

/**
 * Shift live features so the model reads CHANGE from the user's own relaxed face:
 *   adjusted = live − own relaxed face + training neutral reference   (clamped to 0..1)
 * On the external test set this raised non-neutral accuracy from 40.7% to 50.4% (ml/expression/REPORT.md).
 */
export function adjustToBaseline(model: ExpressionModel, live: Blendshapes, relaxed: Blendshapes): Blendshapes {
  if (!model.neutral_reference) return live;
  const out: Blendshapes = {};
  model.features.forEach((f, i) => {
    out[f] = Math.min(1, Math.max(0, (live[f] ?? 0) - (relaxed[f] ?? 0) + model.neutral_reference![i]));
  });
  return out;
}

function average(lists: Prediction[][]): Prediction[] {
  const acc = new Map<string, Prediction>();
  for (const list of lists) {
    for (const p of list) {
      const cur = acc.get(p.key);
      if (cur) cur.p += p.p / lists.length;
      else acc.set(p.key, { ...p, p: p.p / lists.length });
    }
  }
  return [...acc.values()].sort((a, b) => b.p - a.p);
}

/** The same face mirrored: every Left blendshape swapped with its Right partner. */
export function mirror(bs: Blendshapes): Blendshapes {
  const out: Blendshapes = {};
  for (const [k, v] of Object.entries(bs)) out[k.replace("Left", "#").replace("Right", "Left").replace("#", "Right")] = v;
  return out;
}

/**
 * Predict the face and its mirror image and average them (test-time mirror averaging).
 * External test: 45.5% -> 48.5% overall, 50.4% -> 52.2% non-neutral with the personal baseline (REPORT.md).
 */
export function predictMirrored(model: ExpressionModel, bs: Blendshapes): Prediction[] {
  return average([predict(model, bs), predict(model, mirror(bs))]);
}

/** How far a frame moved away from the relaxed face (sum of absolute blendshape changes). */
function movement(frame: Blendshapes, relaxed: Blendshapes): number {
  let d = 0;
  for (const [k, v] of Object.entries(frame)) if (k !== "_neutral") d += Math.abs(v - (relaxed[k] ?? 0));
  return d;
}

/** Keep the most expressive part of the window: people need a moment to react, and expressions peak then fade. */
export function peakFrames(frames: Blendshapes[], relaxed: Blendshapes, keep = 0.5): Blendshapes[] {
  if (frames.length < 6) return frames;
  const ranked = frames.map((f) => ({ f, d: movement(f, relaxed) })).sort((a, b) => b.d - a.d);
  return ranked.slice(0, Math.max(3, Math.round(frames.length * keep))).map((r) => r.f);
}

export interface FramePrediction {
  predictions: Prediction[];
  /** true when the "relaxed" window itself already looked expressive, so the baseline is unreliable. */
  baselineExpressive: boolean;
}

/**
 * Predict the most expressive frames against the user's own relaxed face (mirror-averaged) and average them.
 * Safeguard: if the relaxed window itself already shows a deliberate expression (the user was smiling or
 * surprised from the start), subtracting it would erase that expression, so we blend raw and baseline predictions.
 */
export function predictFrames(model: ExpressionModel, frames: Blendshapes[], relaxed: Blendshapes): FramePrediction {
  const relaxedTop = predictMirrored(model, relaxed)[0];
  // Only deliberate expressions count (smiling / surprised at the camera). A resting face that merely LOOKS
  // sad or tense is exactly what the personal baseline should correct, so it must not trigger the fallback.
  const baselineExpressive = (relaxedTop.key === "happy" || relaxedTop.key === "surprise") && relaxedTop.p >= 0.5;
  const perFrame = peakFrames(frames, relaxed).map((f) => {
    const base = predictMirrored(model, adjustToBaseline(model, f, relaxed));
    return baselineExpressive ? average([base, predictMirrored(model, f)]) : base;
  });
  return { predictions: average(perFrame), baselineExpressive };
}

export interface Prediction {
  label: string; // Indonesian label, e.g. "senang"
  key: string; // class key, e.g. "happy"
  p: number;
}

/** Below this, the app does not name an expression at all. */
export const MIN_CONFIDENCE = 0.4;

export function predict(model: ExpressionModel, bs: Blendshapes): Prediction[] {
  let x = model.features.map((f, i) => ((bs[f] ?? 0) - model.scaler.mean[i]) / (model.scaler.scale[i] || 1));
  for (const layer of model.layers) {
    const out = layer.b.map((b, j) => x.reduce((s, xi, i) => s + xi * layer.W[i][j], b));
    if (layer.activation === "relu") x = out.map((v) => Math.max(0, v));
    else {
      const m = Math.max(...out);
      const e = out.map((v) => Math.exp(v - m));
      const z = e.reduce((a, b) => a + b, 0);
      x = e.map((v) => v / z);
    }
  }
  return model.classes
    .map((key, i) => ({ key, label: model.labels_id[i], p: x[i] }))
    .sort((a, b) => b.p - a.p);
}

let cached: Promise<ExpressionModel | null> | null = null;
export function loadExpressionModel(): Promise<ExpressionModel | null> {
  cached ??= fetch("/models/expression.json", { cache: "force-cache" })
    .then((r) => (r.ok ? (r.json() as Promise<ExpressionModel>) : null))
    .catch(() => null);
  return cached;
}

/** Map a confirmed expression to the feeling chips used for next-step suggestions. */
export const EXPRESSION_TO_FEELING: Record<string, string> = {
  happy: "Senang",
  neutral: "Biasa saja",
  sad: "Sedih",
  fear: "Cemas",
  angry: "Kesal",
  disgust: "Kesal",
  surprise: "Bingung",
};
