"""
Teleconsultation signaling routes (WebRTC + WebSocket).
"""

from __future__ import annotations

import uuid
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect, status

from app.core.deps import get_current_user
from app.modules.doctors.models import Doctor
from app.modules.teleconsultation.manager import signaling_manager
from app.modules.teleconsultation.schemas import TeleconsultationRoomCreateResponse

router = APIRouter(tags=["Teleconsultation"])


@router.post("/teleconsultation/rooms", response_model=TeleconsultationRoomCreateResponse)
def create_room(current_user: Doctor = Depends(get_current_user)):
    room_id = f"room-{uuid.uuid4().hex[:10]}"
    ws_query = urlencode(
        {
            "participant_id": str(current_user.id),
            "participant_name": f"Dr. {current_user.first_name} {current_user.last_name}",
            "role": "doctor",
        }
    )
    return TeleconsultationRoomCreateResponse(
        room_id=room_id,
        patient_join_url=f"/teleconsultation/join/{room_id}",
        websocket_url=f"/ws/teleconsultation/{room_id}?{ws_query}",
    )


@router.websocket("/ws/teleconsultation/{room_id}")
async def teleconsultation_signaling(
    websocket: WebSocket,
    room_id: str,
):
    participant_id = websocket.query_params.get("participant_id")
    participant_name = websocket.query_params.get("participant_name")
    role = websocket.query_params.get("role", "patient")

    if not participant_id or not participant_name:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Missing participant metadata")
        return

    if signaling_manager.is_room_full(room_id):
        await websocket.accept()
        await websocket.send_json(
            {"type": "error", "message": "La salle est complète (2 participants maximum)."}
        )
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Room full")
        return

    await signaling_manager.connect(room_id, participant_id, participant_name, role, websocket)
    peers = signaling_manager.list_peers(room_id, participant_id)

    await websocket.send_json(
        {
            "type": "room-state",
            "room_id": room_id,
            "self": {
                "participant_id": participant_id,
                "participant_name": participant_name,
                "role": role,
            },
            "peers": peers,
        }
    )

    await signaling_manager.broadcast(
        room_id,
        {
            "type": "peer-joined",
            "room_id": room_id,
            "participant": {
                "participant_id": participant_id,
                "participant_name": participant_name,
                "role": role,
            },
        },
        exclude_id=participant_id,
    )

    try:
        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type")
            target = data.get("target")

            if msg_type not in {"offer", "answer", "ice-candidate", "chat"}:
                await websocket.send_json({"type": "error", "message": "Message de signalisation invalide"})
                continue
            if not target:
                await websocket.send_json({"type": "error", "message": "Cible absente"})
                continue

            payload = {
                "type": msg_type,
                "room_id": room_id,
                "sender": {
                    "participant_id": participant_id,
                    "participant_name": participant_name,
                    "role": role,
                },
            }

            if msg_type in {"offer", "answer"}:
                payload["sdp"] = data.get("sdp")
            elif msg_type == "ice-candidate":
                payload["candidate"] = data.get("candidate")
            elif msg_type == "chat":
                payload["message"] = data.get("message", "")

            await signaling_manager.send_to(room_id, target, payload)
    except WebSocketDisconnect:
        signaling_manager.disconnect(room_id, participant_id)
        await signaling_manager.broadcast(
            room_id,
            {
                "type": "peer-left",
                "room_id": room_id,
                "participant_id": participant_id,
                "participant_name": participant_name,
                "role": role,
            },
        )
