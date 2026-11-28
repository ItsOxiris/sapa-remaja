"""Structured JSON logging with redaction. Never log bodies, journal text, check-in values, tokens."""
import json
import logging
import sys

REDACT_KEYS = {"content", "note", "token", "password", "cookie", "authorization", "snapshot",
               "sleep", "mood", "energy", "concentration", "interest", "social", "message", "image"}

_STD = set(logging.LogRecord("", 0, "", 0, "", (), None).__dict__) | {"message", "asctime"}


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        out = {"level": record.levelname, "logger": record.name, "event": record.getMessage()}
        for k, v in record.__dict__.items():
            if k in _STD:
                continue
            out[k] = "[REDACTED]" if k.lower() in REDACT_KEYS else v
        return json.dumps(out, default=str)


def setup_logging() -> None:
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(JsonFormatter())
    root = logging.getLogger("sapa")
    root.handlers = [handler]
    root.setLevel(logging.INFO)
    root.propagate = False
