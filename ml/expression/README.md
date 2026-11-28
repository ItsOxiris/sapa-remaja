# Expression-resemblance model

These scripts build the small on-device model used by **Refleksi Visual**. It estimates which *posed expression label* a face resembles. It is not emotion or mental-health detection. Results are in [REPORT.md](REPORT.md) and the decision record is DECISIONS D22.

1. `node extract.mjs <datasets_root> <out.jsonl> [perClassLimit]`
   - Runs MediaPipe Face Landmarker (the same model files as the app) in headless Edge over the images.
   - Writes 52 blendshape scores per image.
   - Expects `<root>/fahadullaha/processed_data/<label>/*.jpg` and `<root>/tapakah68/images/<person>/<Label>.jpg`.
   - Needs `playwright-core`; set `PW_CORE` to point at it.
2. `python train.py <out.jsonl> ../../web/public/models/expression.json REPORT.md`
   - Trains on `fahadullaha` (CC BY 4.0) and tests on `tapakah68` (CC BY-NC-ND 4.0, evaluation only).
   - Exports the MLP as JSON for `web/lib/expression-model.ts`.

The datasets and the extracted features are **not** committed. Download them from Kaggle and place them outside the repo.
