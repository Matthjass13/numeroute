# Plan de développement — Numéroute

**Date de dernière mise à jour** : 08/12/2026
**Phase / tâche actuelle** : Phase 2 — finalisation du MVP (bug n° 2, jouabilité)

## Objectif
Créer un jeu dans lequel le joueur doit trouver dans une grille une expression qui soit égale au nombre affiché.

## Périmètre

## Phases

### Phase 1 — Fondations 
- [ ] Complétion du CLAUDE.md et PLAN.md
- [x] Choix de la stack (TypeScript + Vite + Vitest, GitHub Pages — voir `Decisions.md`)
- [x] Choix du nom du projet : Numéroute
- [x] Initialisation du dépôt git
- [x] Initialisation du projet Vite + TypeScript + Vitest (structure `src/logic/`, `src/ui/`)
- [x] Mise en place du déploiement sur GitHub Pages

### Phase 2 — Création d'un MVP sur la base des mockups ✅
Règles du jeu : voir `Decisions.md`. Branche : `phase2-mvp`.

Préparation (Claude) :
- [x] Types et signatures de la logique (`src/logic/`), corps à écrire (`todo()`)
- [x] Tests Vitest décrivant le comportement attendu (`tests/`)
- [x] Écran de jeu (`src/ui/game.ts`) : nombre cible, champ résultat, grille 5×5, bouton « Rejouer » (visible dès le début, régénère une partie)
- [x] Tracé au doigt / à la souris (glisser, diagonales, retour en arrière sur l'avant-dernière case)
- [x] Résultat mis à jour en direct (rouge si différent, vert si cible atteinte)

Logique du jeu (moi), ordre conseillé — faire passer les tests de chaque fichier :
- [x] `path.ts` : `areAdjacent`, `canExtendPath`, `pathToExpression`
- [x] `expression.ts` : `evaluate`, `isTargetReached`
- [x] `grid.ts` : `generateGrid` (génération aléatoire de la grille)
- [x] `secret.ts` : `pickSecretPath` (sélection secrète d'une expression), version « essais au hasard »
- [x] `expression.ts` : accepter un signe `-` en tête d'expression (`evaluate`)
- [x] `secret.ts` : construction du chemin secret avec règles et retour arrière — `isAllowedNext`, `candidatePositions`, `extendPath`, puis réécriture de `pickSecretPath`

### Phase J - Amélioration de la jouabilité
- [ ] Déterminer une proportion judicieuse pour les chiffres et les opérateurs
- [ ] Déterminer une longueur de chemin adéquate
- [ ] Ajout d'un bouton pour afficher des indices :
  - [ ] Premier indice = première case de la solution affichée en couleur
  - [ ] Deuxième indice = dernière case de la solution affichée en couleur
  - [ ] Troisième indice = longueur de la solution 
  - [ ] (avant ça, faire en sorte que la longueur soit générée aléatoirement dans un intervalle raisonnable)




### Phase F — Autres fonctionnalités
- [ ] Implémentation d'autres opérateurs que les 4 opérateurs usuels
  - [ ] Parenthèses
  - [ ] Factorielle
  - [ ] Puissance
- [ ] Considérer la pertinence d'utiliser des cases hexagonales au lieu de carrées
- [ ] Ajout d'un chronomètre
- [ ] Ajout de gestion du score : chaque case utilisée rapporte un point
- [ ] Conception d'un mode multi-joueur (à réfléchir)

...


### Phase T - Mode de jeu à la tetris
- [ ] Ajout d'un nouveau mode ou quand le joueur trouve une solution, les cases sélectionnées disparaisse :
  Les cases au dessus tombent et le joueur doit trouver la prochaine valeur dans le tableau partiel.

### Phase E — Autres écrans ou mode de jeu
- [ ] Écrans envisagés : menu, jeu, paramètres…
  - [ ] Menu principal
  - [ ] MVP
  - [ ] Autres modes
- [ ] Décider s'il faut ajouter un framework UI (Svelte/React) pour gérer les écrans

...

### Phase G — Amélioration des graphismes

- [ ] Rendre le jeu un peu moins basique visuellement
  - [ ] Colorer chaque case du chemin tracé par l'utilisateur avec un bleu de plus en plus foncé
  - [ ] Comparer cet effet avec un autre effet : tracé des traits qui relient les nombres dans le chemin
  (cf affichage du boggle netflix), choisir quel effet rend mieux.
- [ ] Ajouter de petites animations

...

### Phase D - Débugage
- [ ] Résoudre les bugs dans BUGS.md.
  - [x] Bug n° 1 (option D, valeurs en fractions exactes) :
    - [x] `fraction.ts` : `gcd`, `makeFraction`, `fromInteger`, `add`, `subtract`, `multiply`, `divide`, `equals` (tests `fraction.test.ts`)
    - [x] `expression.ts` : adapter `evaluate`, `applyOperator`, `isTargetReached` aux fractions (tests `expression.test.ts`)
  - [ ] Bug n° 2 (grille 3×3 + chemin de 9 : trop d'opérateurs pour une expression valide) — correction à choisir


### Phase F — Nettoyage et factorisation du code
- [ ] Cleaner / factoriser le code pour qu'il soit plus facilement maintenable et modifiable.

### Phase M - Maintenance 
- [ ] Implémentation de correctifs suite au retour des joueurs