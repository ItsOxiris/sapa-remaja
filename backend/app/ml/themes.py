"""JournalThemeAnalyzer — optional, separately consented journal-theme suggestions.

Taxonomy is deliberately narrow and NON-diagnostic (pending team/professional review).
No emotion inference, no personality labels, no self-harm/suicide classifier.

`MockKeywordThemeAnalyzer` is a deterministic DEMO SIMULATION, not IndoBERT. `IndoBertThemeAnalyzer`
is an interface stub: it raises ModelUnavailable until a licensed checkpoint + evaluated task exist.
"""
import re
from dataclasses import dataclass
from typing import Protocol

THEME_TAXONOMY = {
    "tugas_sekolah": "Tugas & kegiatan sekolah",
    "tidur_istirahat": "Tidur & istirahat",
    "pertemanan": "Pertemanan & hubungan sosial",
    "keluarga_rumah": "Keluarga & rumah",
    "kegiatan_harian": "Hobi & kegiatan harian",
}

_KEYWORDS = {
    "tugas_sekolah": ["tugas", "ujian", "ulangan", "pr", "sekolah", "nilai", "belajar", "presentasi"],
    "tidur_istirahat": ["tidur", "begadang", "ngantuk", "capek", "istirahat", "bangun"],
    "pertemanan": ["teman", "temen", "sahabat", "kelas", "geng", "nongkrong"],
    "keluarga_rumah": ["rumah", "ibu", "ayah", "mama", "papa", "keluarga", "adik", "kakak"],
    "kegiatan_harian": ["main", "olahraga", "musik", "game", "ekskul", "futsal", "gambar", "nonton"],
}


class ModelUnavailable(Exception):
    pass


@dataclass
class ThemeSuggestion:
    theme_key: str
    evidence_span: str


class JournalThemeAnalyzer(Protocol):
    model_key: str
    model_version: str
    is_simulated: bool

    def analyze(self, text: str) -> list[ThemeSuggestion]: ...


class MockKeywordThemeAnalyzer:
    model_key = "journal_theme_mock"
    model_version = "keyword-demo-0.1"
    is_simulated = True

    def analyze(self, text: str) -> list[ThemeSuggestion]:
        if not isinstance(text, str):
            raise ValueError("text must be str")
        sentences = [s.strip() for s in re.split(r"(?<=[.!?\n])\s+", text) if s.strip()]
        out: list[ThemeSuggestion] = []
        for key, words in _KEYWORDS.items():
            pattern = re.compile(r"\b(" + "|".join(map(re.escape, words)) + r")\b", re.IGNORECASE)
            for s in sentences:
                if pattern.search(s):
                    out.append(ThemeSuggestion(key, s[:200]))
                    break
        return out[:3]


class IndoBertThemeAnalyzer:
    """Placeholder adapter. Do not invent a checkpoint; configure one after licence + evaluation review."""
    model_key = "indobert_theme"
    model_version = "unconfigured"
    is_simulated = False

    def __init__(self, checkpoint_path: str | None = None):
        self.checkpoint_path = checkpoint_path

    def analyze(self, text: str) -> list[ThemeSuggestion]:
        raise ModelUnavailable("No approved IndoBERT checkpoint configured")
