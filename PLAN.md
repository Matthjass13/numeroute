# Plan de développement — Numéroute

**Date de dernière mise à jour** : 07/12/2026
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
- [x] Écran de jeu (`src/ui/game.ts`) : nombre cible, champ résultat, grille 5×5, bouton « Nouvelle partie »
- [x] Tracé au doigt / à la souris (glisser, diagonales, retour en arrière sur l'avant-dernière case)
- [x] Résultat mis à jour en direct (rouge si différent, vert si cible atteinte)

Logique du jeu (moi), ordre conseillé — faire passer les tests de chaque fichier :
- [ ] `path.ts` : `areAdjacent`, `canExtendPath`, `pathToExpression`
- [ ] `expression.ts` : `evaluate`, `isTargetReached`
- [ ] `grid.ts` : `generateGrid` (génération aléatoire de la grille)
- [ ] `secret.ts` : `pickSecretPath` (sélection secrète d'une expression)

Finalisation :
- [ ] Tester le jeu sur ordinateur et sur téléphone
- [ ] Ajustements de jouabilité (proportion chiffres/opérateurs, longueur du chemin secret…)
- [ ] Fusion dans `main` → déploiement

### Phase x — Autres fonctionnalités

Possiblement à découper en plusieurs phases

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
- [ ] Implémentation de correctifs suite au retour des joueurs