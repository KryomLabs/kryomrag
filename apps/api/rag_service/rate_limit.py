from collections import deque
from datetime import UTC, datetime, timedelta
from threading import Lock

from fastapi import HTTPException, status

MAX_FAILURES = 5
FAILURE_WINDOW = timedelta(minutes=5)
BLOCK_DURATION = timedelta(minutes=10)

_lock = Lock()
_failures: dict[str, deque[datetime]] = {}
_blocked_until: dict[str, datetime] = {}


def _now() -> datetime:
    return datetime.now(UTC)


def check_login_allowed(ip: str) -> None:
    with _lock:
        now = _now()
        blocked = _blocked_until.get(ip)

        if blocked and blocked > now:
            retry_after = max(1, int((blocked - now).total_seconds()))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many login attempts. Try again later.",
                headers={"Retry-After": str(retry_after)},
            )

        if blocked and blocked <= now:
            _blocked_until.pop(ip, None)
            _failures.pop(ip, None)


def record_login_failure(ip: str) -> None:
    with _lock:
        now = _now()
        attempts = _failures.setdefault(ip, deque())

        while attempts and now - attempts[0] > FAILURE_WINDOW:
            attempts.popleft()

        attempts.append(now)

        if len(attempts) >= MAX_FAILURES:
            _blocked_until[ip] = now + BLOCK_DURATION


def clear_login_failures(ip: str) -> None:
    with _lock:
        _failures.pop(ip, None)
        _blocked_until.pop(ip, None)
