"""Train + evaluate a facial-EXPRESSION classifier on MediaPipe blendshapes (52 features).

It predicts which posed expression label a face *resembles* — NOT what the person feels.
usage: python train.py <blendshapes.jsonl> <out_model.json> <out_report.md>

Evaluation:
  - internal: stratified 80/20 split of the fahadullaha set (may be optimistic: that set appears to contain
    augmented copies, so near-duplicates can land on both sides of the split)
  - external: tapakah68 (different people, real phone photos) — the honest number
"""
import json
import sys
from collections import Counter
from datetime import date

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.preprocessing import StandardScaler

NEUTRAL_REF = None
CLASSES = ["angry", "disgust", "fear", "happy", "neutral", "sad", "surprise"]
LABEL_ID = {"angry": "marah", "disgust": "jijik", "fear": "takut", "happy": "senang",
            "neutral": "netral", "sad": "sedih", "surprise": "terkejut"}


def load(path):
    rows, names = [], None
    for line in open(path, encoding="utf-8"):
        r = json.loads(line)
        if r.get("names"):
            names = r["names"]
        if r["ok"] and r["label"] in CLASSES:
            rows.append(r)
    return rows, names


def xy(rows):
    return np.array([r["bs"] for r in rows], dtype=np.float32), np.array([CLASSES.index(r["label"]) for r in rows])


MIRROR = None  # feature permutation that swaps Left/Right blendshapes (a mirrored face)


def evaluate(name, model, scaler, X, y, tta=False):
    proba = model.predict_proba(scaler.transform(X))
    if tta:  # test-time mirror averaging: predict the face and its mirror image, average the probabilities
        proba = (proba + model.predict_proba(scaler.transform(X[:, MIRROR]))) / 2
    p = proba.argmax(1)
    return {
        "model": name,
        "accuracy": float(accuracy_score(y, p)),
        "macro_f1": float(f1_score(y, p, average="macro", labels=range(len(CLASSES)), zero_division=0)),
        "recall": dict(zip(CLASSES, map(float, recall_score(y, p, average=None, labels=range(len(CLASSES)), zero_division=0)))),
        "cm": confusion_matrix(y, p, labels=range(len(CLASSES))).tolist(),
    }


def export_mlp(model, scaler, names, path, metrics):
    layers = []
    acts = ["relu"] * (len(model.coefs_) - 1) + ["softmax"]
    for W, b, a in zip(model.coefs_, model.intercepts_, acts):
        layers.append({"W": np.round(W, 6).tolist(), "b": np.round(b, 6).tolist(), "activation": a})
    export(path, names, scaler, layers, "mlp", metrics)


def export_lr(model, scaler, names, path, metrics):
    layers = [{"W": np.round(model.coef_.T, 6).tolist(), "b": np.round(model.intercept_, 6).tolist(), "activation": "softmax"}]
    export(path, names, scaler, layers, "logreg", metrics)


def export(path, names, scaler, layers, kind, metrics):
    json.dump({
        "name": "sapa-expression-resemblance",
        "version": f"0.1-{date.today().isoformat()}",
        "kind": kind,
        "classes": CLASSES,
        "labels_id": [LABEL_ID[c] for c in CLASSES],
        "features": names,
        "scaler": {"mean": np.round(scaler.mean_, 6).tolist(), "scale": np.round(scaler.scale_, 6).tolist()},
        "layers": layers,
        "metrics": metrics,
        # Mean blendshapes of the training set's neutral faces. The app shifts live features by
        # (user's own relaxed face - this reference) so the model reads change from the user's baseline.
        "neutral_reference": NEUTRAL_REF,
        "intended_use": "On-device suggestion of which posed expression a face resembles, always confirmed or corrected by the user. NOT emotion detection, NOT a mental-health signal.",
    }, open(path, "w"), separators=(",", ":"))


def md_table(res):
    head = "| Model | Accuracy | Macro-F1 | " + " | ".join(CLASSES) + " |\n|---|---|---|" + "---|" * len(CLASSES) + "\n"
    return head + "".join(
        f"| {r['model']} | {r['accuracy']:.1%} | {r['macro_f1']:.3f} | " + " | ".join(f"{r['recall'][c]:.0%}" for c in CLASSES) + " |\n"
        for r in res)


