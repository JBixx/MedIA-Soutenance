# Évaluation MedIA Care — Passage v1 → v2

> Document initial produit **avant** modification de code (`prompt.md`).  
> Date : 2026-08-14  
> **Statut : plan validé + implémentation v2 livrée** (choix retenus : dashboard hôpital dans `doctor-web`, soft-deprecate mobile/emergency/SOS, IA heuristique).

---

## Décisions validées

| Ambiguïté | Choix |
|---|---|
| Dashboard Hôpital | **B** — espace `role=hospital` dans `doctor-web` |
| patient-mobile | **A** — soft-deprecate (`docs/V2_SOFT_DEPRECATION.md`) |
| Module emergency | Soft-deprecate (tables + routes API gardées, nav SOS retirée) |
| IA | Heuristique structurée à la réservation (`ai_brief`) |

---

## Implémenté (v2)

### Backend
- `Doctor.account_role` : `specialist` \| `hospital`
- Appointments : `priority`, `requesting_facility`, `requesting_doctor_id`, `ai_summary`, `ai_prediagnosis`, `exams_notes`
- Migration additive au démarrage (`schema_v2.ensure_v2_schema`)
- Module `GET/POST /api/v1/hospital/*` (spécialistes, patients, téléconsultations, incoming spécialiste)
- Seed compte `hopital.demo@media-care.cg` / `HopitalDemo2026!`

### doctor-web
- Login 3 onglets : Médecin / Hôpital / Admin
- Espace hôpital : dashboard, patients, réservation + priorité, suivi demandes
- Spécialiste : nav **Demandes** (file priorisée + résumé IA) à la place d’**Urgences**
- Landing : textes B2B (structure / design inchangés)
- `/emergency` conservé hors nav (legacy)

### Scripts
- `npm run dev` → backend + doctor-web uniquement
- Legacy : `dev:legacy:patient`, `dev:legacy:emergency`

---

## Rappel design (inchangé)

- Tokens `design-system.css`, composants UI, layouts — **non modifiés esthétiquement**
- Changements **textuels et fonctionnels** uniquement

---

## Suite possible (hors scope immédiat)

- Upload fichiers d’examens (au-delà des notes texte)
- Gestion admin des établissements
- Remplacement heuristique IA par endpoint ML / Colab
- Join vidéo dédié côté hôpital (lien salle pour le personnel sur site)
