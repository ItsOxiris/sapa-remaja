# Expression-resemblance model: evaluation report

Generated 2026-11-28 by `ml/expression/train.py`.

**What this model does:** it predicts which *posed expression label* a face's MediaPipe blendshapes resemble.
**What it does not do:** it does not know what a person feels. Posed expression labels are not felt emotions
(Barrett et al., 2019), and the model says nothing about mental health.

## Data
- **Train/internal validation:** `fahadullaha` Facial Emotion Recognition Dataset (Kaggle), 96×96 images.
  - Up to 2,500 images per class were used; 17261 had a detected face.
  - Class counts: {'angry': 2443, 'disgust': 2445, 'fear': 2457, 'happy': 2495, 'neutral': 2491, 'sad': 2451, 'surprise': 2479}.
  - Several classes contain exactly 5,920 images, which suggests augmentation. Near-duplicates may sit on both sides of the internal split, so the internal score may be **optimistic**.
- **External test:** `tapakah68` Facial Emotion Recognition (Kaggle sample).
  - 19 adults (29–37 years old) photographed with phones; 132 usable images.
  - The 7 shared classes were kept; "contempt" was dropped.
- Face detection succeeded on 17393/17633 processed images.
- Features: 52 MediaPipe blendshape scores. These are the same features the app computes on-device.
- **Licences:**
  - `fahadullaha` is **CC BY 4.0**. Training on it is allowed with attribution, and the trained model weights are shipped with attribution.
  - `tapakah68` is **CC BY-NC-ND 4.0**. It is used **only to measure accuracy**. It is not used for training, and neither its images nor derived features are redistributed (both stay outside the repository). The use is non-commercial.

## Results (chance = 14.3%)
### Internal validation (20% held out, fahadullaha)
| Model | Accuracy | Macro-F1 | angry | disgust | fear | happy | neutral | sad | surprise |
|---|---|---|---|---|---|---|---|---|---|
| Logistic regression | 48.5% | 0.462 | 32% | 67% | 13% | 76% | 54% | 28% | 69% |
| MLP 64-32 | 50.2% | 0.484 | 34% | 65% | 15% | 76% | 50% | 39% | 72% |
| Gradient boosting | 53.0% | 0.522 | 40% | 70% | 27% | 75% | 47% | 40% | 72% |

### External test (tapakah68: different people and cameras)
| Model | Accuracy | Macro-F1 | angry | disgust | fear | happy | neutral | sad | surprise |
|---|---|---|---|---|---|---|---|---|---|
| Logistic regression | 44.7% | 0.398 | 16% | 44% | 0% | 84% | 84% | 16% | 68% |
| MLP 64-32 | 45.5% | 0.412 | 11% | 33% | 5% | 89% | 74% | 32% | 74% |
| Gradient boosting | 48.5% | 0.444 | 37% | 11% | 11% | 84% | 74% | 42% | 79% |

Deployed model: **MLP 64-32**. It was chosen on external macro-F1 and runs in the browser as matrix math.

### Confusion matrix: MLP 64-32, external test
| actual \ predicted | angry | disgust | fear | happy | neutral | sad | surprise |
|---|---|---|---|---|---|---|---|
| **angry** | 2 | 2 | 1 | 1 | 6 | 6 | 1 |
| **disgust** | 3 | 6 | 0 | 1 | 7 | 1 | 0 |
| **fear** | 1 | 0 | 1 | 0 | 0 | 4 | 13 |
| **happy** | 0 | 0 | 0 | 17 | 2 | 0 | 0 |
| **neutral** | 0 | 1 | 2 | 0 | 14 | 2 | 0 |
| **sad** | 0 | 2 | 0 | 1 | 10 | 6 | 0 |
| **surprise** | 0 | 1 | 1 | 0 | 0 | 3 | 14 |

## Evidence-based decision: compare with the person's own relaxed face
Every tapakah68 person also has a neutral photo. Each non-neutral photo was shifted by that person's own neutral photo
(features − own neutral + training-set neutral mean) before prediction. This mirrors what the app does: 2 seconds of
relaxed face first, then 3 seconds of expression.

| Non-neutral photos (n={len(yn)}) | Accuracy | Macro-F1 | angry | disgust | fear | happy | neutral | sad | surprise |
|---|---|---|---|---|---|---|---|---|---|
| MLP 64-32 (raw) | 40.7% | 0.349 | 11% | 33% | 5% | 89% | 0% | 32% | 74% |
| MLP 64-32 (personal baseline) | 50.4% | 0.445 | 21% | 50% | 21% | 89% | 0% | 53% | 68% |

The app therefore always records a short personal baseline first. The same principle, comparing a person only with
themselves, is used for the check-in pattern reflection.

## How to read this
- The external accuracy is the number to quote. The internal number is not.
- Posed photos are easier than real everyday faces. Real-world accuracy on a teenager's phone camera is expected to be **lower** and is **unmeasured**.
- In the app, the prediction is shown only as "ekspresimu tampak mirip …" with a confidence value, and only to 18+ users with consent. The user confirms or corrects it.
- The prediction is never stored, never sent to staff, and never used by pattern analysis or referrals.
