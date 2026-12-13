"""
Dix médecins de test (profils validés, visibles app mobile) + avis de démonstration.
Mot de passe commun (connexion dashboard docteur) : MediaCareTest2026!
Email : test.dr.01@media-care.cg … test.dr.10@media-care.cg
"""

from sqlalchemy.orm import Session

from app.modules.doctors.models import Doctor
from app.modules.patients.models import Patient, Review
from app.core.security import hash_password

_TEST_PASSWORD = "MediaCareTest2026!"

# Visages cohérents (randomuser.me, URLs stables)
_TEN = [
    {
        "email": "test.dr.01@media-care.cg",
        "first_name": "Jenny",
        "last_name": "Watson",
        "phone": "+442079460001",
        "city": "Londres",
        "specialty": "Immunologie",
        "hospital": "Christ Hospital",
        "license_number": "UK-IM-458821",
        "experience_years": 12,
        "consultation_fee": 45000,
        "languages": "Anglais, Français",
        "available_days": "Lundi - Vendredi",
        "start_time": "08:00",
        "end_time": "20:00",
        "avatar": "https://randomuser.me/api/portraits/women/33.jpg",
        "bio": "Spécialiste en immunologie clinique et allergologie, Dr. Watson accompagne les patients "
        "souffrant d’auto-immunité, d’allergies sévères et de troubles immunitaires complexes. "
        "Elle a dirigé l’unité d’immunologie du Christ Hospital et publie régulièrement sur les thérapies ciblées. "
        "Approche centrée sur le patient, coordination avec les biologistes et suivi personnalisé des traitements biologiques.",
    },
    {
        "email": "test.dr.02@media-care.cg",
        "first_name": "Travis",
        "last_name": "Westaby",
        "phone": "+12025550102",
        "city": "Washington",
        "specialty": "Cardiologie",
        "hospital": "Alka Hospital",
        "license_number": "US-CV-992103",
        "experience_years": 18,
        "consultation_fee": 55000,
        "languages": "Anglais, Espagnol",
        "available_days": "Lundi - Samedi",
        "start_time": "08:00",
        "end_time": "19:00",
        "avatar": "https://randomuser.me/api/portraits/men/45.jpg",
        "bio": "Cardiologue interventionnel, Dr. Westaby gère l’insuffisance cardiaque avancée et l’HTA résistante. "
        "Plus de 5 000 actes de coronarographie. Membre de l’American College of Cardiology. "
        "Il insiste sur la prévention (rééducation, suivi des facteurs de risque) et la télésurveillance post-opératoire.",
    },
    {
        "email": "test.dr.03@media-care.cg",
        "first_name": "Nathaniel",
        "last_name": "Valle",
        "phone": "+33142550103",
        "city": "Paris",
        "specialty": "Neurologie",
        "hospital": "Hôpital Pitié-Salpêtrière",
        "license_number": "FR-N-771204",
        "experience_years": 15,
        "consultation_fee": 48000,
        "languages": "Français, Anglais, Portugais",
        "available_days": "Mardi - Samedi",
        "start_time": "09:00",
        "end_time": "18:00",
        "avatar": "https://randomuser.me/api/portraits/men/22.jpg",
        "bio": "Neurologue spécialisé en céphalées, épilepsie et maladies neurodégénératives. "
        "Responsable d’une filière de soins à domicile pour la SEP. Recherche clinique sur les biomarqueurs cérébraux. "
        "Écoute attentive des symptômes « discrets » (troubles du sommeil, troubles cognitifs légers).",
    },
    {
        "email": "test.dr.04@media-care.cg",
        "first_name": "Sofia",
        "last_name": "El Mahmoudi",
        "phone": "+2126600104",
        "city": "Casablanca",
        "specialty": "Gynécologie",
        "hospital": "Clinique Al Massira",
        "license_number": "MA-GY-22098",
        "experience_years": 11,
        "consultation_fee": 40000,
        "languages": "Arabe, Français",
        "available_days": "Lundi - Vendredi",
        "start_time": "08:30",
        "end_time": "17:30",
        "avatar": "https://randomuser.me/api/portraits/women/68.jpg",
        "bio": "Gynécologue-obstétricienne, suivi de grossesse à risque, stérilité et ménopause. "
        "Certifiée en échographie 3D. Dr. El Mahmoudi privilégie l’information des patientes sur les choix thérapeutiques "
        "et l’accompagnement post-partum, y compris en téléconsultation.",
    },
    {
        "email": "test.dr.05@media-care.cg",
        "first_name": "Kévin",
        "last_name": "Mboumba",
        "phone": "+2420600105",
        "city": "Brazzaville",
        "specialty": "Médecine générale",
        "hospital": "CHU Brazzaville",
        "license_number": "CG-MG-10045",
        "experience_years": 8,
        "consultation_fee": 22000,
        "languages": "Français, Lingala",
        "available_days": "Lundi - Dimanche",
        "start_time": "07:00",
        "end_time": "21:00",
        "avatar": "https://randomuser.me/api/portraits/men/11.jpg",
        "bio": "Généraliste de proximité, suivi des pathologies chroniques (diabète, hypertension, asthme), "
        "vaccinations, certificats et orientation spécialisée. Urgences de premier recours. "
        "Sensible aux enjeux d’accès aux soins en milieu semi-urbain.",
    },
    {
        "email": "test.dr.06@media-care.cg",
        "first_name": "Amélie",
        "last_name": "Dubois",
        "phone": "+3367890106",
        "city": "Lyon",
        "specialty": "Dermatologie",
        "hospital": "Hôpital Edouard Herriot",
        "license_number": "FR-D-556701",
        "experience_years": 14,
        "consultation_fee": 42000,
        "languages": "Français, Anglais",
        "available_days": "Lundi - Vendredi",
        "start_time": "08:00",
        "end_time": "20:00",
        "avatar": "https://randomuser.me/api/portraits/women/32.jpg",
        "bio": "Dermatologie médicale et allergologie cutanée : acné, psoriasis, eczéma, cancer cutané (dépistage). "
        "Dr. Dubois anime des ateliers d’éducation sur la photoprotection. Télé-expertise des lésions avec envoi d’images sécurisées.",
    },
    {
        "email": "test.dr.07@media-care.cg",
        "first_name": "Ricardo",
        "last_name": "Silveira",
        "phone": "+3519100107",
        "city": "Lisbonne",
        "specialty": "Nutrition",
        "hospital": "Clinica de Nutrição Lisboa",
        "license_number": "PT-NT-88721",
        "experience_years": 10,
        "consultation_fee": 35000,
        "languages": "Portugais, Français",
        "available_days": "Lundi - Vendredi",
        "start_time": "09:00",
        "end_time": "19:00",
        "avatar": "https://randomuser.me/api/portraits/men/55.jpg",
        "bio": "Médecin nutritionniste : obésité, diabète de type 2, insuffisance rénale (régime adapté), troubles du comportement alimentaire. "
        "Programmes alimentaires personnalisés et suivi glycémique. Collaboration avec des coachs sportifs diplômés.",
    },
    {
        "email": "test.dr.08@media-care.cg",
        "first_name": "Fatou",
        "last_name": "Ndiaye",
        "phone": "+2217700108",
        "city": "Dakar",
        "specialty": "Pédiatrie",
        "hospital": "Hôpital Aristide Le Dantec",
        "license_number": "SN-PD-33009",
        "experience_years": 16,
        "consultation_fee": 30000,
        "languages": "Wolof, Français",
        "available_days": "Lundi - Samedi",
        "start_time": "08:00",
        "end_time": "16:00",
        "avatar": "https://randomuser.me/api/portraits/women/19.jpg",
        "bio": "Pédiatre : néonatologie, infections récurrentes, suivi de la croissance, vaccination selon le calendrier OMS. "
        "Réseau avec les maternités pour le retour à domicile. Consultations de counseling parental.",
    },
    {
        "email": "test.dr.09@media-care.cg",
        "first_name": "Marcus",
        "last_name": "Adeyemi",
        "phone": "+2348030109",
        "city": "Lagos",
        "specialty": "Chirurgie dentaire",
        "hospital": "Lagos Dental & Maxillofacial",
        "license_number": "NG-DS-77112",
        "experience_years": 13,
        "consultation_fee": 28000,
        "languages": "Anglais, Yoruba",
        "available_days": "Mardi - Samedi",
        "start_time": "10:00",
        "end_time": "20:00",
        "avatar": "https://randomuser.me/api/portraits/men/64.jpg",
        "bio": "Chirurgien-dentiste : implants, parodontie, soins d’urgence, orthodontie adulte. "
        "Stérilisation selon normes internationales. Télé-consult pour douleurs et prescriptions prophylactiques.",
    },
    {
        "email": "test.dr.10@media-care.cg",
        "first_name": "Elena",
        "last_name": "Vasquez",
        "phone": "+3460010110",
        "city": "Madrid",
        "specialty": "Ophtalmologie",
        "hospital": "Hospital Clínico San Carlos",
        "license_number": "ES-OP-44500",
        "experience_years": 19,
        "consultation_fee": 52000,
        "languages": "Espagnol, Français, Anglais",
        "available_days": "Lundi - Vendredi",
        "start_time": "08:00",
        "end_time": "18:00",
        "avatar": "https://randomuser.me/api/portraits/women/50.jpg",
        "bio": "Ophtalmologiste : glaucome, DMLA, chirurgie de la cataracte et du voile. "
        "Campagnes de dépistage scolaire. Télésommaire pour le suivi post-op à distance. Plus de 4 900 opérations référencées.",
    },
]

