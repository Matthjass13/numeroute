## Décisions prises
| Date | Décision | Raison |
|------|----------|--------|
| 07/12/2026 | Le jeu sera un site web responsive (pas d'application mobile native ni de publication sur les stores) | Un site suffit pour jouer sur téléphone et se teste facilement sur ordinateur |
| 07/12/2026 | Stack : TypeScript + Vite (sans framework UI), Vitest pour les tests, déploiement sur GitHub Pages | Syntaxe proche de Java/C# (déjà connus), site léger et rapide sur mobile, logique testable sans navigateur. Blazor (C#) écarté car le premier chargement est plus lourd et il y a moins d'exemples pour des jeux tactiles ; Java/Python écartés faute d'outillage web adapté |
| 07/12/2026 | Pas de backend ni de base de données pour le MVP | Inutile pour le gameplay de base ; `localStorage` suffira si besoin |
| 07/12/2026 | Nom du projet : **Numéroute** | Évoque le chemin (route) tracé à travers les chiffres de la grille |
| 07/12/2026 | Travail directement sur `main` jusqu'au début du MVP (Phase 2) ; branches `feat/`/`fix/` ensuite | Phase de mise en place : peu de risques, plus simple sans branches |
| 07/12/2026 | Déploiement automatique sur GitHub Pages via GitHub Actions à chaque push sur `main` (tests + build avant publication) | Pas de manipulation manuelle, et un site cassé n'est pas publié si les tests ou la compilation échouent |
| 07/12/2026 | Règles : chemin de cases voisines (8 directions, diagonales comprises), chaque case utilisée une seule fois ; chiffres consécutifs = un nombre à plusieurs chiffres | Déduit des mockups (9 → X → 4 → + → 3 → 0 = 9X4+30 = 66) |
| 07/12/2026 | Priorités mathématiques (X et : avant + et -) | Cohérent avec le calcul mental enseigné à l'école |
| 07/12/2026 | Résultats décimaux autorisés pour la division ; division par zéro = expression invalide | Choix du développeur ; le nombre cible reste un entier strictement positif |
| 07/12/2026 | Victoire avec toute expression égale à la cible (pas forcément l'expression secrète) | Plus juste pour le joueur ; l'expression secrète garantit seulement qu'une solution existe |
| 07/12/2026 | Pour la logique : Claude écrit types, signatures et tests ; le développeur écrit le corps des fonctions | Apprentissage de la logique, guidé par les tests |
| 07/12/2026 | Séparation `src/logic/` (TypeScript pur) / `src/ui/` | Rendre la logique testable et permettre d'ajouter un framework UI (ex. Svelte) plus tard sans la réécrire |
