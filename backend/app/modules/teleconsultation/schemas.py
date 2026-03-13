from pydantic import BaseModel


class TeleconsultationRoomCreateResponse(BaseModel):
    room_id: str
    patient_join_url: str
    websocket_url: str
