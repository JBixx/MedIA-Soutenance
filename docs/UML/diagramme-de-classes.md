# Diagramme de classes — MedIA Care

## 1. Problématique métier

**MedIA Care** est une plateforme de **télémédecine** destinée au **Congo-Brazzaville**. Elle répond à :

| Besoin | Réponse dans le système |
|--------|-------------------------|
| Accès aux soins à distance | Téléconsultation WebRTC (offre/answer/ICE) |
| Mise en relation patient ↔ médecin | Recherche, favoris, avis, prise de RDV |
| Suivi clinique | Consultations, prescriptions JSON, synthèse IA |
| Paiement local | Paiements en **XAF** liés aux rendez-vous |
| Urgences | Alertes géolocalisées assignables à un médecin |
| Gouvernance | Validation administrative des comptes médecins |

Trois acteurs applicatifs consomment la même API FastAPI (`/api/v1`) :

- **doctor-web** — médecin + administrateur
- **patient-mobile** — patient (React Native / Expo)
- **emergency-web** — espace urgentiste (API prête, UI en cours)

---

## 2. Choix de conception (implémentation réelle)

### Pas de superclasse `User`

Contrairement à un modèle académique classique `User ← Doctor | Patient | Admin`, le backend utilise **trois comptes distincts** :

| Entité | Auth | Claim JWT `role` |
|--------|------|------------------|
| `Doctor` | `/auth/login` | `doctor` |
| `Admin` | `/auth/admin/login` | `admin` |
| `Patient` | `/mobile/auth/login` | `patient` |

**Pourquoi ?** Cycles de vie différents (médecin `pending → validated`, patient mobile, admin plateforme), champs métier incompatibles, et isolation des credentials.

### Dossier médical embarqué

Il n’existe **pas** d’entité `MedicalRecord`. Le dossier est modélisé par :

- attributs JSONB de `Patient` (`allergies`, `chronic_conditions`, `current_medications`, `vital_signs`, `emergency_contact`) ;
- historique clinique via `Consultation` (`notes`, `diagnosis`, `prescriptions`, `ai_summary`).

### Agenda vs acte clinique

| Classe | Rôle |
|--------|------|
| `Appointment` | Créneau planifié (agenda médecin / booking patient) |
| `Consultation` | Acte médical réalisé (diagnostic, ordonnance, salle vidéo) |

Un paiement (`Payment`) peut référencer un `Appointment`. La salle WebRTC est portée par `Consultation.video_room_id` ou réutilisée dans `Appointment.location` (`room-…`).

### Téléconsultation hors persistance

`SignalingManager` + `Participant` sont des **classes de conception runtime** (mémoire) : elles ne sont pas des tables SQLAlchemy.

---

## 3. Cardinalités

```
Doctor 1 ─── * Patient          (médecin référent, doctor_id nullable)
Doctor * ─── * Patient          via Consultation, Favorite, Review, Payment
Doctor 1 ─── * Appointment
Patient 0..1 ─ * Appointment    (patient_id nullable côté agenda médecin)
Patient 1 ─── * Payment
Appointment 0..1 ─ * Payment
Patient 0..1 ─ * EmergencyAlert
Doctor 0..1 ─ * EmergencyAlert  (assigned_doctor_id)
Admin                           (isolé — valide les Doctor via service)
SignalingManager 1 ─── * Participant  (≤ 2 participants / room)
```

---

## 4. Script PlantUML

