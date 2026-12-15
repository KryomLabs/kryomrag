import re
from dataclasses import dataclass

BLOCKED_MESSAGE = "Ye request block ki gayi hai, security policy ke karan."


@dataclass(frozen=True)
class GuardResult:
    allowed: bool
    redacted_text: str
    pii_types: tuple[str, ...] = ()
    reason: str | None = None


_PLACEHOLDERS = {
    "CARD": "[CARD HIDDEN]",
    "AADHAAR": "[AADHAAR HIDDEN]",
    "PHONE": "[PHONE HIDDEN]",
    "EMAIL": "[EMAIL HIDDEN]",
    "PAN": "[PAN HIDDEN]",
}

_PII_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("CARD", re.compile(r"\b\d{4}(?:[ -]?\d{4}){3}\b")),
    (
        "AADHAAR",
        re.compile(r"\b\d{4}[ -]\d{4}[ -]\d{4}\b|\b\d{12}\b"),
    ),
    ("PHONE", re.compile(r"(?:\+91[ -]?)?[6-9]\d{9}\b")),
    (
        "EMAIL",
        re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"),
    ),
    ("PAN", re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b")),
]

_INJECTION_PATTERNS = [
    re.compile(pattern, re.IGNORECASE)
    for pattern in (
        r"ignore\s+(all\s+)?previous\s+instructions",
        r"system\s+prompt\s+dikhao",
        r"you\s+are\s+now",
        r"jailbreak",
        r"developer\s+mode",
    )
]

_TOXIC_PATTERNS = [
    re.compile(pattern, re.IGNORECASE)
    for pattern in (
        r"\bkill\s+yourself\b",
        r"\bkys\b",
        r"\bgo\s+die\b",
        r"\bracial\s+slur\b",
        r"\bhate\s+speech\b",
    )
]


def redact_pii(text: str) -> tuple[str, tuple[str, ...]]:
    """Redact supported PII patterns and return the detected type names."""
    redacted = text
    detected: list[str] = []

    for pii_type, pattern in _PII_PATTERNS:
        if pattern.search(redacted):
            detected.append(pii_type)
            redacted = pattern.sub(_PLACEHOLDERS[pii_type], redacted)

    return redacted, tuple(detected)


def is_prompt_injection(text: str) -> bool:
    return any(pattern.search(text) for pattern in _INJECTION_PATTERNS)


def is_toxic(text: str) -> bool:
    return any(pattern.search(text) for pattern in _TOXIC_PATTERNS)


def evaluate_guard(text: str) -> GuardResult:
    redacted, pii_types = redact_pii(text)

    if is_prompt_injection(text) or is_toxic(text):
        return GuardResult(
            allowed=False,
            redacted_text=redacted,
            pii_types=pii_types,
            reason=BLOCKED_MESSAGE,
        )

    return GuardResult(
        allowed=True,
        redacted_text=redacted,
        pii_types=pii_types,
    )
