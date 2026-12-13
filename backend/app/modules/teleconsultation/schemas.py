from typing import Optional
from uuid import UUID

from pydantic import BaseModel


class TeleconsultationRoomCreateRequest(BaseModel):
    appointment_id: Optional[UUID] = None


class TeleconsultationRoomCreateResponse(BaseModel):
    room_id: str
    appointment_id: Optional[UUID] = None
    patient_join_url: str
    hospital_join_url: str
    websocket_url: str
