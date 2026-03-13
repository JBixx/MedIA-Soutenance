# MedIA Care - Interface Médecin

## Description

**MedIA Care** est une plateforme de téléconsultation médicale assistée par Intelligence Artificielle. Ce dépôt contient le **frontend de l'interface médecin**, développé avec React 18, TypeScript et TailwindCSS.

### Fonctionnalités principales

- **Landing Page** professionnelle avec animations et sections complètes
- **Authentification** sécurisée avec formulaire de connexion
- **Dashboard Médecin** avec statistiques, graphiques et consultations à venir
- **Gestion des Patients** (liste, détail, dossier médical, résumé IA)
- **Consultation Vidéo** (interface simulée avec notes et prescriptions)
- **Centre d'Urgences** avec système d'alertes par sévérité
- **Historique des Consultations** avec filtres et export
- **Assistant IA** intégré pour aide au diagnostic

## Quick Start

```bash
# Installer les dépendances
npm install

# Démarrer le serveur de développement
npm run dev

# Construire pour la production
npm run build

# Prévisualiser la build
npm run preview
```

L'application démarre sur `http://localhost:3000`.

## Stack Technique

| Technologie | Version | Utilisation |
|---|---|---|
| React | 18.2+ | Framework UI |
| TypeScript | 5.3+ | Typage statique (mode strict) |
| Vite | 5.1+ | Bundler & dev server |
| TailwindCSS | 3.4+ | Styles utilitaires |
| shadcn/ui + Radix | - | Composants UI accessibles |
| Framer Motion | 11+ | Animations |
| Recharts | 2.10+ | Graphiques |
| Zustand | 4.5+ | State management |
| React Router | 6.22+ | Routing SPA |
| React Hook Form + Zod | 7.50+ / 3.22+ | Formulaires & validation |
| Axios | 1.6+ | Client HTTP |
| date-fns | 3.3+ | Manipulation de dates |
| Lucide React | 0.344+ | Icônes |

## Identifiants de Test

| Champ | Valeur |
|---|---|
| Email | `docteur@media-care.com` |
| Mot de passe | `Medecin2025!` |

## Structure du Projet

```
src/
├── app/                    # Configuration application
├── components/
│   ├── charts/             # Composants graphiques (Line, Bar, Gauge)
│   ├── common/             # Composants réutilisables (Loading, Empty, Modal)
│   ├── layout/             # Layout (Sidebar, TopBar, Navbar, Footer)
│   └── ui/                 # Composants shadcn/ui (Button, Card, Dialog, etc.)
├── constants/              # Routes, config, API endpoints
├── hooks/                  # Hooks personnalisés (useDebounce, useMediaQuery)
├── lib/                    # Utilitaires (cn function)
├── mocks/                  # Données simulées réalistes
├── pages/
│   ├── auth/               # Login, Mot de passe oublié
│   ├── consultation/       # Interface de consultation vidéo
│   ├── dashboard/          # Tableau de bord avec stats & graphiques
│   ├── emergency/          # Centre d'urgences
│   ├── history/            # Historique des consultations
│   ├── landing/            # Page d'accueil vitrine
│   ├── patients/           # Liste & détail patients
│   ├── schedule/           # Agenda (placeholder)
│   └── settings/           # Paramètres
├── services/               # API client & localStorage
├── store/                  # Zustand stores (auth, notification, emergency)
├── styles/                 # CSS global avec TailwindCSS
├── types/                  # Types TypeScript
└── utils/                  # Formateurs, validateurs
```

## Design System

### Palette de Couleurs

- **Primary (Bleu Médical)** : `#2563EB` - Actions principales, navigation
- **Success (Vert Santé)** : `#10B981` - Statuts positifs, disponibilité
- **Danger (Rouge Urgence)** : `#EF4444` - Alertes, urgences, erreurs
- **Warning (Ambre)** : `#F59E0B` - Avertissements, en attente

### Typographie

- **Titres** : Poppins (font-display)
- **Corps** : Inter (font-sans)

## Pages & Routes

| Route | Page | Description |
|---|---|---|
| `/` | Landing Page | Page vitrine professionnelle |
| `/login` | Connexion | Formulaire de connexion médecin |
| `/forgot-password` | Mot de passe oublié | Réinitialisation |
| `/dashboard` | Tableau de bord | Stats, graphiques, consultations |
| `/patients` | Liste patients | Grille/Table avec recherche & filtres |
| `/patients/:id` | Détail patient | Dossier médical complet avec IA |
| `/consultations` | Consultation | Interface vidéo + notes |
| `/consultation/:id` | Consultation | Interface vidéo spécifique |
| `/emergency` | Urgences | Centre d'urgences avec alertes |
| `/history` | Historique | Historique des consultations |
| `/schedule` | Agenda | Calendrier (à venir) |
| `/settings` | Paramètres | Profil & préférences |

## Intégration Backend (TODO)

Pour connecter un backend, remplacer les données mock dans `src/services/api/` :

### Endpoints à implémenter

```
POST   /auth/login              → Authentification
POST   /auth/logout             → Déconnexion
GET    /auth/me                 → Profil utilisateur
GET    /patients                → Liste patients
GET    /patients/:id            → Détail patient
POST   /patients                → Créer patient
PUT    /patients/:id            → Modifier patient
GET    /consultations           → Liste consultations
POST   /consultations           → Créer consultation
GET    /emergencies             → Liste urgences
PUT    /emergencies/:id         → Mettre à jour urgence
GET    /ai/summary/:patientId   → Résumé IA patient
POST   /ai/prediagnosis         → Pré-diagnostic IA
```

## Scripts NPM

| Commande | Description |
|---|---|
| `npm run dev` | Serveur de développement (port 3000) |
| `npm run build` | Build de production |
| `npm run preview` | Prévisualiser la build |
| `npm run lint` | Vérifier le code avec ESLint |
| `npm run type-check` | Vérifier les types TypeScript |

## Auteur

Projet de soutenance - Master Informatique

## Licence

Projet académique - Tous droits réservés
