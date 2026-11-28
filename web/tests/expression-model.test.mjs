import { test } from "node:test";
import assert from "node:assert/strict";
import { predict, EXPRESSION_TO_FEELING } from "../lib/expression-model.ts";

// Tiny hand-checkable model: 2 features -> 2 classes (logistic regression = single softmax layer).
const model = {
  name: "t", version: "t", classes: ["happy", "sad"], labels_id: ["senang", "sedih"],
  features: ["mouthSmileLeft", "browInnerUp"],
  scaler: { mean: [0, 0], scale: [1, 1] },
  layers: [{ W: [[2, -2], [-1, 1]], b: [0, 0], activation: "softmax" }],
  metrics: { external_accuracy: 0.5, external_macro_f1: 0.5, internal_accuracy: 0.5, chance: 0.5, external_n: 2, train_n: 2 },
};

test("softmax probabilities sum to 1 and are sorted", () => {
  const p = predict(model, { mouthSmileLeft: 1, browInnerUp: 0 });
  assert.ok(Math.abs(p.reduce((s, x) => s + x.p, 0) - 1) < 1e-9);
  assert.equal(p[0].key, "happy");
  // logits: happy=2, sad=-2 -> p(happy)=1/(1+e^-4)
  assert.ok(Math.abs(p[0].p - 1 / (1 + Math.exp(-4))) < 1e-9);
});

test("missing features default to 0 and relu layers work", () => {
  const mlp = { ...model, layers: [{ W: [[1, 0], [0, 1]], b: [0, 0], activation: "relu" }, { W: [[1, 0], [0, 1]], b: [0, 0], activation: "softmax" }] };
  const p = predict(mlp, { browInnerUp: 3 });
  assert.equal(p[0].key, "sad");
});

test("every class maps to a feeling chip", () => {
  for (const c of ["angry", "disgust", "fear", "happy", "neutral", "sad", "surprise"]) assert.ok(EXPRESSION_TO_FEELING[c]);
});

test("baseline safeguard keeps an expression that was already present in the relaxed window", async () => {
  const { predictFrames } = await import("../lib/expression-model.ts");
  const m = {
    ...model,
    classes: ["neutral", "happy"], labels_id: ["netral", "senang"],
    layers: [{ W: [[0, 4], [0, 0]], b: [1, 0], activation: "softmax" }],
    neutral_reference: [0, 0],
  };
  const smile = { mouthSmileLeft: 1, browInnerUp: 0 };
  // Relaxed window was already smiling -> pure baseline would erase it; safeguard blends raw back in.
  const r = predictFrames(m, [smile, smile], smile);
  assert.equal(r.baselineExpressive, true);
  assert.equal(r.predictions[0].key, "happy");
  // Proper relaxed face -> baseline path, smile detected.
  const ok = predictFrames(m, [smile], { mouthSmileLeft: 0, browInnerUp: 0 });
  assert.equal(ok.baselineExpressive, false);
  assert.equal(ok.predictions[0].key, "happy");
});
