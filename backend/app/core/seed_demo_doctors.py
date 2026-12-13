"""
Médecins de démonstration validés (visibles app patient) si aucun médecin validé en base.
Photos : URLs publiques stables (randomuser.me).
"""

from sqlalchemy.orm import Session
from sqlalchemy import func

from app.modules.doctors.models import Doctor
from app.core.security import hash_password

_DEMO_PASSWORD = "Doctor123!"

_DEMO_DOCTORS = [
    {
        "email": "demo.dr.martin@media-care.cg",
        "first_name": "Claire",
        "last_name": "Martin",
        "specialty": "Cardiologue",
        "city": "Brazzaville",
        "hospital": "CHU Brazzaville",
        "experience_years": 12,
        "consultation_fee": 25000,
        "avatar": "https://randomuser.me/api/portraits/women/65.jpg",
    },
    {
        "email": "demo.dr.nkounkou@media-care.cg",
        "first_name": "Jean",
        "last_name": "Nkounkou",
        "specialty": "Neurologue",
        "city": "Pointe-Noire",
        "hospital": "Clinique Les Oliviers",
        "experience_years": 18,
        "consultation_fee": 30000,
        "avatar": "https://randomuser.me/api/portraits/men/32.jpg",
    },
    {
        "email": "demo.dr.obiang@media-care.cg",
        "first_name": "Sylvie",
        "last_name": "Obiang",
        "specialty": "Dermatologue",
        "city": "Brazzaville",
        "hospital": "Cabinet dermatologie Centre-ville",
        "experience_years": 9,
        "consultation_fee": 20000,
        "avatar": "https://randomuser.me/api/portraits/women/44.jpg",
    },
    {
        "email": "demo.dr.moungalla@media-care.cg",
        "first_name": "David",
        "last_name": "Moungalla",
        "specialty": "Pédiatre",
        "city": "Brazzaville",
        "hospital": "Polyclinique El Rapha",
        "experience_years": 14,
        "consultation_fee": 18000,
        "avatar": "https://randomuser.me/api/portraits/men/76.jpg",
    },
    {
        "email": "demo.dr.kimbembe@media-care.cg",
        "first_name": "Grace",
        "last_name": "Kimbembe",
        "specialty": "Généraliste",
        "city": "Dolisie",
        "hospital": "CMS Dolisie",
        "experience_years": 7,
        "consultation_fee": 15000,
        "avatar": "https://randomuser.me/api/portraits/women/68.jpg",
    },
    {
        "email": "demo.dr.loundou@media-care.cg",
        "first_name": "Patrick",
        "last_name": "Loundou",
        "specialty": "Ophtalmologue",
        "city": "Pointe-Noire",
        "hospital": "Centre visuel Atlantic",
        "experience_years": 20,
        "consultation_fee": 35000,
        "avatar": "https://randomuser.me/api/portraits/men/52.jpg",
    },
]


def ensure_demo_validated_doctors(db: Session) -> int:
    """Retourne le nombre de médecins insérés (0 si déjà des profils validés)."""
    validated = db.query(func.count(Doctor.id)).filter(Doctor.status == "validated").scalar() or 0
    if validated > 0:
        return 0

    inserted = 0
    for row in _DEMO_DOCTORS:
        exists = db.query(Doctor).filter(Doctor.email == row["email"]).first()
        if exists:
            continue
        doc = Doctor(
            email=row["email"],
            hashed_password=hash_password(_DEMO_PASSWORD),
            first_name=row["first_name"],
            last_name=row["last_name"],
            phone="+242060000000",
            city=row["city"],
            specialty=row["specialty"],
            hospital=row["hospital"],
            experience_years=row["experience_years"],
            consultation_fee=row["consultation_fee"],
            bio=f"Praticien {row['specialty']} — consultations sur rendez-vous.",
            avatar=row["avatar"],
            status="validated",
            is_active=True,
            must_change_password=False,
        )
        db.add(doc)
        inserted += 1
    if inserted:
        db.commit()
    return inserted