> À rendre avec [PlantUML](https://www.plantuml.com/) ou l’extension VS Code / IntelliJ « PlantUML ».

```plantuml
@startuml MedIA_Care_Diagramme_de_Classes
!theme plain
skinparam classAttributeIconSize 0
skinparam linetype ortho
skinparam packageStyle rectangle
skinparam shadowing false
skinparam class {
  BackgroundColor #FEFEFE
  BorderColor #333333
  ArrowColor #333333
  FontName Arial
}
skinparam package {
  BackgroundColor #F7F9FC
  BorderColor #5B6B7C
}
skinparam note {
  BackgroundColor #FFF8E7
  BorderColor #C4A35A
}

title Diagramme de classes — MedIA Care\n(Plateforme de télémédecine — Congo-Brazzaville)

'============================================================
' PACKAGE : Identité & administration
'============================================================
package "Identité & administration" as pkg_auth {

  class Admin {
    -- Identité --
    + id : UUID <<PK>>
    + email : String {unique}
    + hashed_password : String
    + first_name : String
    + last_name : String
    -- État --
    + is_active : Boolean
    + created_at : DateTime
    + updated_at : DateTime
  }

  class Doctor {
    -- Authentification --
    + id : UUID <<PK>>
    + email : String {unique}
    + hashed_password : String
    -- Personne --
    + first_name : String
    + last_name : String
    + phone : String
    + gender : String
    + date_of_birth : DateTime
    + city : String
    + address : Text
    -- Profession --
    + specialty : String
    + license_number : String
    + experience_years : Integer
    + hospital : String
    + bio : Text
    + consultation_fee : Integer
    + languages : String
    -- Disponibilité --
    + available_days : String
    + start_time : String
    + end_time : String
    + accepts_emergency : Boolean
    + consultation_types : String
    -- Documents d'inscription --
    + cv_path : String
    + motivation_letter_path : String
    + diploma_path : String
    + license_doc_path : String
    -- Compte --
    + status : String
    + is_active : Boolean
    + must_change_password : Boolean
    + avatar : String
    + created_at : DateTime
    + updated_at : DateTime
    --
    {method} status ∈ {pending, validated, rejected}
  }

  note right of Admin
    Compte plateforme isolé.
    Valide / rejette les médecins
    via le module AdminService
    (pas de FK ORM vers Doctor).
  end note

  note bottom of Doctor
    Inscription multi-étapes → status=pending.
    Admin valide → status=validated
    + mot de passe temporaire
    + must_change_password=true.
  end note
}

'============================================================
' PACKAGE : Patients & dossier
'============================================================
package "Patients & dossier médical" as pkg_patient {

  class Patient {
    -- Identité / auth mobile --
    + id : UUID <<PK>>
    + doctor_id : UUID <<FK>>
    + email : String {unique}
    + hashed_password : String
    + phone : String
    + first_name : String
    + last_name : String
    + gender : String
    + date_of_birth : DateTime
    + age : Integer
    + avatar : String
    + address : Text
    + city : String
    -- Dossier médical (embarqué) --
    + blood_group : String
    + allergies : JSONB
    + chronic_conditions : JSONB
    + current_medications : JSONB
    + insurance_number : String
    + vital_signs : JSONB
    + emergency_contact : JSONB
    -- Suivi --
    + status : String
    + is_active : Boolean
    + last_visit : DateTime
    + next_appointment : DateTime
    + created_at : DateTime
    + updated_at : DateTime
  }

  note right of Patient
    Pas d'entité MedicalRecord :
    le dossier est porté par
    les attributs JSONB +
    l'historique Consultation.
  end note
}

'============================================================
' PACKAGE : Soins & agenda
'============================================================
package "Soins & agenda" as pkg_care {

  class Consultation {
    + id : UUID <<PK>>
    + doctor_id : UUID <<FK>>
    + patient_id : UUID <<FK>>
    + date : DateTime
    + duration : Integer
    + type : String
    + status : String
    + notes : Text
    + diagnosis : Text
    + prescriptions : JSONB
    + ai_summary : Text
    + video_room_id : String
    + recording_url : String
    + created_at : DateTime
    + updated_at : DateTime
    --
    {method} type : general | teleconsultation
    {method} status : scheduled | in_progress | completed …
  }

  class Appointment {
    + id : UUID <<PK>>
    + doctor_id : UUID <<FK>>
    + patient_id : UUID <<FK>>
    + title : String
    + patient_name : String
    + date : DateTime
    + start_time : String
    + end_time : String
    + type : String
    + location : String
    + notes : Text
    + status : String
    + created_at : DateTime
    + updated_at : DateTime
    --
    {method} type : consultation | teleconsultation
    {method} location peut contenir room-xxx (WebRTC)
  }

  note bottom of Consultation
    Acte clinique.
    ai_summary = synthèse IA.
    video_room_id = salle WebRTC.
  end note

  note bottom of Appointment
    Créneau agenda.
    patient_id nullable
    (RDV créés côté médecin
    avec patient_name dénormalisé).
  end note
}

'============================================================
' PACKAGE : Engagement patient
'============================================================
package "Engagement & paiement" as pkg_engage {

  class Favorite {
    + id : UUID <<PK>>
    + patient_id : UUID <<FK>>
    + doctor_id : UUID <<FK>>
    + created_at : DateTime
  }

  class Review {
    + id : UUID <<PK>>
    + patient_id : UUID <<FK>>
    + doctor_id : UUID <<FK>>
    + rating : Float
    + comment : Text
    + created_at : DateTime
  }

  class Payment {
    + id : UUID <<PK>>
    + patient_id : UUID <<FK>>
    + doctor_id : UUID <<FK>>
    + appointment_id : UUID <<FK>>
    + amount : Float
    + currency : String
    + method : String
    + status : String
    + transaction_ref : String
    + created_at : DateTime
    + paid_at : DateTime
    --
    {method} currency défaut = XAF
    {method} status : pending → completed
  }

  note right of Favorite
    Classe d'association
    Patient ↔ Doctor (N-N)
  end note

  note right of Review
    Upsert métier :
    1 avis max par couple
    patient / médecin
  end note
}

'============================================================
' PACKAGE : Urgences
'============================================================
package "Urgences" as pkg_emergency {

  class EmergencyAlert {
    + id : UUID <<PK>>
    + patient_id : UUID <<FK>>
    + patient_name : String
    + patient_phone : String
    + description : Text
    + severity : String
    + latitude : Float
    + longitude : Float
    + address : Text
    + status : String
    + assigned_doctor_id : UUID <<FK>>
    + created_at : DateTime
    + resolved_at : DateTime
    --
    {method} status : pending → assigned → resolved
  }
}

'============================================================
' PACKAGE : Téléconsultation (runtime)
'============================================================
package "Téléconsultation (runtime, non persisté)" as pkg_webrtc {

  class SignalingManager <<singleton>> {
    - rooms : Map<roomId, Map<participantId, Participant>>
    --
    + connect(room_id, participant_id, name, role, ws)
    + disconnect(room_id, participant_id)
    + room_size(room_id) : Integer
    + is_room_full(room_id) : Boolean
    + list_peers(room_id, participant_id) : List
    + send_to(room_id, target_id, payload)
    + broadcast(room_id, payload, exclude_id)
  }

  class Participant <<dataclass>> {
    + participant_id : String
    + participant_name : String
    + role : String
    + websocket : WebSocket
  }

  note bottom of SignalingManager
    MAX_PARTICIPANTS_PER_ROOM = 2
    Messages WS : offer, answer,
    ice-candidate, chat, room-state,
    peer-joined, peer-left
  end note
}

'============================================================
' ASSOCIATIONS
'============================================================

' Médecin référent (dashboard médecin)
Doctor "1" --> "0..*" Patient : suit (doctor_id)

' Acte clinique
Doctor "1" --> "0..*" Consultation : réalise
Patient "1" --> "0..*" Consultation : reçoit

' Agenda
Doctor "1" --> "0..*" Appointment : planifie
Patient "0..1" --> "0..*" Appointment : réserve

' Favoris / avis (N-N)
Patient "1" --> "0..*" Favorite
Doctor "1" --> "0..*" Favorite
Patient "1" --> "0..*" Review
Doctor "1" --> "0..*" Review

' Paiement
Patient "1" --> "0..*" Payment : paie
Doctor "1" --> "0..*" Payment : perçoit
Appointment "0..1" --> "0..*" Payment : règle

' Urgence
Patient "0..1" --> "0..*" EmergencyAlert : déclenche
Doctor "0..1" --> "0..*" EmergencyAlert : prend_en_charge\n(assigned_doctor_id)

' Lien logique salle vidéo (pas de FK)
Consultation ..> SignalingManager : video_room_id
Appointment ..> SignalingManager : location = room-xxx

' Composition runtime
SignalingManager "1" *-- "0..2" Participant : contient

' Admin valide médecins (dépendance métier, hors ORM)
Admin ..> Doctor : valide / rejette\n<<service>>

@enduml
```

---

## 5. Variante « vue synthèse » (soutenance oral)

Si le jury préfère un schéma plus lisible à l’oral, utiliser cette version allégée (mêmes relations, attributs réduits) :

```plantuml
@startuml MedIA_Care_Classes_Synthese
skinparam classAttributeIconSize 0
skinparam linetype ortho
skinparam shadowing false

title MedIA Care — Diagramme de classes (vue synthèse)

class Admin
class Doctor {
  status : pending|validated|rejected
}
class Patient {
  dossier : JSONB embarqué
}
class Consultation {
  ai_summary
  video_room_id
}
class Appointment {
  location (room WebRTC)
}
class Favorite
class Review
class Payment {
  currency : XAF
}
class EmergencyAlert
class SignalingManager <<runtime>>
class Participant <<runtime>>

Admin ..> Doctor : valide
Doctor "1" -- "0..*" Patient : référent
Doctor "1" -- "0..*" Consultation
Patient "1" -- "0..*" Consultation
Doctor "1" -- "0..*" Appointment
Patient "0..1" -- "0..*" Appointment
Patient "1" -- "0..*" Favorite
Doctor "1" -- "0..*" Favorite
Patient "1" -- "0..*" Review
Doctor "1" -- "0..*" Review
Patient "1" -- "0..*" Payment
Doctor "1" -- "0..*" Payment
Appointment "0..1" -- "0..*" Payment
Patient "0..1" -- "0..*" EmergencyAlert
Doctor "0..1" -- "0..*" EmergencyAlert : assigné
SignalingManager *-- Participant
Consultation ..> SignalingManager
Appointment ..> SignalingManager

@enduml
```

---

## 6. Sources dans le code

| Classe | Fichier |
|--------|---------|
| `Doctor` | `backend/app/modules/doctors/models.py` |
| `Admin` | `backend/app/modules/admin/models.py` |
| `Patient`, `Favorite`, `Review`, `Payment` | `backend/app/modules/patients/models.py` |
| `Consultation`, `Appointment` | `backend/app/modules/consultations/models.py` |
| `EmergencyAlert` | `backend/app/modules/emergency/models.py` |
| `SignalingManager`, `Participant` | `backend/app/modules/teleconsultation/manager.py` |
| Point d’entrée API | `backend/main.py` |

---

## 7. Comment présenter en soutenance

1. **Partir du problème** : accès aux soins à distance + validation des praticiens + urgence.
2. **Montrer l’absence volontaire de `User` unique** : trois identités = trois cycles de vie.
3. **Distinguer `Appointment` / `Consultation`** : planification vs acte médical.
4. **Expliquer le dossier médical embarqué** : JSONB + historique de consultations (pas de table séparée).
5. **Fermer sur la téléconsultation** : classes runtime `SignalingManager` / `Participant` reliées logiquement aux salles (`video_room_id` / `location`).
