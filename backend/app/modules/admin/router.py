"""
Admin API routes - doctors approval and platform statistics.
"""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_admin
from app.modules.admin.models import Admin
from app.modules.admin.schemas import (
    AdminDoctorUpdateRequest,
    AdminPlatformStats,
    AdminProfileUpdateRequest,
    AdminPublicProfile,
    DoctorApprovalItem,
    DoctorStatusUpdateRequest,
    AdminTeleconsultationOverview,
)
from app.modules.admin.service import (
    get_platform_stats,
    get_doctor_or_404,
    list_doctor_accounts,
    list_doctor_candidates,
    to_upload_url,
    delete_doctor_account,
    update_admin_profile,
    update_doctor_account,
    update_doctor_status,
    get_admin_teleconsultation_overview,
)

router = APIRouter(prefix="/admin", tags=["Administration"])


def _item(doctor) -> DoctorApprovalItem:
    return DoctorApprovalItem(
        id=doctor.id,
        email=doctor.email,
        first_name=doctor.first_name,
        last_name=doctor.last_name,
        phone=doctor.phone,
        city=doctor.city,
        specialty=doctor.specialty,
        hospital=doctor.hospital,
        status=doctor.status,
        has_cv=bool(doctor.cv_path),
        has_diploma=bool(doctor.diploma_path),
        has_license_doc=bool(doctor.license_doc_path),
        cv_url=to_upload_url(doctor.cv_path),
        motivation_letter_url=to_upload_url(doctor.motivation_letter_path),
        diploma_url=to_upload_url(doctor.diploma_path),
        license_doc_url=to_upload_url(doctor.license_doc_path),
        is_active=doctor.is_active,
        created_at=doctor.created_at,
        contract_status=doctor.contract_status or "approved",
        contract_submitted_at=doctor.contract_submitted_at,
        contract_reviewed_at=doctor.contract_reviewed_at,
        contract_note=doctor.contract_note,
        approval_email_sent=getattr(doctor, "approval_email_sent", None),
        temporary_password=getattr(doctor, "temporary_password", None),
    )


@router.get("/dashboard/stats", response_model=AdminPlatformStats)
def admin_dashboard_stats(
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    _ = current_admin
    return get_platform_stats(db)


@router.get("/teleconsultation/overview", response_model=AdminTeleconsultationOverview)
def admin_teleconsultation_overview(
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    _ = current_admin
    return get_admin_teleconsultation_overview(db)


@router.get("/profile", response_model=AdminPublicProfile)
def admin_profile(
    current_admin: Admin = Depends(get_current_admin),
):
    return current_admin


@router.put("/profile", response_model=AdminPublicProfile)
def admin_update_profile(
    payload: AdminProfileUpdateRequest,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return update_admin_profile(db, current_admin, payload)


@router.get("/doctors", response_model=list[DoctorApprovalItem])
def admin_list_doctors(
    status_filter: Optional[str] = Query(None, alias="status"),
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    _ = current_admin
    doctors = list_doctor_candidates(db, status_filter)
    return [
        _item(d)
        for d in doctors
    ]


@router.get("/doctors/accounts", response_model=list[DoctorApprovalItem])
def admin_list_doctor_accounts(
    status_filter: Optional[str] = Query(None, alias="status"),
    is_active: Optional[bool] = Query(None),
    specialty: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    _ = current_admin
    doctors = list_doctor_accounts(
        db=db,
        status_filter=status_filter,
        is_active=is_active,
        specialty=specialty,
        search=search,
    )
    return [
        _item(d)
        for d in doctors
    ]


@router.get("/doctors/{doctor_id}", response_model=DoctorApprovalItem)
def admin_get_doctor(
    doctor_id: UUID,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    _ = current_admin
    doctor = get_doctor_or_404(db, doctor_id)
    return _item(doctor)


@router.patch("/doctors/{doctor_id}/status", response_model=DoctorApprovalItem)
def admin_update_doctor_status(
    doctor_id: UUID,
    payload: DoctorStatusUpdateRequest,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    _ = current_admin
    doctor = update_doctor_status(db, doctor_id, payload.status)
    return _item(doctor)


@router.patch("/doctors/{doctor_id}", response_model=DoctorApprovalItem)
def admin_update_doctor_account(
    doctor_id: UUID,
    payload: AdminDoctorUpdateRequest,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    _ = current_admin
    doctor = update_doctor_account(db, doctor_id, payload)
    return _item(doctor)


@router.delete("/doctors/{doctor_id}", status_code=204)
def admin_delete_doctor_account(
    doctor_id: UUID,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    _ = current_admin
    delete_doctor_account(db, doctor_id)
