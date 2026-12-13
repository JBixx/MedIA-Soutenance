# MedIA Care

Plateforme de téléconsultation médicale assistée par Intelligence Artificielle.

## Architecture du projet

```
media-care/
│
├── apps/                       ← Toutes les interfaces
│   ├── doctor-web/             ← Interface médecin (React + Vite)
│   ├── emergency-web/          ← Interface urgentiste (React + Vite)
│   └── patient-mobile/         ← Application patient (React Native)
│
├── backend/                    ← API (FastAPI + Python)
│
├── docs/                       ← UML, diagrammes, cahier des charges
│
├── docker-compose.yml          ← Orchestration des services
├── package.json                ← Monorepo (npm workspaces)
├── .env.example                ← Variables d'environnement (template)
└── README.md
```

## Prérequis

- **Node.js** >= 18
- **npm** >= 9
- **Python** >= 3.11 (pour le backend)
- **Docker** & **Docker Compose** (optionnel, pour le déploiement)

## Installation

```bash
# Cloner le projet
git clone <url-du-repo>
cd media-care

# Installer toutes les dépendances (monorepo)
npm install

# Copier les variables d'environnement
cp .env.example .env
cp apps/doctor-web/.env.example apps/doctor-web/.env
```

## Lancement en développement

```bash
# Lancer l'interface médecin (doctor-web) sur http://localhost:3000
npm run dev:doctor

# Lancer l'interface urgentiste (emergency-web) sur http://localhost:3001
npm run dev:emergency
```

## Scripts disponibles

| Commande              | Description                            |
| --------------------- | -------------------------------------- |
| `npm run dev:doctor`  | Lance doctor-web en mode développement |
| `npm run dev:emergency` | Lance emergency-web en mode développement |
| `npm run build:doctor`  | Build de production doctor-web       |
| `npm run build:emergency` | Build de production emergency-web |
| `npm run lint`          | Lint de tous les workspaces          |
| `npm run type-check`   | Vérification TypeScript              |

## Partager l'application en ligne (ngrok)

Une seule adresse publique sert les deux espaces :

| Espace              | Adresse                                   |
| ------------------- | ----------------------------------------- |
| Médecin / admin     | `https://<sous-domaine>.ngrok-free.dev/`  |
| Hôpital             | `https://<sous-domaine>.ngrok-free.dev/etablissement` |

```bash
# Une seule fois : authentifier ngrok (jeton sur https://dashboard.ngrok.com)
ngrok config add-authtoken <votre-jeton>

# Puis, à chaque partage (build de production + API + tunnel) :
npm run share          # recommandé
npm run share:dev      # variante avec le serveur de développement
```

- La commande refuse de démarrer tant que le compte administrateur utilise le mot de passe par défaut.
- L'adresse change à chaque lancement (offre gratuite). Pour une adresse fixe : `NGROK_DOMAIN=mon-domaine.ngrok-free.dev npm run share`.
- Un navigateur ne garde qu'une session : utilisez une fenêtre privée pour tester médecin et hôpital en parallèle.
- La visio fonctionne en ligne (HTTPS fourni par ngrok).

### Visio entre réseaux différents (relais TURN)

