Crée un composant React reproduisant EXACTEMENT la mise en page suivante — c'est un écran de connexion pour une application de télémédecine. Respecte scrupuleusement la structure, les proportions, les espacements et les styles décrits ci-dessous.

NB : Tu devras appliquer cela uniquement sur la page login de l'hopital
## STRUCTURE GÉNÉRALE
- Layout en deux colonnes côte à côte, plein écran (min-h-screen, flex).
- Colonne gauche : ~45% de largeur.
- Colonne droite : ~55% de largeur, fond blanc.
- Sur mobile (< md), la colonne gauche disparaît ou passe en haut, la colonne droite prend 100% de la largeur.
- NE PAS inclure d'onglets "Connexion" / "Inscription" en haut de la colonne droite — le formulaire de connexion doit apparaître seul, directement.

## COLONNE GAUCHE (panneau visuel)
- Image de fond en cover (à remplacer par une image liée à la télémédecine : médecin, consultation, hôpital, etc. — utilise un placeholder du type `/images/hero-background.jpg`).
- Overlay dégradé vert foncé semi-transparent par-dessus l'image (du type `bg-gradient-to-b from-emerald-900/80 to-emerald-800/70`, ou une couleur adaptée à l'identité de mon app) pour assurer la lisibilité du texte blanc.
- Padding intérieur généreux (px-10 py-12 environ).
- Contenu aligné en bas de la colonne (flex flex-col justify-end).
- Titre principal : très grand (text-4xl à text-5xl), gras (font-bold), blanc, sur 2 lignes, du type "[Titre accrocheur de l'app]".
- Sous-titre : texte plus petit (text-base), blanc/gris clair (text-white/80), 2-3 lignes décrivant la proposition de valeur.
- Liste de 3 bénéfices, chacun avec :
  - Une petite icône dans un badge circulaire vert clair semi-transparent (bg-white/10 ou bg-emerald-500/30, rounded-full, p-2).
  - Un texte court à côté, en bleu clair / cyan (text-sky-300 ou similaire), font-medium.
  - Espacement vertical entre chaque item (space-y-4).
- Utilise des icônes lucide-react (ex: ShieldCheck, Tag, Car ou équivalents adaptés à la télémédecine comme Stethoscope, Clock, ShieldCheck).

## COLONNE DROITE (formulaire)
- Fond blanc, padding généreux (px-12 py-10), contenu centré verticalement, largeur max du formulaire ~400-440px, centré horizontalement.
- Titre "Bon retour !" (ou équivalent) : gras, taille text-2xl, couleur foncée légèrement chaude (ex: text-orange-900 ou une couleur de marque).
- Sous-texte gris clair juste en dessous (text-gray-500, text-sm).
- Champs de formulaire (à adapter selon les besoins réels de mon app de télémédecine — par exemple email, numéro de téléphone patient, etc.) :
  - Label en gras au-dessus de chaque champ (font-medium text-sm text-gray-800).
  - Input avec fond gris clair (bg-gray-100), rounded-lg, padding confortable (px-4 py-3), pas de bordure visible par défaut, border au focus (focus:ring-2 focus:ring-emerald-600).
  - Si champ téléphone : préfixe indicatif de pays affiché à l'intérieur du champ à gauche, séparé visuellement (texte gris) du numéro saisi.
  - Champ mot de passe avec points masqués.
- Lien "Mot de passe oublié ?" aligné à droite sous le champ mot de passe, petit texte vert (text-emerald-700, text-sm, hover:underline).
- Bouton principal "Se connecter" : pleine largeur, fond vert foncé (bg-emerald-800 ou couleur de marque), texte blanc, rounded-full ou rounded-lg (selon design system), py-3, font-semibold, hover:bg-emerald-900, transition.
- Séparateur horizontal avec texte centré "Ou continuer avec" (ligne fine grise de chaque côté, texte gris petit au centre).
- Deux boutons secondaires côte à côte (grid grid-cols-2 gap-4) :
  - Bordure grise fine, fond blanc, rounded-lg, py-3, flex items-center justify-center gap-2.
  - Icônes Google et Facebook (utilise react-icons ou svg officiels).

## STYLE GÉNÉRAL
- Police sans-serif moderne (Inter, ou celle déjà utilisée dans le projet).
- Coins arrondis cohérents partout (rounded-lg à rounded-xl).
- Ombres très légères sur les inputs/boutons si besoin (shadow-sm).
- Respecte un espacement vertical généreux entre les sections du formulaire (space-y-5 ou space-y-6).
- Le tout doit être responsive (mobile-first), fonctionnel avec useState pour gérer les valeurs des champs, sans logique d'authentification réelle (juste la UI + handlers vides à brancher plus tard).

## CONSIGNES IMPORTANTES
- Reproduis fidèlement les proportions, les tailles de police, les espacements et la hiérarchie visuelle de l'image de référence fournie.
- Remplace uniquement : l'image de fond (à adapter au thème télémédecine) et les champs du formulaire (à adapter selon les besoins réels de mon app).
- NE PAS ajouter les onglets "Connexion" / "Inscription" en haut.
- Génère le composant en un seul fichier .jsx, propre et commenté.


NB : Tu devras appliquer cela uniquement sur la page login de l'hopital