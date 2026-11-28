"""WellbeingPatternAnalyzer — Isolation Forest against the person's OWN baseline.

Engineering experiment only. Not a clinical instrument. Raw anomaly scores never leave this module.

Features (v1): the six self-reported domains, each 1..5, per submitted check-in.
- Only submitted check-ins are used. Calendar gaps / missed check-ins are NOT a feature and are never
  interpreted (missing check-in != negative signal).
- Skipped items are imputed with the person's own baseline median and counted as missingness, which
  raises uncertainty instead of signalling change.
Windows: baseline = all usable check-ins before the most recent `recent_window`; recent = last `recent_window`.
Warm-up: no output unless baseline has >= `min_baseline` usable check-ins (engineering gate, not clinical).
"""
from dataclasses import dataclass, field
from datetime import datetime
from typing import Protocol

import numpy as np

try:  # imported eagerly so the first request does not pay the import cost inside the model timeout
    from sklearn.ensemble import IsolationForest
except ImportError:  # pragma: no cover
    IsolationForest = None

FEATURES = ("sleep", "mood", "energy", "concentration", "interest", "social")
LABELS_ID = {
    "sleep": "tidur", "mood": "suasana hati", "energy": "energi",
    "concentration": "konsentrasi", "interest": "minat pada kegiatan", "social": "rasa terhubung dengan orang lain",
}
MIN_ANSWERED = 3  # a check-in with fewer answered items is not "usable" for the experiment


@dataclass
class CheckInPoint:
    id: str
    created_at: datetime
    values: dict[str, int | None]


@dataclass
class DimensionChange:
    key: str
    label: str
    direction: str  # lower | higher
    baseline_mean: float
    recent_mean: float


@dataclass
class PatternResult:
    status: str  # ok | no_notable_change | insufficient_history | unavailable
    model_key: str
    model_version: str
    is_simulated: bool
    input_meta: dict = field(default_factory=dict)
    window_start: datetime | None = None
    window_end: datetime | None = None
    changes: list[DimensionChange] = field(default_factory=list)
    uncertainty: str | None = None  # "sedang" | "tinggi" — never "rendah"; it's always a tentative reflection


class WellbeingPatternAnalyzer(Protocol):
    model_key: str
    model_version: str

    def analyze(self, points: list[CheckInPoint], *, simulated: bool) -> PatternResult: ...


class ModelUnavailable(Exception):
    pass


