"""Runtime configuration. Safe defaults only; secrets come from the environment."""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="SAPA_", extra="ignore")

    environment: str = "development"
    database_url: str = "sqlite:///./sapa_demo.db"

    # Demo mode enables the synthetic demo-session login. Must be false in production.
    demo_mode: bool = True

    # Hard lock for under-18 profiling flags. Only set to true after a signed legal
    # assessment (PP 17/2025 Art. 19), DPIA, institutional + safeguarding sign-off.
    legal_gate_cleared: bool = False

    session_ttl_minutes: int = 120
    cookie_secure: bool = False  # true behind TLS

    # Engineering gates for the pattern experiment (NOT clinical thresholds).
    pattern_min_baseline: int = 6
    pattern_recent_window: int = 3
    pattern_contamination: float = 0.1
    model_timeout_seconds: float = 5.0

    # Age-17 pathway (PP 17/2025 Art. 9) — placeholder policy until counsel approves.
    guardian_policy_17: str = "confirmation_required"

    rate_limit_per_minute: int = 30

    # "Today" for the once-per-day check-in rule. WIB (UTC+7) has no DST.
    local_utc_offset_hours: int = 7


@lru_cache
def get_settings() -> Settings:
    return Settings()