_COMMENTS = [
    "Prise de temps remarquable, explications claires. Je recommande vivement.",
    "Très professionnel, équipement moderne, suivi au top.",
    "Première téléconsultation réussie, rassurant et à l’écoute.",
    "Délai d’attente un peu long mais la consultation valait le coup.",
    "Excellent diagnostic, plan de traitement bien expliqué.",
]


def ensure_ten_test_doctors(db: Session) -> int:
    """Insère les 10 médecins manquants (même e-mail = pas de doublon)."""
    pw = hash_password(_TEST_PASSWORD)
    inserted = 0
    added_emails = []
    for row in _TEN:
        exists = db.query(Doctor).filter(Doctor.email == row["email"]).first()
        if exists:
            continue
        added_emails.append(row["email"])
        doc = Doctor(
            email=row["email"],
            hashed_password=pw,
            first_name=row["first_name"],
            last_name=row["last_name"],
            phone=row["phone"],
            city=row["city"],
            gender=None,
            specialty=row["specialty"],
            license_number=row["license_number"],
            experience_years=row["experience_years"],
            hospital=row["hospital"],
            bio=row["bio"],
            consultation_fee=row["consultation_fee"],
            languages=row["languages"],
            available_days=row["available_days"],
            start_time=row["start_time"],
            end_time=row["end_time"],
            consultation_types="Consultation, Suivi, Téléconsultation",
            avatar=row["avatar"],
            status="validated",
            is_active=True,
            must_change_password=False,
        )
        db.add(doc)
        inserted += 1
    if inserted:
        db.commit()
        for em in added_emails:
            d = db.query(Doctor).filter(Doctor.email == em).first()
            if d:
                print(f"  [test doctor] {d.email}  id={d.id}")
    return inserted


def ensure_reviews_for_seeded_test_doctors(db: Session) -> int:
    """Ajoute quelques avis si des patients existent (sinon ne fait rien)."""
    patients = db.query(Patient).limit(6).all()
    if not patients:
        return 0
    emails = [t["email"] for t in _TEN]
    doctors = db.query(Doctor).filter(Doctor.email.in_(emails)).all()
    if not doctors:
        return 0
    n = 0
    pi = 0
    for doc in doctors:
        for c in (0, 1):
            p = patients[pi % len(patients)]
            pi += 1
            ex = (
                db.query(Review)
                .filter(Review.patient_id == p.id, Review.doctor_id == doc.id)
                .first()
            )
            if ex:
                continue
            rating = 4.0 + (n % 3) * 0.5
            r = Review(
                patient_id=p.id,
                doctor_id=doc.id,
                rating=min(5.0, rating),
                comment=_COMMENTS[n % len(_COMMENTS)],
            )
            db.add(r)
            n += 1
    if n:
        db.commit()
    return n