class IsolationForestAnalyzer:
    model_key = "isolation_forest"
    model_version = "iforest-v1-synthetic-0.1"

    def __init__(self, min_baseline: int = 6, recent_window: int = 3, contamination: float = 0.1,
                 random_state: int = 42, robust_z_threshold: float = 2.5):
        self.robust_z_threshold = robust_z_threshold
        self.min_baseline = min_baseline
        self.recent_window = recent_window
        self.contamination = contamination
        self.random_state = random_state

    def _result(self, status: str, simulated: bool, **kw) -> PatternResult:
        return PatternResult(status=status, model_key=self.model_key, model_version=self.model_version,
                             is_simulated=simulated, **kw)

    def analyze(self, points: list[CheckInPoint], *, simulated: bool) -> PatternResult:
        if IsolationForest is None:  # pragma: no cover
            raise ModelUnavailable("scikit-learn not installed")

        pts =sorted(points, key=lambda p: p.created_at)
        usable = [p for p in pts if sum(v is not None for v in p.values.values()) >= MIN_ANSWERED]
        meta = {"submitted": len(pts), "usable": len(usable), "min_baseline": self.min_baseline,
                "recent_window": self.recent_window, "features": list(FEATURES)}
        if len(usable) < self.min_baseline + self.recent_window:
            return self._result("insufficient_history", simulated, input_meta=meta)

        base, recent = usable[: -self.recent_window], usable[-self.recent_window:]
        raw_base = np.array([[np.nan if p.values.get(f) is None else p.values[f] for f in FEATURES] for p in base],
                            dtype=float)
        raw_recent = np.array([[np.nan if p.values.get(f) is None else p.values[f] for f in FEATURES]
                               for p in recent], dtype=float)
        medians = np.nanmedian(raw_base, axis=0)
        medians = np.where(np.isnan(medians), 3.0, medians)
        missing_frac = float(np.isnan(np.vstack([raw_base, raw_recent])).mean())
        Xb = np.where(np.isnan(raw_base), medians, raw_base)
        Xr = np.where(np.isnan(raw_recent), medians, raw_recent)

        model = IsolationForest(n_estimators=200, contamination=self.contamination,
                                random_state=self.random_state)
        model.fit(Xb)
        if_flags = model.predict(Xr) == -1
        # Known IF limitation: values OUTSIDE the baseline range get the same path length as boundary
        # values (all splits lie inside the training range), so a drop from a stable 4 to 1 can be missed.
        # Complement with a transparent robust-deviation check against the same personal baseline.
        mad = np.median(np.abs(Xb - medians), axis=0) * 1.4826
        robust_z = np.abs(Xr - medians) / (mad + 0.5)
        range_flags = robust_z.max(axis=1) >= self.robust_z_threshold
        flagged = int((if_flags | range_flags).sum())

        meta.update({"baseline_count": len(base), "recent_count": len(recent),
                     "missing_fraction": round(missing_frac, 3), "recent_flagged": flagged,
                     "if_flagged": int(if_flags.sum()), "range_flagged": int(range_flags.sum())})
        window = {"window_start": recent[0].created_at, "window_end": recent[-1].created_at}

        # Require a sustained change (majority of recent window), not a single unusual day.
        if flagged * 2 <= len(recent):
            return self._result("no_notable_change", simulated, input_meta=meta, **window)

        base_mean, base_std = Xb.mean(axis=0), Xb.std(axis=0)
        rec_raw_mean = np.nanmean(np.where(np.isnan(raw_recent), np.nan, raw_recent), axis=0)
        changes: list[DimensionChange] = []
        for i, f in enumerate(FEATURES):
            if np.isnan(rec_raw_mean[i]):
                continue  # skipped everywhere recently -> say nothing about it
            delta = rec_raw_mean[i] - base_mean[i]
            if abs(delta) >= 1.0 and abs(delta) / (base_std[i] + 0.5) >= 1.0:
                changes.append(DimensionChange(f, LABELS_ID[f], "lower" if delta < 0 else "higher",
                                               round(float(base_mean[i]), 1), round(float(rec_raw_mean[i]), 1)))
        if not changes:
            return self._result("no_notable_change", simulated, input_meta=meta, **window)
        changes.sort(key=lambda c: abs(c.recent_mean - c.baseline_mean), reverse=True)
        uncertainty = "tinggi" if (missing_frac > 0.25 or len(base) < 10) else "sedang"
        return self._result("ok", simulated, input_meta=meta, changes=changes[:3], uncertainty=uncertainty, **window)


def describe(result: PatternResult) -> str:
    """Plain-language, tentative, non-diagnostic description (PRD §9.6)."""
    lower = [c.label for c in result.changes if c.direction == "lower"]
    higher = [c.label for c in result.changes if c.direction == "higher"]
    parts = []
    if lower:
        parts.append(f"{_join(lower)} lebih rendah")
    if higher:
        parts.append(f"{_join(higher)} lebih tinggi")
    n = result.input_meta.get("recent_count", 3)
    return (f"Dalam {n} check-in terakhirmu, kamu menilai {' dan '.join(parts)} dibanding biasanya "
            f"menurut jawabanmu sendiri sebelumnya. Ini hanya cerminan jawaban yang kamu isi — bukan diagnosis. "
            f"Apakah ini sesuai dengan yang kamu rasakan akhir-akhir ini?")


def _join(xs: list[str]) -> str:
    return xs[0] if len(xs) == 1 else ", ".join(xs[:-1]) + " dan " + xs[-1]
