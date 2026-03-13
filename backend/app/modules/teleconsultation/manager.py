"""
In-memory room manager for WebRTC signaling.
"""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from typing import Dict

from fastapi import WebSocket


MAX_PARTICIPANTS_PER_ROOM = 2


@dataclass
class Participant:
    participant_id: str
    participant_name: str
    role: str
    websocket: WebSocket


class SignalingManager:
    def __init__(self) -> None:
        self.rooms: Dict[str, Dict[str, Participant]] = defaultdict(dict)

    async def connect(
        self,
        room_id: str,
        participant_id: str,
        participant_name: str,
        role: str,
        websocket: WebSocket,
    ) -> None:
        await websocket.accept()
        self.rooms[room_id][participant_id] = Participant(
            participant_id=participant_id,
            participant_name=participant_name,
            role=role,
            websocket=websocket,
        )

    def room_size(self, room_id: str) -> int:
        return len(self.rooms.get(room_id, {}))

    def is_room_full(self, room_id: str) -> bool:
        return self.room_size(room_id) >= MAX_PARTICIPANTS_PER_ROOM

    def list_peers(self, room_id: str, participant_id: str) -> list[dict]:
        participants = self.rooms.get(room_id, {})
        return [
            {
                "participant_id": p.participant_id,
                "participant_name": p.participant_name,
                "role": p.role,
            }
            for pid, p in participants.items()
            if pid != participant_id
        ]

    async def send_to(self, room_id: str, target_id: str, payload: dict) -> None:
        participant = self.rooms.get(room_id, {}).get(target_id)
        if participant:
            await participant.websocket.send_json(payload)

    async def broadcast(self, room_id: str, payload: dict, exclude_id: str | None = None) -> None:
        participants = self.rooms.get(room_id, {})
        for pid, participant in participants.items():
            if exclude_id and pid == exclude_id:
                continue
            await participant.websocket.send_json(payload)

    def disconnect(self, room_id: str, participant_id: str) -> None:
        room = self.rooms.get(room_id)
        if not room:
            return
        room.pop(participant_id, None)
        if not room:
            self.rooms.pop(room_id, None)


signaling_manager = SignalingManager()
