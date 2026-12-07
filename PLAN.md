# Plan de développement — Numéroute

**Date de dernière mise à jour** : 07/12/2026
**Phase / tâche actuelle** : Phase 1 — mise en place du déploiement sur GitHub Pages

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
- [ ] Mise en place du déploiement sur GitHub Pages (workflow `.github/workflows/deploy.yml` créé ; reste à activer Pages et vérifier le site en ligne)

### Phase 2 — Création d'un MVP sur la base des mockups
- [ ] Création des composants UI
- [ ] Génération aléatoire d'une grille.
- [ ] Sélection secrète d'une expression dans cette grille
- [ ] Affichage du résultat de cette expression
- [ ] Interaction avec le joueur qui peut choisir un chemin sur la grille en touchant les cases
- [ ] Mise-à-jour du champs de résultat au milieu en fonction de ce que l'utilisateur a tapé

...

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