"""
In-memory room manager for WebRTC signaling (visio de groupe en maillage).

- `rooms`   : participants admis dans la salle (échangent audio/vidéo).
- `waiting` : invités en salle d'attente, en attente d'admission par un hôte.
Un hôte est un compte authentifié (spécialiste ou établissement) rattaché à la salle.
"""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field
from typing import Dict

from fastapi import WebSocket


MAX_PARTICIPANTS_PER_ROOM = 8
MAX_WAITING_PER_ROOM = 20
ALLOWED_ROLES = {"doctor", "hospital", "patient"}


@dataclass
class Participant:
    participant_id: str
    participant_name: str
    role: str
    websocket: WebSocket
    is_host: bool = False
    state: Dict[str, bool] = field(
        default_factory=lambda: {"mic": True, "cam": True, "hand": False, "screen": False}
    )

    def public(self) -> dict:
        return {
            "participant_id": self.participant_id,
            "participant_name": self.participant_name,
            "role": self.role,
            "is_host": self.is_host,
            "state": dict(self.state),
        }


class SignalingManager:
    def __init__(self) -> None:
        self.rooms: Dict[str, Dict[str, Participant]] = defaultdict(dict)
        self.waiting: Dict[str, Dict[str, Participant]] = defaultdict(dict)

    # ── Inscription ──

    async def _replace_existing(self, room_id: str, participant: Participant) -> None:
        """Une reconnexion du même participant ferme l'ancienne socket."""
        for registry in (self.rooms, self.waiting):
            existing = registry.get(room_id, {}).pop(participant.participant_id, None)
            if existing and existing.websocket is not participant.websocket:
                try:
                    await existing.websocket.close()
                except Exception:
                    pass

    async def admit(self, room_id: str, participant: Participant) -> None:
        await self._replace_existing(room_id, participant)
        self.rooms[room_id][participant.participant_id] = participant

    async def enqueue(self, room_id: str, participant: Participant) -> None:
        await self._replace_existing(room_id, participant)
        self.waiting[room_id][participant.participant_id] = participant

    def promote(self, room_id: str, participant_id: str) -> Participant | None:
        participant = self.waiting.get(room_id, {}).pop(participant_id, None)
        if participant:
            self.rooms[room_id][participant_id] = participant
        self._prune(room_id)
        return participant

    def take_waiting(self, room_id: str, participant_id: str) -> Participant | None:
        participant = self.waiting.get(room_id, {}).pop(participant_id, None)
        self._prune(room_id)
        return participant

    # ── Lecture ──

    def get(self, room_id: str, participant_id: str) -> Participant | None:
        return self.rooms.get(room_id, {}).get(participant_id)

    def is_admitted(self, room_id: str, participant_id: str) -> bool:
        return participant_id in self.rooms.get(room_id, {})

    def is_room_full(self, room_id: str, participant_id: str | None = None) -> bool:
        participants = self.rooms.get(room_id, {})
        if participant_id and participant_id in participants:
            return False
        return len(participants) >= MAX_PARTICIPANTS_PER_ROOM

    def is_waiting_full(self, room_id: str) -> bool:
        return len(self.waiting.get(room_id, {})) >= MAX_WAITING_PER_ROOM

    def list_peers(self, room_id: str, participant_id: str) -> list[dict]:
        return [p.public() for pid, p in self.rooms.get(room_id, {}).items() if pid != participant_id]

    def list_waiting(self, room_id: str) -> list[dict]:
        return [p.public() for p in self.waiting.get(room_id, {}).values()]

    def hosts(self, room_id: str) -> list[Participant]:
        return [p for p in self.rooms.get(room_id, {}).values() if p.is_host]

    # ── Envoi ──

    @staticmethod
    async def _safe_send(participant: Participant, payload: dict) -> None:
        try:
            await participant.websocket.send_json(payload)
        except Exception:
            # Socket fermée entre-temps : son propre handler fera le nettoyage.
            pass

    async def send_to(self, room_id: str, target_id: str, payload: dict) -> None:
        participant = self.rooms.get(room_id, {}).get(target_id)
        if participant:
            await self._safe_send(participant, payload)

    async def broadcast(self, room_id: str, payload: dict, exclude_id: str | None = None) -> None:
        for pid, participant in list(self.rooms.get(room_id, {}).items()):
            if exclude_id and pid == exclude_id:
                continue
            await self._safe_send(participant, payload)

    async def notify_hosts_waiting(self, room_id: str, knocking: dict | None = None) -> None:
        """Envoie la liste d'attente à jour aux hôtes ; `knocking` signale un nouvel arrivant."""
        payload = {"type": "waiting-list", "room_id": room_id, "waiting": self.list_waiting(room_id)}
        if knocking:
            payload["knocking"] = knocking
        for host in self.hosts(room_id):
            await self._safe_send(host, payload)

    # ── Départ ──

    def disconnect(self, room_id: str, participant_id: str, websocket: WebSocket | None = None) -> str | None:
        """Retire la connexion indiquée. Retourne 'room', 'waiting' ou None (rien retiré).
        Une ancienne socket remplacée par une reconnexion n'éjecte pas la nouvelle."""
        for name, registry in (("room", self.rooms), ("waiting", self.waiting)):
            current = registry.get(room_id, {}).get(participant_id)
            if current is None or (websocket is not None and current.websocket is not websocket):
                continue
            registry[room_id].pop(participant_id, None)
            self._prune(room_id)
            return name
        return None

    def _prune(self, room_id: str) -> None:
        for registry in (self.rooms, self.waiting):
            if room_id in registry and not registry[room_id]:
                registry.pop(room_id, None)


signaling_manager = SignalingManager()
