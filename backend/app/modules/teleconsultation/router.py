"""
Teleconsultation signaling routes (WebRTC + WebSocket).
"""

from __future__ import annotations

import asyncio
import re
import uuid
from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Body, Depends, HTTPException, WebSocket, status
from fastapi.concurrency import run_in_threadpool
from sqlalchemy.orm import Session

from app.core.database import SessionLocal, get_db
from app.core.deps import get_current_user
from app.core.security import decode_token
from app.modules.consultations.models import Appointment
from app.modules.consultations.service import (
    ensure_appointment_video_room,
    get_appointment,
)
from app.modules.doctors.models import Doctor
from app.modules.teleconsultation.ice import get_ice_servers
from app.modules.teleconsultation.manager import Participant, signaling_manager
from app.modules.teleconsultation.schemas import (
    TeleconsultationRoomCreateRequest,
    TeleconsultationRoomCreateResponse,
)

router = APIRouter(tags=["Teleconsultation"])

ROOM_ID_RE = re.compile(r"^room-[A-Za-z0-9-]{4,64}$")
GUEST_ID_RE = re.compile(r"^guest-[A-Za-z0-9-]{8,64}$")
PEER_SIGNALS = {"offer", "answer", "ice-candidate", "hangup"}
REACTIONS = {"👍", "❤️", "😂", "😮", "👏", "🎉", "🙏"}
STATE_KEYS = ("mic", "cam", "hand", "screen")
HELLO_TIMEOUT_S = 10
MAX_CHAT_LENGTH = 2000


def _room_payload(room_id: str, user: Doctor, role: str, appointment_id: UUID | None = None) -> TeleconsultationRoomCreateResponse:
    # L'identité n'est plus portée par l'URL : le client s'identifie par un message « hello »
    # (jeton d'accès pour les hôtes, simple nom pour les invités admis depuis la salle d'attente).
    return TeleconsultationRoomCreateResponse(
        room_id=room_id,
        appointment_id=appointment_id,
        patient_join_url=f"/teleconsultation/join/{room_id}",
        hospital_join_url=f"/teleconsultation/join/{room_id}",
        websocket_url=f"/api/v1/ws/teleconsultation/{room_id}",
    )


def _can_access_appointment(user: Doctor, appointment) -> bool:
    return appointment.doctor_id == user.id or appointment.requesting_doctor_id == user.id


def _role_for_user(user: Doctor, appointment) -> str:
    account_role = getattr(user, "account_role", None) or "specialist"
    if appointment.requesting_doctor_id == user.id or account_role == "hospital":
        return "hospital"
    return "doctor"


@router.get("/teleconsultation/ice-servers")
def ice_servers():
    """Serveurs STUN/TURN pour WebRTC (public : les invités en ont aussi besoin)."""
    return get_ice_servers()


