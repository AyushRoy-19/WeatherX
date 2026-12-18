"""In-memory TTL cache for forecast and geocoding payloads."""

from __future__ import annotations

from dataclasses import dataclass
import time
from typing import Generic, TypeVar

T = TypeVar("T")


@dataclass
class _CacheEntry(Generic[T]):
    value: T
    expires_at: float


class TTLCache(Generic[T]):
    """Simple monotonic-clock TTL cache with bounded capacity."""

    def __init__(self, ttl_seconds: int = 900, max_entries: int = 256) -> None:
        self.ttl_seconds = max(1, ttl_seconds)
        self.max_entries = max(1, max_entries)
        self._store: dict[str, _CacheEntry[T]] = {}

    def get(self, key: str) -> T | None:
        entry = self._store.get(key)
        if entry is None:
            return None
        if time.monotonic() >= entry.expires_at:
            self._store.pop(key, None)
            return None
        return entry.value

    def set(self, key: str, value: T) -> None:
        if len(self._store) >= self.max_entries:
            self._evict_expired_or_oldest()
        self._store[key] = _CacheEntry(
            value=value,
            expires_at=time.monotonic() + self.ttl_seconds,
        )

    def clear(self) -> None:
        self._store.clear()

    def _evict_expired_or_oldest(self) -> None:
        now = time.monotonic()
        expired = [k for k, v in self._store.items() if now >= v.expires_at]
        for key in expired:
            self._store.pop(key, None)

        if len(self._store) >= self.max_entries:
            oldest_key = min(self._store, key=lambda k: self._store[k].expires_at)
            self._store.pop(oldest_key, None)
