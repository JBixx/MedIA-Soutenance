"""
Serveurs ICE (STUN/TURN) transmis aux navigateurs pour la visio.

Sans relais TURN, la vidéo ne passe qu'entre réseaux « ouverts » : deux participants sur des
réseaux différents (4G, box, réseau d'hôpital filtré) voient la salle et le chat, mais pas l'image.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import logging
import time

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

STUN_SERVERS = [
    {"urls": ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"]},
    {"urls": "stun:stun.cloudflare.com:3478"},
]
TTL_SECONDS = 12 * 3600
_cache: dict = {"until": 0.0, "servers": None}


def _cloudflare() -> list[dict] | None:
    url = (
        "https://rtc.live.cloudflare.com/v1/turn/keys/"
        f"{settings.CLOUDFLARE_TURN_KEY_ID}/credentials/generate-ice-servers"
    )
    try:
        response = httpx.post(
            url,
            headers={"Authorization": f"Bearer {settings.CLOUDFLARE_TURN_API_TOKEN}"},
            json={"ttl": TTL_SECONDS},
            timeout=8,
        )
        response.raise_for_status()
        servers = response.json().get("iceServers")
        return servers if isinstance(servers, list) else [servers] if isinstance(servers, dict) else None
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("TURN Cloudflare indisponible (%s)", exc)
        return None


def _turn_urls() -> list[str]:
    return [u.strip() for u in settings.TURN_URLS.split(",") if u.strip()]


def _coturn() -> list[dict]:
    # Identifiants temporaires du mécanisme « TURN REST API » de coturn.
    username = f"{int(time.time()) + TTL_SECONDS}:medcare"
    digest = hmac.new(settings.TURN_SECRET.encode(), username.encode(), hashlib.sha1).digest()
    return [{"urls": _turn_urls(), "username": username, "credential": base64.b64encode(digest).decode()}]


def get_ice_servers() -> dict:
    now = time.time()
    if _cache["servers"] is not None and now < _cache["until"]:
        return _cache["servers"]

    relay: list[dict] | None = None
    if settings.CLOUDFLARE_TURN_KEY_ID and settings.CLOUDFLARE_TURN_API_TOKEN:
        relay = _cloudflare()
    elif _turn_urls() and settings.TURN_SECRET:
        relay = _coturn()
    elif _turn_urls() and settings.TURN_USERNAME:
        relay = [{"urls": _turn_urls(), "username": settings.TURN_USERNAME, "credential": settings.TURN_CREDENTIAL}]

    result = {"ice_servers": STUN_SERVERS + (relay or []), "relay": bool(relay)}
    # Échec Cloudflare : on réessaie dans 1 min plutôt que de garder la config dégradée 6 h.
    _cache.update(servers=result, until=now + (TTL_SECONDS / 2 if relay or not settings.CLOUDFLARE_TURN_KEY_ID else 60))
    return result
