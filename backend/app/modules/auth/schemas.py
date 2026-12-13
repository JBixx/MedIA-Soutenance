from typing import Optional
from uuid import UUID
from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class RegisterStep1(BaseModel):
    first_name: str = Field(min_length=2, max_length=100)
    last_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6)
    phone: Optional[str] = None
    gender: Optional[str] = None
    city: Optional[str] = None


class RegisterStep2(BaseModel):
    specialty: Optional[str] = None
    license_number: Optional[str] = None
    experience_years: Optional[int] = 0
    hospital: Optional[str] = None
    bio: Optional[str] = None
    consultation_fee: Optional[int] = None
    languages: Optional[str] = None


class RegisterStep3(BaseModel):
    available_days: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    accepts_emergency: bool = False
    consultation_types: Optional[str] = None


class DoctorRegisterRequest(BaseModel):
    """Full doctor registration (all 4 steps merged)."""
    first_name: str = Field(min_length=2, max_length=100)
    last_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6)
    phone: Optional[str] = None
    gender: Optional[str] = None
    city: Optional[str] = None
    specialty: Optional[str] = None
    license_number: Optional[str] = None
    experience_years: Optional[int] = 0
    hospital: Optional[str] = None
    bio: Optional[str] = None
    consultation_fee: Optional[int] = None
    languages: Optional[str] = None
    available_days: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    accepts_emergency: bool = False
    consultation_types: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class SessionLoginResponse(TokenResponse):
    """Unified login: role is read from DB (no client-side role tabs)."""
    surface: str  # doctor | hospital | admin
    account_role: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=6)
    new_password: str = Field(min_length=8)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10)
    new_password: str = Field(min_length=8)
    confirm_password: str = Field(min_length=8)


class DoctorPublicProfile(BaseModel):
    id: UUID
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    gender: Optional[str] = None
    city: Optional[str] = None
    specialty: Optional[str] = None
    hospital: Optional[str] = None
    experience_years: Optional[int] = None
    avatar: Optional[str] = None
    status: str
    is_active: bool
    must_change_password: bool = False
    account_role: str = "specialist"
    contract_status: str = "approved"

    class Config:
        from_attributes = True