La vidéo passe directement d'un navigateur à l'autre. Sur un même réseau (ou avec des réseaux « ouverts »)
cela suffit ; entre une 4G, une box et un réseau d'hôpital filtré, il faut un **relais TURN**, sinon chacun
voit la salle et le chat mais pas l'image de l'autre (un bandeau l'indique alors dans la visio).

1. Créez une clé TURN gratuite : Cloudflare Dashboard → **Realtime** → **TURN Server** → *Create*.
2. Renseignez `CLOUDFLARE_TURN_KEY_ID` et `CLOUDFLARE_TURN_API_TOKEN` dans `backend/.env`, puis redémarrez l'API.
3. Vérifiez : `GET /api/v1/teleconsultation/ice-servers` doit renvoyer `"relay": true`.

Autres options (coturn auto-hébergé, Metered) : voir `backend/.env.example`.

## Accueil d'un nouveau médecin

1. L'admin valide la candidature → e-mail avec un mot de passe temporaire (si l'e-mail échoue, le mot de passe
   s'affiche dans la fiche du médecin pour être transmis manuellement).
2. Première connexion → changement de mot de passe imposé.
3. Le médecin télécharge son **contrat pré-rempli**, le signe et le dépose (`/doctor/contrat`, PDF/JPG/PNG, 5 Mo).
4. L'admin est prévenu par e-mail, télécharge le contrat dans la fiche du médecin et le **valide** ou demande
   un nouveau dépôt avec un motif. Les contrats sont stockés hors du dossier public (`private_uploads/`).

## IA de pré-analyse

Par défaut, la pré-analyse (triage, hypothèses, examens suggérés) est **simulée** par un moteur à règles
(`backend/app/modules/ai/simulation.py`). Pour brancher un modèle entraîné, renseignez dans `backend/.env` :
`AI_PROVIDER=http`, `AI_PREDICTION_URL`, `AI_API_KEY`. Le format d'échange est décrit dans
`backend/app/modules/ai/schemas.py` ; en cas d'indisponibilité de l'API, la simulation prend le relais.

## Identifiants de test

| Rôle     | Email                      | Mot de passe    |
| -------- | -------------------------- | --------------- |
| Médecin  | docteur@media-care.com     | Medecin2025!    |

## Stack technique

- **Frontend** : React 18, TypeScript, Vite, TailwindCSS, Radix UI, Zustand
- **Backend** : FastAPI, SQLAlchemy, PostgreSQL
- **Mobile** : React Native (à venir)
- **IA** : Intégration d'assistants IA pour aide au diagnostic

## Déploiement (production)

- Application : https://media-care-nu.vercel.app (espace établissement : `/etablissement`)
- API : https://media-care-backend.onrender.com (documentation : `/docs`)
- Modèle IA : https://media-care-api.onrender.com

| Élément | Hébergeur | Configuration |
|---|---|---|
| API FastAPI | Render (`render.yaml`, dossier `backend/`) | `DATABASE_URL`, `CORS_ORIGINS`, `FRONTEND_URL`, `SECRET_KEY` |
| Base PostgreSQL | Supabase (projet `media-care`, eu-central-1) | rôle dédié `media_care_app` via le **pooler** Supavisor (IPv4), `sslmode=require` ; RLS activé, API publique Supabase fermée |
| Frontend | Vercel (`apps/doctor-web/vercel.json`) | `VITE_API_BASE_URL=https://media-care-backend.onrender.com/api/v1` |
| Modèle IA | Render (`https://media-care-api.onrender.com`) | `AI_PROVIDER=medai`, `AI_PREDICTION_URL` |

Le schéma de la base est créé au démarrage de l'API (SQLAlchemy `create_all` + `ensure_v2_schema`).

### Pré-analyse IA

`backend/app/modules/ai/medai.py` convertit le dossier saisi (texte libre, constantes, examens,
antécédents) en `DossierPatient` attendu par `POST /prediagnostic`, puis transforme le top 3 du
modèle en hypothèses, triage, examens suggérés et variables influentes. Les valeurs par défaut
appliquées (âge, sexe, zone…) sont affichées au médecin. Si le modèle ne répond pas, la simulation
à règles prend le relais (badge « Simulation ») et l'analyse est refaite à la consultation suivante.

### CI/CD (GitHub Actions)

- `ci.yml` : tests backend + démarrage réel sur PostgreSQL, contrat de l'API IA, lint + build frontend.
- `deploy.yml` (push sur `master`) : CI, puis déploiement Render (deploy hook), attente du
  déploiement Vercel du commit (intégration Git), puis `scripts/smoke-test.sh` contre la production.

Secrets : `RENDER_DEPLOY_HOOK_URL`, `SMOKE_EMAIL`, `SMOKE_PASSWORD`. Variables : `BACKEND_URL`, `FRONTEND_URL`.
