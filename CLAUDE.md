# Numéroute

## Vue d'ensemble

Le projet consiste à créer un jeu dans lequel le joueur doit trouver 
des expressions dans une grille de caractères / chiffres,
qui résultent en un nombre donné. 
Le gameplay serait similaire au Boggle de Netflix, 
mais avec des expression à la place de mots. 

Destinataires du jeu :
- Elèves qui souhaient améliorer de façon ludique leurs compétences en calcul mental
- Amateurs de jeu de logique et réflexion

## Stack technique
Le jeu devrait être jouable sur téléphone : 
ce doit donc être une application mobile ou un site web responsive.
Le jeu doit également facilement être testable par moi sur ordinateur.

- **Frontend** : HTML/CSS + TypeScript, sans framework, outillé par Vite (site responsive, PWA envisageable plus tard)
- **Backend** : aucun pour le MVP
- **Base de données** : aucune pour le MVP (éventuellement `localStorage` pour scores/paramètres)
- **Tests** : Vitest
- **Déploiement** : GitHub Pages (site statique)

## Architecture

Structure prévue (à ajuster à l'initialisation du projet) :

```
src/
  logic/   # Logique du jeu en TypeScript pur (grille, chemins, évaluation) — écrite par moi
  ui/      # Affichage, écrans et gestion du toucher
  main.ts  # Point d'entrée
tests/     # Tests Vitest (principalement sur src/logic)
index.html
```

La logique (`src/logic/`) ne doit pas dépendre du DOM, pour rester testable et réutilisable
si un framework UI (ex. Svelte) est ajouté plus tard.

## Sources
- Mockups : `mockups/`
- Decisions prises : `Decisions.md`
- Questions ouvertes : `QuestionsOuvertes.md`

## Commandes essentielles

Prévues une fois le projet initialisé :
- `npm run dev` : serveur de développement (`npm run dev -- --host` pour tester sur téléphone via le Wi-Fi)
- `npm test` : lancer les tests Vitest
- `npm run build` : générer le site statique

## Règles
### Travail
- Lire PLAN.md avant de commencer une tâche et le mettre à jour à la fin, ainis que les autres sources.
- Demander confirmation avant les grosses décisions
- Faire des changements petits et ciblés, sans refactoring non demandé
- Me laisser écrire le corps des méthodes contenant la logique du jeu elle-même, afin que je m'entraine à l'aspect logique de la programmation
- PLAN.md est un document mouvant : il contient une structure initiale, mais il ne faut pas hésiter à la modifier selon la direction que prend le projet.
### Code
- Commits au format Conventional Commits (`feat:`, `fix:`, `chore:`)
- Branches : `feat/nom-court`, `fix/nom-court`

## Points d'attention connus