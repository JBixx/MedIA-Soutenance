"""
Limitation des tentatives de connexion (en mémoire du processus).

Indispensable dès que l'application est exposée sur Internet (ngrok) : empêche
de tester des mots de passe en boucle sur un compte.
"""

import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import HTTPException, Request

WINDOW_SECONDS = 15 * 60
MAX_FAILURES_PER_ACCOUNT = 5
MAX_FAILURES_PER_IP = 20

_lock = threading.Lock()
_failures: Dict[str, Deque[float]] = defaultdict(deque)


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    return forwarded.split(",")[0].strip() or (request.client.host if request.client else "inconnu")


def _prune(key: str, now: float) -> Deque[float]:
    history = _failures[key]
    while history and now - history[0] > WINDOW_SECONDS:
        history.popleft()
    return history


def check_login_allowed(email: str, ip: str) -> None:
    now = time.monotonic()
    with _lock:
        account = _prune(f"account:{email.lower()}", now)
        address = _prune(f"ip:{ip}", now)
        if len(account) >= MAX_FAILURES_PER_ACCOUNT or len(address) >= MAX_FAILURES_PER_IP:
            retry = int(WINDOW_SECONDS - (now - (account or address)[0])) // 60 + 1
            raise HTTPException(
                status_code=429,
                detail=f"Trop de tentatives de connexion. Réessayez dans {retry} minute(s).",
            )


def record_login_failure(email: str, ip: str) -> None:
    now = time.monotonic()
    with _lock:
        _failures[f"account:{email.lower()}"].append(now)
        _failures[f"ip:{ip}"].append(now)


def record_login_success(email: str) -> None:
    with _lock:
        _failures.pop(f"account:{email.lower()}", None)
