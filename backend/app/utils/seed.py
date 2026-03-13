"""
Seed the database with test data for development.
Run: python -m app.utils.seed
"""

import uuid
from datetime import datetime, timezone, timedelta

from app.core.database import SessionLocal, engine, Base
from app.core.config import settings
from app.core.security import hash_password
from app.modules.admin.models import Admin
from app.modules.doctors.models import Doctor
from app.modules.patients.models import Patient, Favorite, Review, Payment
from app.modules.consultations.models import Consultation, Appointment


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        existing = db.query(Doctor).first()
        if existing:
            print("Database already has data. Skipping seed.")
            return

        now = datetime.now(timezone.utc)
        hashed = hash_password("password123")

        admin = Admin(
            id=uuid.UUID("20000000-0000-0000-0000-000000000001"),
            email=settings.ADMIN_DEFAULT_EMAIL,
            hashed_password=hash_password(settings.ADMIN_DEFAULT_PASSWORD),
            first_name=settings.ADMIN_DEFAULT_FIRST_NAME,
            last_name=settings.ADMIN_DEFAULT_LAST_NAME,
            is_active=True,
        )
        db.add(admin)

        # ── Doctors ──
        doctors = [
            Doctor(
                id=uuid.UUID("00000000-0000-0000-0000-000000000001"),
                email="dr.malonga@media-care.cg",
                hashed_password=hashed,
                first_name="Patrick",
                last_name="Malonga",
                phone="+242 06 900 1234",
                gender="male",
                city="Brazzaville",
                specialty="Cardiologist",
                license_number="MED-CG-001",
                experience_years=12,
                hospital="CHU de Brazzaville",
                bio="Cardiologue expérimenté, spécialisé en insuffisance cardiaque et échocardiographie.",
                consultation_fee=15000,
                languages="Français, Lingala",
                available_days="Lun,Mar,Mer,Jeu,Ven",
                start_time="08:00",
                end_time="17:00",
                accepts_emergency=True,
                consultation_types="video,cabinet",
                status="validated",
                is_active=True,
            ),
            Doctor(
                id=uuid.UUID("00000000-0000-0000-0000-000000000002"),
                email="dr.moukassa@media-care.cg",
                hashed_password=hashed,
                first_name="Sylvie",
                last_name="Moukassa",
                phone="+242 06 900 5678",
                gender="female",
                city="Brazzaville",
                specialty="Dermatologist",
                license_number="MED-CG-002",
                experience_years=8,
                hospital="Clinique Médicale du Centre",
                bio="Dermatologue spécialisée dans les pathologies cutanées tropicales.",
                consultation_fee=12000,
                languages="Français, Kituba",
                available_days="Lun,Mar,Mer,Ven",
                start_time="09:00",
                end_time="16:00",
                accepts_emergency=False,
                consultation_types="video,cabinet",
                status="validated",
                is_active=True,
            ),
            Doctor(
                id=uuid.UUID("00000000-0000-0000-0000-000000000003"),
                email="dr.nguesso@media-care.cg",
                hashed_password=hashed,
                first_name="Jean",
                last_name="Nguesso",
                phone="+242 06 800 1111",
                gender="male",
                city="Pointe-Noire",
                specialty="Neurologist",
                license_number="MED-CG-003",
                experience_years=15,
                hospital="Hôpital Général de Pointe-Noire",
                bio="Neurologue avec expertise en AVC et epilepsie.",
                consultation_fee=20000,
                languages="Français, Anglais",
                available_days="Lun,Mer,Ven",
                start_time="08:00",
                end_time="15:00",
                accepts_emergency=True,
                consultation_types="video,cabinet",
                status="validated",
                is_active=True,
            ),
            Doctor(
                id=uuid.UUID("00000000-0000-0000-0000-000000000004"),
                email="dr.okamba@media-care.cg",
                hashed_password=hashed,
                first_name="Marie",
                last_name="Okamba",
                phone="+242 06 700 2222",
                gender="female",
                city="Brazzaville",
                specialty="Pediatrician",
                license_number="MED-CG-004",
                experience_years=10,
                hospital="CHU de Brazzaville",
                bio="Pédiatre passionnée, spécialisée en néonatologie.",
                consultation_fee=10000,
                languages="Français, Lingala, Kituba",
                available_days="Lun,Mar,Mer,Jeu,Ven,Sam",
                start_time="07:30",
                end_time="18:00",
                accepts_emergency=True,
                consultation_types="video,cabinet,domicile",
                status="validated",
                is_active=True,
            ),
            Doctor(
                id=uuid.UUID("00000000-0000-0000-0000-000000000005"),
                email="dr.massamba@media-care.cg",
                hashed_password=hashed,
                first_name="Alain",
                last_name="Massamba",
                phone="+242 06 600 3333",
                gender="male",
                city="Brazzaville",
                specialty="General",
                license_number="MED-CG-005",
                experience_years=6,
                hospital="Centre Médical de Talangaï",
                bio="Médecin généraliste dévoué, consultations en ligne et en cabinet.",
                consultation_fee=8000,
                languages="Français",
                available_days="Lun,Mar,Mer,Jeu,Ven",
                start_time="08:00",
                end_time="17:00",
                accepts_emergency=False,
                consultation_types="video,cabinet",
                status="validated",
                is_active=True,
            ),
            Doctor(
                id=uuid.UUID("00000000-0000-0000-0000-000000000006"),
                email="dr.banga@media-care.cg",
                hashed_password=hashed,
                first_name="Celine",
                last_name="Banga",
                phone="+242 06 500 4444",
                gender="female",
                city="Pointe-Noire",
                specialty="Gynecologist",
                license_number="MED-CG-006",
                experience_years=11,
                hospital="Clinique Mama Mwana",
                bio="Gynécologue-obstétricienne, suivi de grossesse et echographies.",
                consultation_fee=18000,
                languages="Français, Lingala",
                available_days="Lun,Mar,Jeu,Ven",
                start_time="08:00",
                end_time="16:00",
                accepts_emergency=True,
                consultation_types="video,cabinet",
                status="validated",
                is_active=True,
            ),
            Doctor(
                id=uuid.UUID("00000000-0000-0000-0000-000000000007"),
                email="dr.obami@media-care.cg",
                hashed_password=hashed,
                first_name="Fiston",
                last_name="Obami",
                phone="+242 06 400 5555",
                gender="male",
                city="Brazzaville",
                specialty="Ophthalmologist",
                license_number="MED-CG-007",
                experience_years=9,
                hospital="Centre Ophtalmologique National",
                bio="Ophtalmologue spécialisé en chirurgie de la cataracte et glaucome.",
                consultation_fee=15000,
                languages="Français, Anglais",
                available_days="Mar,Mer,Jeu,Ven",
                start_time="09:00",
                end_time="17:00",
                accepts_emergency=False,
                consultation_types="cabinet",
                status="validated",
                is_active=True,
            ),
            Doctor(
                id=uuid.UUID("00000000-0000-0000-0000-000000000008"),
                email="dr.nzaba@media-care.cg",
                hashed_password=hashed,
                first_name="Grace",
                last_name="Nzaba",
                phone="+242 06 300 6666",
                gender="female",
                city="Brazzaville",
                specialty="Orthopedist",
                license_number="MED-CG-008",
                experience_years=7,
                hospital="CHU de Brazzaville",
                bio="Orthopédiste spécialisée en traumatologie sportive.",
                consultation_fee=16000,
                languages="Français",
                available_days="Lun,Mer,Ven",
                start_time="08:00",
                end_time="15:00",
                accepts_emergency=True,
                consultation_types="video,cabinet",
                status="validated",
                is_active=True,
            ),
        ]

        for d in doctors:
            db.add(d)
        db.flush()

        # ── Patients (with auth for mobile) ──
        patient_password = hash_password("patient123")
        patients = [
            Patient(
                id=uuid.UUID("10000000-0000-0000-0000-000000000001"),
                doctor_id=uuid.UUID("00000000-0000-0000-0000-000000000001"),
                email="jean@email.com",
                hashed_password=patient_password,
                first_name="Jean",
                last_name="Mbemba",
                phone="+242 06 100 0001",
                gender="male",
                city="Brazzaville",
                age=35,
                blood_group="O+",
                allergies=["Pénicilline"],
                chronic_conditions=["Hypertension"],
                status="active",
                is_active=True,
            ),
            Patient(
                id=uuid.UUID("10000000-0000-0000-0000-000000000002"),
                doctor_id=uuid.UUID("00000000-0000-0000-0000-000000000001"),
                email="marie.louemba@email.com",
                hashed_password=patient_password,
                first_name="Marie",
                last_name="Louemba",
                phone="+242 06 100 0002",
                gender="female",
                city="Brazzaville",
                age=28,
                blood_group="A+",
                status="active",
                is_active=True,
            ),
            Patient(
                id=uuid.UUID("10000000-0000-0000-0000-000000000003"),
                doctor_id=uuid.UUID("00000000-0000-0000-0000-000000000002"),
                email="paul.makosso@email.com",
                hashed_password=patient_password,
                first_name="Paul",
                last_name="Makosso",
                phone="+242 06 100 0003",
                gender="male",
                city="Pointe-Noire",
                age=42,
                blood_group="B+",
                chronic_conditions=["Diabète type 2"],
                status="active",
                is_active=True,
            ),
            Patient(
                id=uuid.UUID("10000000-0000-0000-0000-000000000004"),
                doctor_id=uuid.UUID("00000000-0000-0000-0000-000000000004"),
                email="rachel.tsiba@email.com",
                hashed_password=patient_password,
                first_name="Rachel",
                last_name="Tsiba",
                phone="+242 06 100 0004",
                gender="female",
                city="Brazzaville",
                age=5,
                blood_group="O-",
                status="active",
                is_active=True,
            ),
            Patient(
                id=uuid.UUID("10000000-0000-0000-0000-000000000005"),
                doctor_id=uuid.UUID("00000000-0000-0000-0000-000000000003"),
                email="david.ngoma@email.com",
                hashed_password=patient_password,
                first_name="David",
                last_name="Ngoma",
                phone="+242 06 100 0005",
                gender="male",
                city="Brazzaville",
                age=55,
                blood_group="AB+",
                allergies=["Aspirine"],
                status="urgent",
                is_active=True,
            ),
            Patient(
                id=uuid.UUID("10000000-0000-0000-0000-000000000006"),
                doctor_id=uuid.UUID("00000000-0000-0000-0000-000000000001"),
                email="sarah.mpassi@email.com",
                hashed_password=patient_password,
                first_name="Sarah",
                last_name="Mpassi",
                phone="+242 06 100 0006",
                gender="female",
                city="Brazzaville",
                age=31,
                blood_group="A-",
                status="active",
                is_active=True,
            ),
        ]

        for p in patients:
            db.add(p)
        db.flush()

        # ── Consultations ──
        consult_data = [
            (doctors[0].id, patients[0].id, now - timedelta(days=30), "completed", "general", 30),
            (doctors[0].id, patients[0].id, now - timedelta(days=15), "completed", "follow_up", 20),
            (doctors[0].id, patients[1].id, now - timedelta(days=20), "completed", "general", 25),
            (doctors[0].id, patients[5].id, now - timedelta(days=10), "completed", "general", 30),
            (doctors[0].id, patients[0].id, now + timedelta(days=3), "scheduled", "follow_up", 30),
            (doctors[1].id, patients[2].id, now - timedelta(days=25), "completed", "general", 20),
            (doctors[1].id, patients[2].id, now - timedelta(days=5), "completed", "follow_up", 25),
            (doctors[2].id, patients[4].id, now - timedelta(days=8), "completed", "general", 45),
            (doctors[2].id, patients[4].id, now + timedelta(days=7), "scheduled", "follow_up", 30),
            (doctors[3].id, patients[3].id, now - timedelta(days=12), "completed", "general", 20),
            (doctors[3].id, patients[3].id, now + timedelta(days=5), "scheduled", "general", 20),
            (doctors[4].id, patients[0].id, now - timedelta(days=18), "completed", "general", 30),
            (doctors[5].id, patients[1].id, now - timedelta(days=22), "completed", "general", 35),
            (doctors[6].id, patients[4].id, now - timedelta(days=14), "completed", "general", 25),
            (doctors[7].id, patients[2].id, now - timedelta(days=7), "completed", "general", 30),
        ]

        for doc_id, pat_id, date, status_val, ctype, dur in consult_data:
            db.add(Consultation(
                doctor_id=doc_id,
                patient_id=pat_id,
                date=date,
                status=status_val,
                type=ctype,
                duration=dur,
                notes=f"Consultation {ctype} du {date.strftime('%d/%m/%Y')}",
            ))
        db.flush()

        # ── Appointments ──
        appt_data = [
            (doctors[0].id, patients[0].id, "Suivi cardiologique", "Jean Mbemba", now + timedelta(days=3), "09:00", "09:30"),
            (doctors[0].id, patients[1].id, "Bilan annuel", "Marie Louemba", now + timedelta(days=5), "10:00", "10:30"),
            (doctors[2].id, patients[4].id, "Contrôle neurologique", "David Ngoma", now + timedelta(days=7), "14:00", "15:00"),
            (doctors[3].id, patients[3].id, "Visite pédiatrique", "Rachel Tsiba", now + timedelta(days=5), "11:00", "11:30"),
            (doctors[4].id, patients[0].id, "Consultation générale", "Jean Mbemba", now + timedelta(days=10), "08:30", "09:00"),
            (doctors[5].id, patients[1].id, "Echographie", "Marie Louemba", now + timedelta(days=14), "15:00", "16:00"),
        ]

        for doc_id, pat_id, title, pname, date, st, et in appt_data:
            db.add(Appointment(
                doctor_id=doc_id,
                patient_id=pat_id,
                title=title,
                patient_name=pname,
                date=date,
                start_time=st,
                end_time=et,
                type="consultation",
                status="scheduled",
            ))
        db.flush()

        # ── Reviews ──
        review_data = [
            (patients[0].id, doctors[0].id, 5.0, "Excellent cardiologue, très à l'écoute."),
            (patients[1].id, doctors[0].id, 4.5, "Très professionnel et ponctuel."),
            (patients[5].id, doctors[0].id, 4.0, "Bon médecin, je recommande."),
            (patients[2].id, doctors[1].id, 4.5, "Très compétente en dermatologie."),
            (patients[4].id, doctors[2].id, 5.0, "Le meilleur neurologue de la ville."),
            (patients[3].id, doctors[3].id, 4.8, "Très douce avec les enfants."),
            (patients[0].id, doctors[4].id, 4.0, "Bon généraliste."),
            (patients[1].id, doctors[5].id, 4.5, "Excellente gynécologue."),
            (patients[4].id, doctors[6].id, 3.5, "Compétent mais temps d'attente long."),
            (patients[2].id, doctors[7].id, 4.0, "Bon orthopédiste."),
        ]

        for pat_id, doc_id, rating, comment in review_data:
            db.add(Review(
                patient_id=pat_id,
                doctor_id=doc_id,
                rating=rating,
                comment=comment,
            ))
        db.flush()

        # ── Favorites ──
        fav_data = [
            (patients[0].id, doctors[0].id),
            (patients[0].id, doctors[3].id),
            (patients[0].id, doctors[4].id),
            (patients[1].id, doctors[0].id),
            (patients[1].id, doctors[5].id),
            (patients[2].id, doctors[1].id),
            (patients[2].id, doctors[7].id),
        ]

        for pat_id, doc_id in fav_data:
            db.add(Favorite(patient_id=pat_id, doctor_id=doc_id))
        db.flush()

        # ── Payments ──
        payment_data = [
            (patients[0].id, doctors[0].id, 15000, "card", "completed"),
            (patients[0].id, doctors[0].id, 15000, "card", "completed"),
            (patients[1].id, doctors[0].id, 15000, "mobile_money", "completed"),
            (patients[2].id, doctors[1].id, 12000, "card", "completed"),
            (patients[4].id, doctors[2].id, 20000, "card", "completed"),
            (patients[3].id, doctors[3].id, 10000, "mobile_money", "completed"),
            (patients[0].id, doctors[4].id, 8000, "card", "pending"),
        ]

        for pat_id, doc_id, amount, method, pstatus in payment_data:
            db.add(Payment(
                patient_id=pat_id,
                doctor_id=doc_id,
                amount=amount,
                currency="XAF",
                method=method,
                status=pstatus,
                transaction_ref=f"PAY-{uuid.uuid4().hex[:12].upper()}",
                paid_at=now - timedelta(days=5) if pstatus == "completed" else None,
            ))

        db.commit()
        print("Database seeded successfully!")
        print(f"  {len(doctors)} doctors created")
        print(f"  {len(patients)} patients created")
        print(f"  {len(consult_data)} consultations created")
        print(f"  {len(appt_data)} appointments created")
        print(f"  {len(review_data)} reviews created")
        print(f"  {len(fav_data)} favorites created")
        print(f"  {len(payment_data)} payments created")
        print()
        print("Test credentials:")
        print("  Doctor:  dr.malonga@media-care.cg / password123")
        print("  Patient: jean@email.com / patient123")
        print(f"  Admin:   {settings.ADMIN_DEFAULT_EMAIL} / {settings.ADMIN_DEFAULT_PASSWORD}")

    except Exception as e:
        db.rollback()
        print(f"Seed error: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
