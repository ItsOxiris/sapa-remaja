"""VisualReflectionProcessor — MediaPipe adapter interface. DISABLED.

Permitted future scope ONLY: on-device landmark overlay / framing check, with the user writing their own
reflection. Never: emotion recognition, mental-state inference, identity, demographics, risk scoring.
Never persist images, thumbnails, landmarks or embeddings.
"""
from typing import Protocol


class VisualProcessingDisabled(Exception):
    pass


class VisualReflectionProcessor(Protocol):
    def framing_check(self, image_bytes: bytes) -> dict: ...


class DisabledVisualProcessor:
    def framing_check(self, image_bytes: bytes) -> dict:
        raise VisualProcessingDisabled("Visual reflection is disabled pending legal/ethical/privacy review")
