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
  metrics: { external_accuracy: number; external_macro_f1: number; internal_accuracy: number; chance: number; external_n: number; train_n: number };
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
