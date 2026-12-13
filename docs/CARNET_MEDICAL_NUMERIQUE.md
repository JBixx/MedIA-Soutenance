# Carnet médical numérique — analyse du flux actuel et proposition d’intégration

## 1. Ce que le flux actuel couvre déjà

| Donnée du carnet | Où elle existe aujourd’hui | Limite |
|---|---|---|
| Identité, groupe sanguin, contact d’urgence | `patients` (assistant « Nouveau dossier patient ») | OK |
| Allergies, antécédents, traitements en cours | `patients.allergies / chronic_conditions / current_medications` (JSONB) | **Écrasés** à chaque modification : pas d’historique, pas d’auteur, pas de date |
| Constantes | `patients.vital_signs` (un seul objet) | Seulement les **dernières** valeurs : aucune courbe d’évolution |
| Motif et contexte d’une demande | `appointments.notes / priority` | Dispersé dans les demandes |
| Pré-analyse IA | `appointments.ai_prediction` | Rattachée à la demande, pas au patient |
| Ordonnances | `prescriptions` (+ messagerie + e-mail) | Bien structuré, mais invisible depuis la fiche patient |
| Compte rendu du spécialiste | **absent** (seulement le chat de la visio et la messagerie) | Le diagnostic du spécialiste n’est conservé nulle part de façon structurée |
| Résultats d’examens / documents | pièces jointes de messagerie | Non rattachés au patient, non classés |
| Accès du patient | module `mobile` (profil, rendez-vous) | Pas de consultation de son carnet |
| Traçabilité des accès | **absente** | Indispensable pour des données de santé |

**Conclusion** : le flux actuel produit déjà la majorité des informations d’un carnet, mais elles sont **éparpillées** et **pas historisées**. Il ne faut pas créer un nouveau parcours pour les utilisateurs, mais **alimenter automatiquement un carnet à chaque action existante** et l’afficher là où les gens travaillent déjà.

---

## 2. Principe recommandé

1. **Un journal chronologique, en ajout seul** : chaque événement médical devient une *entrée* datée, avec son auteur et sa source. On ne modifie et on ne supprime jamais une entrée ; une correction crée une nouvelle entrée qui remplace l’ancienne (`supersedes_id`).
2. **Une synthèse calculée** à partir du journal : allergies actives, pathologies chroniques, traitements en cours, dernières constantes. Les colonnes actuelles de `patients` restent ce résumé rapide.
3. **Accès lié à la prise en charge** : l’établissement qui a créé le dossier y accède en permanence ; un spécialiste y accède **uniquement** pour les patients d’une demande qu’il a acceptée (pendant la prise en charge, puis 30 jours). Chaque lecture est journalisée.
4. **Vocabulaire inspiré de HL7 FHIR** (Observation, Condition, AllergyIntolerance, MedicationRequest, Encounter, DocumentReference), ce qui facilitera une interopérabilité future avec un dossier national ou d’autres hôpitaux.

---

## 3. Intégration dans les actions existantes

| Action déjà réalisée par l’utilisateur | Ce qui est ajouté au carnet (automatiquement) |
|---|---|
| **Hôpital** crée le dossier (assistant 5 étapes) | entrées `allergy`, `condition`, `medication`, `vitals` initiales |
| **Hôpital** met à jour constantes ou antécédents | nouvelle entrée datée (l’historique et les courbes deviennent possibles) |
| **Hôpital** envoie une demande de téléconsultation | entrée `encounter` (motif, priorité) + entrée `ai_analysis` (réservée aux professionnels) |
| **Spécialiste** ouvre une demande | onglet **« Carnet »** : bandeau allergies et traitements, frise chronologique, courbes ; la lecture est journalisée |
| **Spécialiste** termine la visio | **nouveau** formulaire court de *compte rendu* (motif, examen, conclusion, conduite à tenir, suivi) → entrée `consultation_report`, envoyée à l’hôpital comme les ordonnances |
| **Spécialiste** signe une ordonnance | entrée `prescription` (lien vers l’ordonnance existante) ; les médicaments au long cours mettent à jour les traitements en cours |
| **Hôpital** reçoit des résultats d’examens | dépôt d’un PDF ou d’une image → entrée `exam_result` + notification au spécialiste concerné |
| **Patient** (application mobile) | lecture seule de son carnet, téléchargement des ordonnances et comptes rendus, liste de qui a consulté son dossier |

L’utilisateur ne fait **qu’une seule nouvelle action** : le compte rendu de fin de visio. Tout le reste est un effet de ce qu’il fait déjà.

---

## 4. Modèle de données (backend)

`backend/app/modules/records/models.py` :

```python
class RecordEntry(Base):
    __tablename__ = "medical_record_entries"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    type = Column(String(30), nullable=False, index=True)
    # vitals | allergy | condition | medication | encounter | ai_analysis | consultation_report
    # | prescription | exam_result | document | vaccination | note
    occurred_at = Column(DateTime(timezone=True), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    data = Column(JSONB, nullable=False, default=dict)          # contenu structuré propre au type
    status = Column(String(20), nullable=False, default="active")  # active | resolved | entered-in-error
    author_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=True)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("doctors.id"), nullable=True)
    appointment_id = Column(UUID(as_uuid=True), ForeignKey("appointments.id", ondelete="SET NULL"), nullable=True)
    source_type = Column(String(30), nullable=True)            # "prescription", "attachment"…
    source_id = Column(UUID(as_uuid=True), nullable=True)
    supersedes_id = Column(UUID(as_uuid=True), ForeignKey("medical_record_entries.id"), nullable=True)
    visible_to_patient = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class RecordAccessLog(Base):
    __tablename__ = "medical_record_access_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    actor_id = Column(UUID(as_uuid=True), nullable=False)
    actor_role = Column(String(20), nullable=False)             # hospital | specialist | patient | admin
    action = Column(String(20), nullable=False)                 # read | create | export
    appointment_id = Column(UUID(as_uuid=True), nullable=True)
    at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
```