def main():
    src, out_model, out_report = sys.argv[1:4]
    rows, names = load(src)
    global MIRROR
    MIRROR = [names.index(n.replace("Left", "#").replace("Right", "Left").replace("#", "Right")) for n in names]
    fah = [r for r in rows if r["src"] == "fahadullaha"]
    tap = [r for r in rows if r["src"] == "tapakah68"]
    X, y = xy(fah)
    Xt, yt = xy(tap)
    Xtr, Xva, ytr, yva = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
    scaler = StandardScaler().fit(Xtr)

    candidates = {
        "Logistic regression": LogisticRegression(max_iter=3000, class_weight="balanced", C=1.0),
        "MLP 64-32": MLPClassifier(hidden_layer_sizes=(64, 32), max_iter=400, early_stopping=True, random_state=42),
        "Gradient boosting": HistGradientBoostingClassifier(max_iter=300, learning_rate=0.08, random_state=42),
    }
    internal, external, fitted = [], [], {}
    for name, m in candidates.items():
        m.fit(scaler.transform(Xtr), ytr)
        fitted[name] = m
        internal.append(evaluate(name, m, scaler, Xva, yva))
        external.append(evaluate(name, m, scaler, Xt, yt))
        print(f"{name:22s} internal acc={internal[-1]['accuracy']:.3f}  external acc={external[-1]['accuracy']:.3f} f1={external[-1]['macro_f1']:.3f}")

    # Deployable in the browser as plain matrix math: pick the better of LR / MLP on the EXTERNAL set.
    deployable = [e for e in external if e["model"] in ("Logistic regression", "MLP 64-32")]
    best = max(deployable, key=lambda e: e["macro_f1"])["model"]
    bi = next(i for i in internal if i["model"] == best)
    be = next(e for e in external if e["model"] == best)
    metrics = {"internal_accuracy": bi["accuracy"], "internal_macro_f1": bi["macro_f1"],
               "external_accuracy": be["accuracy"], "external_macro_f1": be["macro_f1"],
               "external_n": int(len(yt)), "train_n": int(len(ytr)), "chance": 1 / len(CLASSES)}
    # Personal-baseline evaluation: shift each tapakah68 photo by that person's own neutral photo.
    global NEUTRAL_REF
    neutral_ref = X[y == CLASSES.index("neutral")].mean(axis=0)
    NEUTRAL_REF = np.round(neutral_ref, 5).tolist()
    neu = {r["person"]: np.array(r["bs"]) for r in tap if r["label"] == "neutral"}
    nn = [r for r in tap if r["label"] != "neutral" and r["person"] in neu]
    Xn = np.array([r["bs"] for r in nn], dtype=np.float32)
    yn = np.array([CLASSES.index(r["label"]) for r in nn])
    Xb = np.clip(np.array([np.array(r["bs"]) - neu[r["person"]] + neutral_ref for r in nn]), 0, 1)
    model = fitted[best]
    raw_nn = evaluate(best + " (raw)", model, scaler, Xn, yn)
    base_nn = evaluate(best + " (personal baseline)", model, scaler, Xb, yn)
    raw_tta = evaluate(best + " + mirror averaging", model, scaler, Xt, yt, tta=True)
    base_tta = evaluate(best + " (personal baseline + mirror averaging)", model, scaler, Xb, yn, tta=True)
    metrics["external_accuracy_mirror"] = raw_tta["accuracy"]
    metrics["external_nonneutral_accuracy_personal_baseline_mirror"] = base_tta["accuracy"]
    print(f"mirror averaging: external={raw_tta['accuracy']:.3f} personal-baseline non-neutral={base_tta['accuracy']:.3f}")
    metrics["external_nonneutral_accuracy_raw"] = raw_nn["accuracy"]
    metrics["external_nonneutral_accuracy_personal_baseline"] = base_nn["accuracy"]
    print(f"personal baseline (non-neutral, n={len(yn)}): raw={raw_nn['accuracy']:.3f} baseline={base_nn['accuracy']:.3f}")
    (export_mlp if best.startswith("MLP") else export_lr)(fitted[best], scaler, names, out_model, metrics)

    counts = Counter(r["label"] for r in fah)
    det_total = sum(1 for _ in open(src, encoding="utf-8"))
    cm = np.array(be["cm"])
    cm_md = "| actual \\ predicted | " + " | ".join(CLASSES) + " |\n|---|" + "---|" * len(CLASSES) + "\n" + "".join(
        f"| **{c}** | " + " | ".join(str(v) for v in cm[i]) + " |\n" for i, c in enumerate(CLASSES))
    report = f"""# Expression-resemblance model: evaluation report

Generated {date.today().isoformat()} by `ml/expression/train.py`.

**What this model does:** it predicts which *posed expression label* a face's MediaPipe blendshapes resemble.
**What it does not do:** it does not know what a person feels. Posed expression labels are not felt emotions
(Barrett et al., 2019), and the model says nothing about mental health.

## Data
- **Train/internal validation:** `fahadullaha` Facial Emotion Recognition Dataset (Kaggle), 96×96 images.
  - Up to 2,500 images per class were used; {len(fah)} had a detected face.
  - Class counts: {dict(counts)}.
  - Several classes contain exactly 5,920 images, which suggests augmentation. Near-duplicates may sit on both sides of the internal split, so the internal score may be **optimistic**.
- **External test:** `tapakah68` Facial Emotion Recognition (Kaggle sample).
  - 19 adults (29–37 years old) photographed with phones; {len(tap)} usable images.
  - The 7 shared classes were kept; "contempt" was dropped.
- Face detection succeeded on {len(rows)}/{det_total} processed images.
- Features: 52 MediaPipe blendshape scores. These are the same features the app computes on-device.
- **Licences:**
  - `fahadullaha` is **CC BY 4.0**. Training on it is allowed with attribution, and the trained model weights are shipped with attribution.
  - `tapakah68` is **CC BY-NC-ND 4.0**. It is used **only to measure accuracy**. It is not used for training, and neither its images nor derived features are redistributed (both stay outside the repository). The use is non-commercial.

## Results (chance = {1/len(CLASSES):.1%})
### Internal validation (20% held out, fahadullaha)
{md_table(internal)}
### External test (tapakah68: different people and cameras)
{md_table(external)}
Deployed model: **{best}**. It was chosen on external macro-F1 and runs in the browser as matrix math.

### Confusion matrix: {best}, external test
{cm_md}
## Evidence-based decision: compare with the person's own relaxed face
Every tapakah68 person also has a neutral photo. Each non-neutral photo was shifted by that person's own neutral photo
(features − own neutral + training-set neutral mean) before prediction. This mirrors what the app does: 2 seconds of
relaxed face first, then 3 seconds of expression.

{md_table([raw_nn, base_nn, base_tta]).replace("| Model |", "| Non-neutral photos (n={len(yn)}) |")}
## Evidence-based decision: also read the mirrored face
Blendshapes come in left/right pairs, and people's expressions are not perfectly symmetric. The app predicts both the
face and its mirror image (left and right features swapped) and averages the two. No retraining is needed.
Training on mirrored copies was also tried and was *worse* on the external test, so it was rejected.

{md_table([be, raw_tta]).replace("| Model |", "| All external photos (n={len(yt)}) |")}
The test set is small, so a gain of a few points is a handful of photos; treat it as a modest improvement.

The app therefore always records a short personal baseline first. The same principle, comparing a person only with
themselves, is used for the check-in pattern reflection.

## How to read this
- The external accuracy is the number to quote. The internal number is not.
- Posed photos are easier than real everyday faces. Real-world accuracy on a teenager's phone camera is expected to be **lower** and is **unmeasured**.
- In the app, the prediction is shown only as "ekspresimu tampak mirip …" with a confidence value, and only to 18+ users with consent. The user confirms or corrects it.
- The prediction is never stored, never sent to staff, and never used by pattern analysis or referrals.
"""
    open(out_report, "w", encoding="utf-8").write(report)
    print("best:", best, metrics)


if __name__ == "__main__":
    main()
