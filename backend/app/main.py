import logging
import uuid

from fastapi import FastAPI, Request
from sqlalchemy import text

from . import errors
from .config import get_settings
from .db import SessionLocal
from .logging_conf import setup_logging
from .routers import admin, appointments, entries, me, referrals

setup_logging()
log = logging.getLogger("sapa")

app = FastAPI(title="SAPA Remaja AI — API (DEMO, synthetic data only)", version="0.1.0",
              description="Prototype. Not a diagnostic, therapeutic, or emergency service.")
errors.install(app)


@app.middleware("http")
async def correlation_and_headers(request: Request, call_next):
    request.state.correlation_id = uuid.uuid4().hex[:16]
    response = await call_next(request)
    response.headers["X-Correlation-ID"] = request.state.correlation_id
    if request.url.path.startswith("/api/"):
        # Private API data must never be cached by browsers, proxies, or the service worker.
        response.headers["Cache-Control"] = "no-store"
        response.headers["Pragma"] = "no-cache"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    # Route template only; never bodies or query values.
    route = request.scope.get("route")
    log.info("request", extra={"method": request.method, "route": getattr(route, "path", "unmatched"),
                               "status": response.status_code, "correlation_id": request.state.correlation_id})
    return response


for r in (me.router, entries.router, referrals.router, appointments.router, admin.router):
    app.include_router(r)


@app.get("/api/health", tags=["ops"])
def health():
    return {"status": "ok"}


@app.get("/api/ready", tags=["ops"])
def ready():
    try:
        with SessionLocal() as db:
            db.execute(text("select 1"))
        return {"status": "ready", "demo_mode": get_settings().demo_mode}
    except Exception:
        return {"status": "not_ready"}
