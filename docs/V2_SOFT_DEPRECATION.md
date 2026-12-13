# Soft-deprecation v1 (patient mobile & télé-urgence)

MedIA Care **v2** cible les établissements hospitaliers (B2B), pas l’appli patient grand public.

## Conservé mais hors parcours principal

| Élément | Statut | Comment lancer (legacy) |
|---|---|---|
| `apps/patient-mobile` | Soft-deprecated | `npm run dev:legacy:patient` |
| `apps/emergency-web` | Soft-deprecated (stub) | `npm run dev:legacy:emergency` |
| Backend ` /api/v1/emergency` | Soft-deprecated | Endpoints gardés, hors nav front |
| Backend ` /api/v1/mobile` | Soft-deprecated | API B2C v1 conservée |
| Front `/emergency` (SOS médecin) | Soft-deprecated | Retiré de la sidebar ; route legacy |

## Parcours v2 (défaut)

```bash
npm run dev
# → backend + doctor-web (Hôpital / Spécialiste / Admin)
```

Compte démo hôpital (seed au démarrage API) :

- Email : `hopital.demo@media-care.cg`
- Mot de passe : `HopitalDemo2026!`
- Onglet login : **Hôpital**

## Ne pas hard-delete sans validation

Le SOS, le mobile patient et certains composants partagés (auth JWT doctor, téléconsultation WebRTC) restent imbriqués. Une suppression brutale casserait la démo v1 et potentiellement la téléconsultation v2.
