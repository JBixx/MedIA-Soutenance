# MedIA Care - Patient Mobile App

Application mobile de téléconsultation médicale assistée par Intelligence Artificielle.

## Description

Application React Native (Expo) pour les patients de la plateforme MedIA Care. Interface premium avec design HealthTech moderne, navigation fluide et animations soignées.

## Fonctionnalités

- **Onboarding** - 3 écrans swipeable avec gradients
- **Authentification** - Login, Register, Forgot Password
- **Dashboard** - Rendez-vous à venir, médecins recommandés, stats santé
- **Recherche médecins** - Liste, filtres par spécialité, détail complet
- **Rendez-vous** - Liste, réservation, sélection de créneaux
- **Consultation vidéo** - Interface d'appel avec contrôles (UI mockée)
- **Dossier médical** - Résumé IA, historique timeline, documents
- **Urgence SOS** - Bouton d'urgence avec animation pulsation
- **Profil** - Gestion du profil, paramètres, thème sombre

## Prérequis

- **Node.js** >= 18
- **npm** >= 9
- **Expo CLI** : `npm install -g expo-cli`
- **Expo Go** sur votre smartphone (iOS/Android)

## Installation

```bash
cd apps/patient-mobile
npm install
```

## Lancement

```bash
# Démarrer le serveur de développement
npx expo start

# Lancer sur Android
npx expo start --android

# Lancer sur iOS
npx expo start --ios

# Lancer sur Web
npx expo start --web
```

Scannez le QR code avec l'application **Expo Go** sur votre téléphone.

## Identifiants de test

| Champ        | Valeur           |
| ------------ | ---------------- |
| **Email**    | patient@test.com |
| **Password** | Patient123!      |

## Stack technique

| Technologie            | Usage                   |
| ---------------------- | ----------------------- |
| React Native + Expo    | Framework mobile        |
| TypeScript (strict)    | Langage                 |
| NativeWind             | Styling (Tailwind RN)   |
| React Navigation v6    | Navigation              |
| Zustand                | State management        |
| Reanimated             | Animations              |
| Expo Linear Gradient   | Gradients               |
| Expo Blur              | Effets de flou          |
| Expo Secure Store      | Stockage sécurisé       |
| Axios                  | Client HTTP             |
| date-fns               | Manipulation de dates   |

## Design System

- **Primary** : `#6C63FF` (Violet)
- **Gradient** : `#7B68EE` → `#6C63FF` → `#5B52E8`
- **Background** : `#F8F9FA`
- **Border Radius** : 20-28px
- **Shadows** : Douces avec teinte violette

## Architecture

```
src/
├── components/          # Composants réutilisables
│   ├── ui/              # Button, Input, Card, Avatar, Badge...
│   ├── common/          # Header, Modal, Toast, EmptyState
│   └── animated/        # FadeInView, ScaleButton, Shimmer...
├── features/            # Logique métier par domaine
│   ├── auth/
│   ├── appointments/
│   ├── doctors/
│   └── emergency/
├── hooks/               # Hooks personnalisés
├── mocks/               # Données mockées réalistes
├── navigation/          # Navigateurs (Stack, Tab)
├── screens/             # Écrans par feature
├── services/            # API client, storage
├── store/               # Zustand stores
├── theme/               # Couleurs, typographie, shadows
├── types/               # Types TypeScript
└── utils/               # Helpers, formatters, validators
```

## TODO Backend

- [ ] Connexion API réelle (FastAPI)
- [ ] WebRTC pour vidéo consultation
- [ ] Push notifications
- [ ] Intégration paiement
- [ ] Géolocalisation urgences
