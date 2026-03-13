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

## Identifiants de test

| Rôle     | Email                      | Mot de passe    |
| -------- | -------------------------- | --------------- |
| Médecin  | docteur@media-care.com     | Medecin2025!    |

## Stack technique

- **Frontend** : React 18, TypeScript, Vite, TailwindCSS, Radix UI, Zustand
- **Backend** : FastAPI, SQLAlchemy, PostgreSQL
- **Mobile** : React Native (à venir)
- **IA** : Intégration d'assistants IA pour aide au diagnostic