Fonction unique d’écriture, appelée depuis les modules existants (même transaction que l’action) :

```python
def add_entry(db, *, patient_id, type, title, data, author=None, hospital_id=None,
              appointment_id=None, source=None, occurred_at=None, visible_to_patient=True) -> RecordEntry:
    entry = RecordEntry(
        patient_id=patient_id, type=type, title=title, data=data,
        author_id=getattr(author, "id", None), hospital_id=hospital_id, appointment_id=appointment_id,
        source_type=source[0] if source else None, source_id=source[1] if source else None,
        occurred_at=occurred_at or datetime.now(timezone.utc), visible_to_patient=visible_to_patient,
    )
    db.add(entry)
    return entry
```

Exemple de branchement dans `prescriptions/router.py`, juste après la création de l’ordonnance :

```python
if appointment.patient_id:
    add_entry(db, patient_id=appointment.patient_id, type="prescription",
              title=f"Ordonnance {prescription.reference}",
              data={"items": prescription.items, "ald": prescription.is_long_term_condition},
              author=current_user, hospital_id=prescription.hospital_id,
              appointment_id=appointment.id, source=("prescription", prescription.id))
```

Règle d’accès centrale (à appeler par toutes les routes du carnet) :

```python
def assert_record_access(db, user, patient) -> Appointment | None:
    if user.account_role == "hospital" and patient.doctor_id == user.id:
        return None
    window = datetime.now(timezone.utc) - timedelta(days=30)
    link = (db.query(Appointment)
              .filter(Appointment.patient_id == patient.id, Appointment.doctor_id == user.id,
                      Appointment.status.in_(["confirmed", "completed"]), Appointment.date >= window)
              .first())
    if not link:
        raise HTTPException(status_code=403, detail="Accès au carnet non autorisé pour ce patient")
    return link
```

Routes proposées :

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/records/{patient_id}` | synthèse + entrées paginées (filtre `type`, période) |
| GET | `/records/{patient_id}/vitals` | séries pour les courbes (tension, pouls, température, SpO₂, poids) |
| POST | `/records/{patient_id}/entries` | ajout manuel (constantes, résultat d’examen, note) |
| POST | `/records/entries/{id}/correct` | correction par une nouvelle entrée (`supersedes_id`) |
| POST | `/appointments/{id}/report` | compte rendu de fin de téléconsultation |
| GET | `/records/{patient_id}/access-log` | qui a consulté le dossier |
| GET | `/mobile/record` | carnet du patient connecté (entrées `visible_to_patient`) |
| GET | `/records/{patient_id}/export.pdf` | synthèse imprimable (même approche que l’ordonnance) |

Migration : ajouter les deux tables au `create_all`, puis un script unique qui transforme les données existantes (antécédents, constantes, ordonnances, analyses IA) en entrées initiales.

---

## 5. Interface (frontend)

- **Hôpital → fiche patient** : onglets *Synthèse* (bandeau rouge des allergies, traitements en cours, pathologies), *Chronologie* (frise filtrable par type), *Constantes* (courbes Recharts), *Documents*.
- **Spécialiste → demande / visio** : le même composant `PatientRecordPanel` dans le détail de la demande et dans le panneau latéral de la visio (à côté de l’onglet Ordonnance).
- **Fin de visio** : la fenêtre « Compte rendu » s’ouvre quand le médecin quitte la salle (on peut la remettre à plus tard). Son envoi crée l’entrée et poste une carte dans la messagerie, comme pour l’ordonnance.
- **Patient** : écran « Mon carnet » dans l’application mobile.

---

## 6. Sécurité et conformité

- Données de santé = données sensibles : appuyez-vous sur la loi congolaise sur la protection des données à caractère personnel (vérifiez la référence exacte du texte applicable) et prévoyez une base légale, une information du patient et une durée de conservation.
- Journal des accès obligatoire et consultable par le patient.
- Aucune suppression physique : statut `entered-in-error` pour une erreur de saisie.
- Pièces jointes dans `private_uploads` (déjà servies par une route authentifiée), jamais dans `uploads` public.
- L’analyse IA reste **réservée aux professionnels** (`visible_to_patient = False`).

---

## 7. Ordre de réalisation conseillé (pour la soutenance)

1. Tables + `add_entry` + branchement automatique (création de dossier, constantes, demande, analyse IA, ordonnance).
2. Onglet *Chronologie* et *Synthèse* sur la fiche patient de l’hôpital et dans la demande côté spécialiste, avec contrôle d’accès et journal des accès.
3. Compte rendu de fin de visio.
4. Courbes des constantes et dépôt de résultats d’examens.
5. Accès patient (mobile) et export PDF.