@router.post("/teleconsultation/rooms", response_model=TeleconsultationRoomCreateResponse)
def create_room(
    data: TeleconsultationRoomCreateRequest = Body(default=TeleconsultationRoomCreateRequest()),
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appointment_id = data.appointment_id
    if appointment_id:
        appointment = get_appointment(db, appointment_id)
        if not appointment:
            raise HTTPException(status_code=404, detail="Rendez-vous introuvable")
        if not _can_access_appointment(current_user, appointment):
            raise HTTPException(status_code=403, detail="Accès refusé à cette téléconsultation")
        room_id = ensure_appointment_video_room(appointment)
        db.add(appointment)
        db.commit()
        db.refresh(appointment)
        return _room_payload(room_id, current_user, _role_for_user(current_user, appointment), appointment.id)

    room_id = f"room-{uuid.uuid4().hex[:10]}"
    account_role = getattr(current_user, "account_role", None) or "specialist"
    role = "hospital" if account_role == "hospital" else "doctor"
    return _room_payload(room_id, current_user, role)


@router.get("/teleconsultation/rooms/{appointment_id}", response_model=TeleconsultationRoomCreateResponse)
def get_or_create_appointment_room(
    appointment_id: UUID,
    current_user: Doctor = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appointment = get_appointment(db, appointment_id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Rendez-vous introuvable")
    if not _can_access_appointment(current_user, appointment):
        raise HTTPException(status_code=403, detail="Accès refusé à cette téléconsultation")
    room_id = ensure_appointment_video_room(appointment)
    db.add(appointment)
    db.commit()
    db.refresh(appointment)
    return _room_payload(room_id, current_user, _role_for_user(current_user, appointment), appointment.id)


def _resolve_host(token: str, room_id: str) -> Optional[dict]:
    """Identifie un hôte (spécialiste ou établissement) à partir de son jeton d'accès.
    Si la salle est rattachée à un rendez-vous, seuls ses participants en sont hôtes."""
    payload = decode_token(token)
    if not payload or payload.get("type") != "access" or not payload.get("sub"):
        return None
    try:
        user_id = UUID(str(payload["sub"]))
    except ValueError:
        return None
    db = SessionLocal()
    try:
        user = db.query(Doctor).filter(Doctor.id == user_id).first()
        if not user or not user.is_active:
            return None
        if int(payload.get("tv", 0)) != int(user.token_version or 0):
            return None  # session révoquée
        linked = db.query(Appointment).filter(Appointment.location.contains(room_id)).all()
        if linked and not any(user.id in (a.doctor_id, a.requesting_doctor_id) for a in linked):
            return None
        account_role = getattr(user, "account_role", None) or "specialist"
        if account_role == "hospital":
            role, name = "hospital", user.hospital or f"{user.first_name} {user.last_name}".strip()
        else:
            role, name = "doctor", f"Dr. {user.first_name} {user.last_name}".strip()
        return {"id": str(user.id), "name": name or "Hôte", "role": role}
    finally:
        db.close()


def _clean_name(value) -> str:
    name = re.sub(r"\s+", " ", str(value or "")).strip()
    return name[:80] or "Invité"


async def _reject(websocket: WebSocket, message: str) -> None:
    try:
        await websocket.send_json({"type": "error", "fatal": True, "message": message})
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
    except Exception:
        pass


async def _enter_room(room_id: str, participant: Participant) -> None:
    """Envoie l'état de la salle au nouvel arrivant et l'annonce aux autres."""
    state = {
        "type": "room-state",
        "room_id": room_id,
        "self": participant.public(),
        "peers": signaling_manager.list_peers(room_id, participant.participant_id),
    }
    if participant.is_host:
        state["waiting"] = signaling_manager.list_waiting(room_id)
    await participant.websocket.send_json(state)
    await signaling_manager.broadcast(
        room_id,
        {"type": "peer-joined", "room_id": room_id, "participant": participant.public()},
        exclude_id=participant.participant_id,
    )


async def _handle_host_action(room_id: str, host: Participant, msg_type: str, target: Optional[str]) -> None:
    if msg_type == "admit-all":
        targets = [p["participant_id"] for p in signaling_manager.list_waiting(room_id)]
    else:
        targets = [target] if target else []
    for target_id in targets:
        if msg_type in ("admit", "admit-all"):
            if signaling_manager.is_room_full(room_id):
                await host.websocket.send_json({"type": "error", "message": "La salle est complète."})
                break
            guest = signaling_manager.promote(room_id, target_id)
            if guest:
                await _enter_room(room_id, guest)
        else:  # deny
            guest = signaling_manager.take_waiting(room_id, target_id)
            if guest:
                try:
                    await guest.websocket.send_json({"type": "denied", "message": "L’hôte a refusé votre demande."})
                    await guest.websocket.close()
                except Exception:
                    pass
    await signaling_manager.notify_hosts_waiting(room_id)


@router.websocket("/ws/teleconsultation/{room_id}")
async def teleconsultation_signaling(websocket: WebSocket, room_id: str):
    await websocket.accept()
    if not ROOM_ID_RE.match(room_id):
        await _reject(websocket, "Salle invalide.")
        return

    # Premier message obligatoire : identification (le jeton ne transite jamais par l'URL).
    try:
        hello = await asyncio.wait_for(websocket.receive_json(), timeout=HELLO_TIMEOUT_S)
    except Exception:
        await _reject(websocket, "Identification manquante.")
        return
    if not isinstance(hello, dict) or hello.get("type") != "hello":
        await _reject(websocket, "Identification manquante.")
        return

    token = hello.get("token")
    host = await run_in_threadpool(_resolve_host, str(token), room_id) if token else None
    if host:
        participant = Participant(host["id"], host["name"], host["role"], websocket, is_host=True)
    else:
        guest_id = str(hello.get("participant_id") or "")
        if not GUEST_ID_RE.match(guest_id):
            guest_id = f"guest-{uuid.uuid4().hex}"
        participant = Participant(guest_id, _clean_name(hello.get("participant_name")), "patient", websocket)
    initial_state = hello.get("state") if isinstance(hello.get("state"), dict) else {}
    for key in ("mic", "cam"):
        if key in initial_state:
            participant.state[key] = bool(initial_state[key])
    participant_id = participant.participant_id

    if participant.is_host:
        if signaling_manager.is_room_full(room_id, participant_id):
            await _reject(websocket, "La salle est complète.")
            return
        await signaling_manager.admit(room_id, participant)
        await _enter_room(room_id, participant)
    else:
        if signaling_manager.is_waiting_full(room_id):
            await _reject(websocket, "Trop de personnes en attente. Réessayez plus tard.")
            return
        await signaling_manager.enqueue(room_id, participant)
        await websocket.send_json(
            {
                "type": "waiting",
                "room_id": room_id,
                "self": participant.public(),
                "host_present": bool(signaling_manager.hosts(room_id)),
            }
        )
        await signaling_manager.notify_hosts_waiting(room_id, knocking=participant.public())

    try:
        while True:
            try:
                data = await websocket.receive_json()
            except ValueError:
                continue
            if not isinstance(data, dict):
                continue
            # Un invité en salle d'attente ne peut rien envoyer tant qu'il n'est pas admis.
            if not signaling_manager.is_admitted(room_id, participant_id):
                continue

            msg_type = data.get("type")
            target = data.get("target")
            sender = {
                "participant_id": participant_id,
                "participant_name": participant.participant_name,
                "role": participant.role,
            }

            if msg_type in PEER_SIGNALS:
                if not target or not signaling_manager.is_admitted(room_id, str(target)):
                    continue
                payload = {"type": msg_type, "room_id": room_id, "sender": sender}
                if msg_type in {"offer", "answer"}:
                    payload["sdp"] = data.get("sdp")
                elif msg_type == "ice-candidate":
                    payload["candidate"] = data.get("candidate")
                await signaling_manager.send_to(room_id, str(target), payload)

            elif msg_type == "chat":
                text = str(data.get("message") or "").strip()[:MAX_CHAT_LENGTH]
                if text:
                    await signaling_manager.broadcast(
                        room_id,
                        {
                            "type": "chat",
                            "id": uuid.uuid4().hex,
                            "sender": sender,
                            "message": text,
                            "sent_at": datetime.now(timezone.utc).isoformat(),
                        },
                        exclude_id=participant_id,
                    )

            elif msg_type == "reaction":
                if data.get("emoji") in REACTIONS:
                    await signaling_manager.broadcast(
                        room_id,
                        {"type": "reaction", "sender": sender, "emoji": data["emoji"]},
                        exclude_id=participant_id,
                    )

            elif msg_type == "media-state":
                state = data.get("state") if isinstance(data.get("state"), dict) else {}
                for key in STATE_KEYS:
                    if key in state:
                        participant.state[key] = bool(state[key])
                await signaling_manager.broadcast(
                    room_id,
                    {"type": "peer-state", "participant_id": participant_id, "state": dict(participant.state)},
                    exclude_id=participant_id,
                )

            elif msg_type in {"admit", "deny", "admit-all"} and participant.is_host:
                await _handle_host_action(room_id, participant, msg_type, str(target) if target else None)

    except Exception:  # noqa: BLE001 — WebSocketDisconnect ou coupure réseau : libérer la place
        pass

    removed_from = signaling_manager.disconnect(room_id, participant_id, websocket)
    if removed_from == "room":
        await signaling_manager.broadcast(
            room_id,
            {"type": "peer-left", "room_id": room_id, "participant_id": participant_id},
        )
    elif removed_from == "waiting":
        await signaling_manager.notify_hosts_waiting(room_id)
