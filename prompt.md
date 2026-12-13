# MedIA Care — Logique métier détaillée
### Dashboard Hôpital & Dashboard Médecin Spécialiste

---

## 0. Logique générale du système

Avant de détailler chaque dashboard, il faut fixer les **entités centrales** et le **cycle de vie** de l'objet pivot du système : la **Demande de téléconsultation**. Tout le reste (formulaires, notifications, statuts) découle de cet objet.

### 0.1 Entités principales

| Entité | Description |
|---|---|
| **Patient** | Identité + informations administratives. Peut avoir plusieurs dossiers médicaux dans le temps mais un seul dossier médical "actif" cumulatif. |
| **Dossier médical** | Antécédents, allergies, traitements en cours, historique des consultations. Alimenté par l'hôpital, lu par le spécialiste. |
| **Examen** | Document/résultat (analyse, imagerie, compte-rendu) rattaché à un épisode de soin, uploadé par l'infirmier/médecin généraliste. |
| **Utilisateur Hôpital** | Médecin généraliste ou infirmier, rattaché à un établissement. Rôle = créer patients, dossiers, et demandes. |
| **Utilisateur Spécialiste** | Médecin inscrit via la landing page, rattaché à une spécialité. Rôle = traiter les demandes, consulter. |
| **Demande de téléconsultation** | L'objet central. Relie un patient, un dossier médical (snapshot), un niveau d'urgence, un spécialiste (assigné ou en attente d'assignation), et un statut. |
| **Résumé IA / Pré-diagnostic** | Généré automatiquement à la soumission de la demande, rattaché à la demande (pas au patient directement, car il correspond à un état du dossier à un instant T). |
| **Consultation** | La session vidéo elle-même + son compte-rendu final. Naît quand une demande passe au statut "acceptée". |

### 0.2 Cycle de vie d'une Demande (state machine)

```
Brouillon → Soumise → (IA génère résumé) → En attente d'affectation
   → Assignée à un spécialiste → Acceptée / Refusée / Reportée
       Acceptée → Planifiée → En cours (consultation live) → Terminée (compte-rendu rédigé)
       Refusée → Réaffectée à un autre spécialiste (retour "En attente d'affectation")
   → Annulée (par l'hôpital, à tout moment avant "En cours")
```

Ce cycle de vie est **le squelette logique** sur lequel repose toute la logique des deux dashboards : le dashboard Hôpital pilote la partie gauche du schéma (création → soumission → suivi), le dashboard Médecin pilote la partie droite (réception → traitement → clôture).

### 0.3 Deux façons d'assigner un spécialiste

Il faut trancher ce point tôt, car cela change fortement l'UI de réservation côté hôpital :

- **Assignation automatique** : le système choisit le spécialiste disponible dont la spécialité correspond, en tenant compte du niveau d'urgence (une urgence haute cherche le premier créneau libre toutes disponibilités confondues).
- **Assignation manuelle guidée** : l'hôpital voit une liste de spécialistes disponibles filtrés par spécialité et choisit lui-même, avec créneaux proposés.

Recommandation : proposer les deux — l'infirmier/médecin généraliste peut laisser le système assigner automatiquement (cas urgent) ou choisir manuellement (cas non-urgent, préférence pour un spécialiste connu).

---

## 1. Dashboard Hôpital — logique complète

### Processus quand un nouveau patient arrive

**Étape 1 — Authentification & contexte**
Le personnel hospitalier (médecin généraliste ou infirmier) se connecte. Son rôle détermine ce qu'il peut faire (un médecin généraliste peut in fine valider une demande, un infirmier peut la préparer mais éventuellement nécessiter une validation médecin selon le niveau de rigueur souhaité — à trancher selon ton cahier des charges).

**Étape 2 — Recherche ou création du patient**
Avant tout, le système doit vérifier si le patient existe déjà (éviter les doublons de dossier).

*Formulaire "Recherche patient"*
- Nom, prénom
- Date de naissance
- Numéro de dossier / identifiant national si disponible
- Téléphone (si applicable)

Deux issues :
- **Patient trouvé** → ouverture de sa fiche existante, son dossier médical s'affiche avec l'historique.
- **Patient non trouvé** → formulaire de création.

*Formulaire "Nouveau patient"*
- Identité : nom, prénom, date de naissance, sexe
- Coordonnées : téléphone, adresse (souvent celles d'un proche, vu le contexte)
- Contact d'urgence / proche référent
- Numéro de dossier hospitalier interne (généré ou saisi)
- Établissement d'accueil (pré-rempli selon l'utilisateur connecté)

**Étape 3 — Alimentation du dossier médical**
C'est le cœur du travail de l'infirmier/médecin généraliste avant de pouvoir soumettre une demande.

*Formulaire "Dossier médical / Consultation initiale"*
- Motif de la visite / symptômes actuels (texte libre + éventuellement champs structurés : douleur, localisation, durée, intensité)
- Antécédents médicaux (chroniques, chirurgicaux, familiaux) — cases à cocher + champ libre
- Allergies connues
- Traitements en cours (médicaments, posologie)
- Constantes vitales si prises (tension, température, saturation, fréquence cardiaque, poids/taille) — utile pour l'IA et le spécialiste
- Observations du médecin généraliste sur place (ce qu'il a déjà constaté, ce qu'il pense)

*Formulaire "Examens joints"*
- Upload de fichiers (résultats labo, imagerie, ECG, etc.) — types acceptés à définir (PDF, images)
- Type d'examen (menu déroulant : biologie, imagerie, autre)
- Date de l'examen
- Commentaire optionnel du personnel sur l'examen

C'est cette étape qui alimente ce que l'IA va analyser — donc plus ce formulaire est structuré (plutôt que texte libre uniquement), plus le résumé IA sera fiable.

**Étape 4 — Création de la demande de téléconsultation**

*Formulaire "Demande de téléconsultation"*
- Spécialité recherchée (menu déroulant : cardiologie, pédiatrie, etc.)
- Niveau d'urgence (ex : Faible / Modéré / Élevé / Critique) — champ clé, saisi par le médecin généraliste ou l'infirmier selon ton choix de gouvernance
- Motif de la demande de spécialiste (pourquoi cet avis est nécessaire — peut être pré-rempli à partir du motif de visite, mais modifiable)
- Mode d'assignation : automatique ou choix manuel du spécialiste (cf. section 0.3)
- Si manuel : sélection du spécialiste + créneau proposé
- Récapitulatif avant soumission (dossier médical + examens joints + niveau d'urgence) — étape de vérification, car une fois soumis, le résumé IA est généré sur cette base

**Étape 5 — Soumission**
À la soumission :
1. Le statut passe à "Soumise", puis immédiatement l'IA est déclenchée pour générer le résumé + pré-diagnostic.
2. Le statut passe à "En attente d'affectation" (ou directement "Assignée" si mode automatique et créneau trouvé).
3. Une notification part vers le(s) spécialiste(s) concerné(s).

**Étape 6 — Suivi de la demande (après soumission)**
Le dashboard hôpital doit permettre de suivre l'état de chaque demande sans ressaisir quoi que ce soit :
- Liste des demandes en cours, triée par urgence puis par date, avec statut visible en un coup d'œil (badge coloré selon statut)
- Détail d'une demande : historique des changements de statut, spécialiste assigné, créneau
- Possibilité d'annuler une demande tant qu'elle n'est pas "En cours"
- Possibilité de modifier une demande non encore acceptée (ex : ajouter un examen complémentaire)
- Notification quand le spécialiste accepte / refuse / propose un autre créneau

**Étape 7 — Pendant la téléconsultation**
Selon ton cahier des charges, l'infirmier peut être amené à **assister à la consultation** aux côtés du patient (puisque le patient est physiquement à l'hôpital, pas seul chez lui). Cela implique :
- Un accès "rejoindre la consultation" depuis la demande, actif uniquement quand le statut est "En cours"
- Éventuellement une checklist de préparation avant la consultation (matériel prêt, patient présent)

**Étape 8 — Après la téléconsultation**
- Réception automatique du compte-rendu rédigé par le spécialiste, rattaché au dossier patient
- Le dossier médical du patient est mis à jour avec ce compte-rendu (historique cumulatif)
- La demande passe au statut "Terminée"
- Le personnel hospitalier peut consulter/imprimer/archiver le compte-rendu

### Cas d'usage annexes du dashboard Hôpital
- **Historique patient** : voir toutes les consultations passées d'un patient donné (dossier cumulatif)
- **Statistiques établissement** : nombre de demandes par période, temps d'attente moyen, répartition par urgence, taux d'acceptation par spécialité
- **Gestion des comptes du personnel** (si l'hôpital a plusieurs infirmiers/médecins généralistes) — qui a créé quelle demande, traçabilité
- **Relance** : si une demande reste trop longtemps "en attente d'affectation", possibilité de relancer ou réassigner manuellement

---

## 2. Dashboard Médecin Spécialiste — logique complète

### Processus de traitement d'une demande

**Étape 1 — Authentification & disponibilité**
Le spécialiste se connecte. Il doit pouvoir déclarer son **statut de disponibilité** (disponible maintenant / occupé / hors service) et gérer son **agenda/créneaux** — cette disponibilité conditionne l'assignation automatique côté hôpital.

*Formulaire "Profil & disponibilités"*
- Spécialité(s) déclarée(s)
- Créneaux réguliers (jours/heures de disponibilité)
- Statut instantané (en ligne / occupé / absent)
- Coordonnées professionnelles, numéro d'ordre / diplôme (vérifié à l'inscription, cf. landing page)

**Étape 2 — Réception des demandes**
Le spécialiste voit une **liste de demandes entrantes**, triée par défaut par niveau d'urgence puis par ancienneté.

Pour chaque demande dans la liste, doit apparaître en un coup d'œil :
- Nom du patient (ou identifiant, selon niveau de confidentialité voulu avant acceptation)
- Établissement demandeur
- Niveau d'urgence (badge coloré)
- Motif résumé (une ligne)
- Heure de soumission / temps d'attente écoulé

**Étape 3 — Consultation du dossier avant décision**
En cliquant sur une demande, le spécialiste accède à une **vue détaillée** avant de s'engager :
- Résumé structuré généré par l'IA (antécédents clés, symptômes, traitements actuels)
- Pré-diagnostic proposé par l'IA (avec mention claire que c'est une aide à la décision, pas un diagnostic final)
- Dossier médical complet du patient (accès aux détails bruts si besoin d'aller plus loin que le résumé)
- Examens joints (visualisation des fichiers, images, résultats)
- Observations du médecin généraliste/infirmier sur place
- Niveau d'urgence déclaré et motif de la demande

**Étape 4 — Décision**
Trois actions possibles depuis cette vue :

- **Accepter** → il choisit ou confirme un créneau (immédiat si urgence critique, ou planifié) → statut passe à "Planifiée"/"Acceptée"
- **Refuser** → doit indiquer un motif (hors spécialité, indisponibilité, dossier incomplet) → la demande retourne en attente d'affectation pour être réassignée par le système ou l'hôpital
- **Reporter / Proposer un autre créneau** → contre-proposition envoyée à l'hôpital, qui peut accepter ou chercher un autre spécialiste

**Étape 5 — Planning**
Le spécialiste a une vue **agenda/calendrier** de toutes les consultations acceptées à venir, avec accès direct à chaque dossier avant l'heure dite.

**Étape 6 — Pendant la consultation**
Au moment du créneau, le spécialiste démarre la consultation vidéo depuis le dashboard. Idéalement en **vue partagée (split screen)** :
- Fenêtre vidéo (patient + infirmier présents côté hôpital)
- Panneau latéral avec dossier médical, résumé IA, pré-diagnostic et examens, consultables sans quitter l'appel

**Étape 7 — Après la consultation : compte-rendu**
*Formulaire "Compte-rendu de téléconsultation"* (obligatoire pour clôturer)
- Diagnostic final retenu
- Prescription / recommandations (traitement, examens complémentaires à faire, orientation)
- Suivi nécessaire (oui/non, délai recommandé)
- Commentaire libre à destination du médecin généraliste sur place
- Validation / signature électronique du spécialiste

À la soumission de ce formulaire : la demande passe au statut "Terminée", le compte-rendu est transmis automatiquement au dashboard hôpital et rattaché au dossier patient.

### Cas d'usage annexes du dashboard Médecin Spécialiste
- **Historique de ses consultations** passées, avec recherche par patient/établissement/date
- **Statistiques personnelles** : nombre de consultations réalisées, temps moyen par consultation, répartition par urgence/spécialité
- **Gestion du compte** : mot de passe, notifications (email/push quand une nouvelle demande urgente arrive), disponibilités
- **File d'attente en cas d'urgence critique** : traitement prioritaire visuellement distinct (ex : alerte sonore/visuelle différente pour "Critique" vs "Faible")

---

## 3. Points de vigilance transverses à trancher avant l'implémentation

Ces questions ne sont pas résolues par la fiche projet — à toi de les trancher, car elles changent la logique des formulaires :

1. **Qui a le dernier mot sur le niveau d'urgence ?** L'infirmier peut-il le fixer seul, ou faut-il une validation médecin généraliste avant soumission ?
2. **Confidentialité avant acceptation** : le spécialiste voit-il l'identité complète du patient avant d'accepter, ou seulement un résumé anonymisé (meilleure pratique RGPD/éthique) ?
3. **Que se passe-t-il si aucun spécialiste n'est disponible** pour une urgence critique ? Faut-il une escalade (notification à l'admin, à un pool élargi) ?
4. **Le compte-rendu du spécialiste est-il modifiable après clôture**, ou verrouillé (traçabilité médico-légale) ?
5. **Rôle de l'admin** dans ce cycle : supervision uniquement, ou peut-il intervenir sur une demande bloquée (réassignation manuelle, arbitrage) ?

Ce sont ces réponses qui te permettront de finaliser les formulaires à 100 % avant de les décrire à Cursor.