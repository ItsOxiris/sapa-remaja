import os
import pathlib
import tempfile

_tmp = pathlib.Path(tempfile.mkdtemp()) / "test.db"
os.environ["SAPA_DATABASE_URL"] = f"sqlite:///{_tmp.as_posix()}"
os.environ["SAPA_DEMO_MODE"] = "true"
os.environ["SAPA_LEGAL_GATE_CLEARED"] = "false"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import db as dbmod  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import seed  # noqa: E402
from app.security import limiter  # noqa: E402
from app.services import ai  # noqa: E402

H = {"X-SAPA-CSRF": "1"}


@pytest.fixture(autouse=True)
def fresh_db():
    dbmod.Base.metadata.drop_all(dbmod.engine)
    dbmod.Base.metadata.create_all(dbmod.engine)
    with dbmod.SessionLocal() as s:
        seed(s)
    limiter.reset()
    ai.pattern_analyzer_factory = ai._pattern_analyzer
    ai.theme_analyzer_factory = ai._theme_analyzer
    yield


@pytest.fixture
def db():
    with dbmod.SessionLocal() as s:
        yield s


def login(account: str) -> TestClient:
    c = TestClient(app)
    r = c.post("/api/v1/auth/demo-session", json={"account": account}, headers=H)
    assert r.status_code == 200, r.text
    return c


@pytest.fixture
def as_user():
    return login
