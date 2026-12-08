# Plan de développement — Numéroute

**Date de dernière mise à jour** : 08/12/2026
**Phase / tâche actuelle** : Phase 2 — implémentation de la logique du jeu (`src/logic/`)

## Objectif
Créer un jeu dans lequel le joueur doit trouver dans une grille une expression qui soit égale au nombre affiché.

## Périmètre

## Phases

### Phase 1 — Fondations ✅
- [ ] Complétion du CLAUDE.md et PLAN.md
- [x] Choix de la stack (TypeScript + Vite + Vitest, GitHub Pages — voir `Decisions.md`)
- [x] Choix du nom du projet : Numéroute
- [x] Initialisation du dépôt git
- [x] Initialisation du projet Vite + TypeScript + Vitest (structure `src/logic/`, `src/ui/`)
- [x] Mise en place du déploiement sur GitHub Pages

### Phase 2 — Création d'un MVP sur la base des mockups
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

Finalisation :
- [ ] Tester le jeu sur ordinateur et sur téléphone
- [ ] Résoudre les bugs dans BUGS.md.
- [ ] Ajustements de jouabilité (proportion chiffres/opérateurs, longueur du chemin secret…)
- [ ] Fusion dans `main` → déploiement


### Phase w — Nettoyage et refactorisation du code
- [ ] Cleaner / refactoriser le code pour qu'il soit plus facilement maintenable et modifiable.

### Phase x — Autres fonctionnalités

Possiblement à découper en plusieurs phases

- [ ] Implémentation d'autres opérateurs que les 4 opérateurs usuels
- [ ] Considérer la pertinence d'utiliser des cases hexagonales au lieu de carrées
- [ ] Score et/ou chronomètre

...

### Phase y — Autres écrans ou mode de jeu

Possiblement à découper en plusieurs phases

- [ ] Écrans envisagés : menu, jeu, paramètres…
- [ ] Décider s'il faut ajouter un framework UI (Svelte/React) pour gérer les écrans

...

### Phase z — Amélioration des graphismes

...

### Phase N - Publication 
- [ ] Mise en ligne publique sur GitHub Pages (éventuellement nom de domaine personnalisé)

### Phase N+1 - Maintenance 
- [ ] Implémentation de correctifs suite au retour des joueurs![alt text](image.png)