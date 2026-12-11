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
| 07/12/2026 | Résultats non entiers autorisés pour la division ; division par zéro = expression invalide | Choix du développeur |
| 07/12/2026 | Victoire avec toute expression égale à la cible (pas forcément l'expression secrète) | Plus juste pour le joueur ; l'expression secrète garantit seulement qu'une solution existe |
| 07/12/2026 | Pour la logique : Claude écrit types, signatures et tests ; le développeur écrit le corps des fonctions | Apprentissage de la logique, guidé par les tests |
| 07/12/2026 | Séparation `src/logic/` (TypeScript pur) / `src/ui/` | Rendre la logique testable et permettre d'ajouter un framework UI (ex. Svelte) plus tard sans la réécrire |
| 07/12/2026 | Nombres à plusieurs chiffres commençant par 0 (ex. « 05 ») refusés ; « 0 » seul accepté | Choix du développeur : écriture naturelle des nombres |
| 07/12/2026 | Bouton « Rejouer » visible dès le début, qui régénère une partie ; pas de score ni de chronomètre pour le MVP | Choix du développeur ; score/chrono envisagés plus tard (Phase x) |
| 07/12/2026 | Pas d'affichage de l'expression tracée, seulement son résultat | Choix du développeur, conforme aux mockups |
| 08/12/2026 | Le nombre cible peut être négatif ou fractionnaire (toute expression valide peut servir de chemin secret) ; il est affiché comme le résultat | Choix du développeur |
| 08/12/2026 | Une expression peut commencer par un signe « - » (nombre négatif), uniquement en tête : « -3X2+1 » vaut -5, « 3X-4 » reste invalide | Choix du développeur |
| 08/12/2026 | Chemin secret construit case par case avec des règles (isAllowedNext) et retour arrière (backtracking), au lieu de chemins tirés au hasard puis testés | Chaque chemin complet est valide par construction ; fiable même pour des chemins longs, et renvoie null avec certitude s'il n'existe aucun chemin |
| 08/12/2026 | Toutes les valeurs (cible et résultat) sont des fractions irréductibles exactes (`src/logic/fraction.ts`), affichées en fraction superposée (entier tel quel) ; comparaison exacte, sans tolérance. `number` gardé pour num/den (pas de `bigint`) | Corrige le bug n° 1 (cible arrondie « 0 » ≠ 3:756) ; pas d'arrondi ni d'erreur de calcul des décimaux. Les dépassements de 2⁵³ ne concernent que des expressions très longues, qui ne peuvent pas égaler la cible |
| 11/12/2026 | Chemin secret : nombres de 2 chiffres au plus, 1 à 4 opérateurs (le « - » initial est un signe, il ne compte pas) | Une simulation montrait des cibles souvent énormes (médiane de plusieurs centaines) faites d'un seul long nombre, peu adaptées au calcul mental |
| 11/12/2026 | Cible acceptée seulement si : -100 ≤ numérateur ≤ 100 (donc aussi -100 ≤ cible ≤ 100), dénominateur ≤ 10, et non triviale (pas atteignable avec un chemin de 1 ou 2 cases comme « 7 », « 72 », « -4 ») — `src/logic/target.ts`, vérifié à la fin de `extendPath` | 7 à 31 % des parties étaient gagnables en touchant 1 ou 2 cases ; les fractions comme 1/252 étaient injouables |
| 11/12/2026 | Longueur du chemin secret tirée au hasard entre 3 et min(12, taille² - 1) : 3 à 8 en 3×3, 3 à 12 en 4×4 et 5×5. Proportion de chiffres : 0,6 | Au-delà de 12 cases, la génération peut prendre plusieurs secondes ou échouer ; un chemin qui remplit toute la grille est trop contraint |
| 11/12/2026 | Claude peut désormais écrire aussi le corps des fonctions de la logique du jeu (remplace la décision du 07/12/2026 sur la répartition du code) | Choix du développeur |
| 11/12/2026 | Bug n° 2 : la grille contient au moins ⌈longueur / 2⌉ chiffres (paramètre `minDigits` de `generateGrid`) — option B | Condition nécessaire pour qu'un chemin secret de cette longueur existe |
