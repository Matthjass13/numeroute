## Décisions prises
| Date | Décision | Raison |
|------|----------|--------|
| 07/12/2026 | Le jeu sera un site web responsive (pas d'application mobile native ni de publication sur les stores) | Un site suffit pour jouer sur téléphone et se teste facilement sur ordinateur |
| 07/12/2026 | Stack : TypeScript + Vite (sans framework UI), Vitest pour les tests, déploiement sur GitHub Pages | Syntaxe proche de Java/C# (déjà connus), site léger et rapide sur mobile, logique testable sans navigateur. Blazor (C#) écarté car le premier chargement est plus lourd et il y a moins d'exemples pour des jeux tactiles ; Java/Python écartés faute d'outillage web adapté |
| 07/12/2026 | Pas de backend ni de base de données pour le MVP | Inutile pour le gameplay de base ; `localStorage` suffira si besoin |
| 07/12/2026 | Nom du projet : **Numéroute** | Évoque le chemin (route) tracé à travers les chiffres de la grille |
| 07/12/2026 | Travail directement sur `main` jusqu'au début du MVP (Phase 2) ; branches `feat/`/`fix/` ensuite | Phase de mise en place : peu de risques, plus simple sans branches |
| 07/12/2026 | Déploiement automatique sur GitHub Pages via GitHub Actions à chaque push sur `main` (tests + build avant publication) | Pas de manipulation manuelle, et un site cassé n'est pas publié si les tests ou la compilation échouent |
| 07/12/2026 | Séparation `src/logic/` (TypeScript pur) / `src/ui/` | Rendre la logique testable et permettre d'ajouter un framework UI (ex. Svelte) plus tard sans la réécrire |
