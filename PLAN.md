# Plan de développement — Numéroute

**Date de dernière mise à jour** : 20/12/2026
**Phase / tâche actuelle** : Phases Q (défi du jour) et T (mode Tetris) faites, à tester sur téléphone ; date du défi n° 1 (`DAILY_EPOCH`) à fixer au jour de la mise en ligne

## Objectif
Créer un jeu dans lequel le joueur doit trouver dans une grille une expression qui soit égale au nombre affiché.

## Périmètre

## Phases

Ordre conseillé : J (+ bug n° 2) → N → E → puis F, T, G, P selon les envies.
Factoriser (N) avant d'ajouter des écrans et des modes (E, T) coûte moins cher qu'après.

### Phase 1 — Fondations ✅
- [x] Complétion du CLAUDE.md et PLAN.md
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

### Phase J — Amélioration de la jouabilité ✅
- [x] Déterminer une proportion judicieuse pour les chiffres et les opérateurs : 0,6, et au moins ⌈longueur/2⌉ chiffres (bug n° 2)
- [x] Déterminer une longueur de chemin secret adéquate (voir `Decisions.md`, 11/12/2026) :
  - [x] nombres de 2 chiffres au plus, 1 à 4 opérateurs (`isAllowedNext`, `isAcceptableSecret`)
  - [x] cible de numérateur entre -100 et 100, dénominateur ≤ 10, non triviale (`target.ts`)
- [x] Ajout d'un bouton pour afficher des indices (bouton « Indice (n) » à côté de « Rejouer », textes sous la grille) :
  - [x] (avant ça, faire en sorte que la longueur soit générée aléatoirement dans un intervalle raisonnable : `pickSecretLength`, 3 à 8 ; d'abord 3 à 12, ramené à 8 le 12/12/2026)
  - [x] Premier indice = première case de la solution affichée en couleur
  - [x] Deuxième indice = dernière case de la solution affichée en couleur
  - [x] Troisième indice = longueur de la solution
- [x] Remplacer l'effet des cases colorées par cet autre effet : tracé des traits qui relient les nombres dans le chemin (cf affichage du boggle netflix). Un tracé en ligne droite qui relie les centres des cases convient. Pour l'affichage des indices 1 et 2, colorer les cases au lieu des bordures.
  (calque SVG posé sur la grille, `drawTrace` dans `game.ts` : réutilisable pour animer la solution ; trait vert quand la cible est atteinte)
- [x] Bouton « Voir la solution » quand le joueur abandonne : animation du chemin secret case par case
  (bouton « Solution » ; une case toutes les 350 ms, puis l'expression écrite sous la grille ; partie terminée, indices désactivés)

### Phase D — Débogage ✅
- [x] Résoudre les bugs dans BUGS.md.
  - [x] Bug n° 1 (option D, valeurs en fractions exactes) :
    - [x] `fraction.ts` : `gcd`, `makeFraction`, `fromInteger`, `add`, `subtract`, `multiply`, `divide`, `equals` (tests `fraction.test.ts`)
    - [x] `expression.ts` : adapter `evaluate`, `applyOperator`, `isTargetReached` aux fractions (tests `expression.test.ts`)
  - [x] Bug n° 2 (grille 3×3 + chemin de 9 : trop d'opérateurs pour une expression valide) — option B (`minDigits` dans `generateGrid`)

### Phase N — Nettoyage et factorisation du code ✅
But : faciliter l'ajout d'opérateurs, de cases spéciales, de niveaux de difficulté, de contraintes
sur le chemin secret et d'indices. Chaque étape ne change pas le comportement du jeu (tests au vert).
- [x] N1. Fonctions de base sur la grille (`path.ts` : `samePosition`, `isInside`, `cellAt`, `allPositions`, `neighbours` ;
  `types.ts` : `isDigit`, `isOperator`), doublons supprimés dans `secret.ts`, `target.ts`, `game.ts` ; `todo.ts` supprimé
- [x] N2. Configuration : `logic/config.ts` (`GameConfig` = `grid` + `secret` + `target`, et `DEFAULT_CONFIG`) regroupant tous les réglages
  (taille, proportion de chiffres, opérateurs de la grille, longueurs, limites de la cible) ; `generateGrid` reçoit un objet d'options ;
  les fonctions de `secret.ts` et `isAcceptableTarget` reçoivent `config` en dernier paramètre (facultatif)
- [x] N3. Création de partie dans la logique : `createGame` → `logic/puzzle.ts` (`createPuzzle(config, random)` → `Puzzle` : grille, cible, chemin secret), testée
- [x] N4. Règles du chemin secret : `isAllowedNext` et `isAcceptableSecret` découpées en listes de règles nommées
  (`NEXT_RULES`, `SECRET_CHECKS` dans `secret.ts`) : ajouter une contrainte = écrire une fonction et l'ajouter à la liste
- [x] N5. Opérateurs : `tokenize` + table des opérateurs `OPERATOR_TABLE` (priorité, calcul) ; `evaluate` garde sa signature ;
  `formatExpression` (UI) utilise `isOperator`
  (le vrai parseur pour parenthèses / factorielle / puissance viendra avec la Phase F)
- [x] N6. UI et état de la partie :
  - [x] état de la partie dans la logique, testé : `logic/game.ts` (`newGame`, `startPath`, `visitCell`, `finishPath`,
    `showNextHint`, `giveUp`, `revealNextCell`…, statut `playing` / `won` / `revealed`)
  - [x] `ui/trace.ts` (tracé SVG), `ui/format.ts` (`showValue`, `formatExpression`) ; `ui/game.ts` ne garde que DOM, toucher et minuteurs
  - [x] indices décrits par une liste `HINTS` (`logic/hints.ts` : texte + cases marquées) : ajouter / retirer un indice = une entrée
- [x] N7. Mise à jour des docs (PLAN, Decisions, architecture et « Où modifier quoi » dans CLAUDE.md)
- [x] Après N6 : nouvel indice « rectangle » — croix rouge sur les cases en dehors du plus petit rectangle
  contenant le chemin secret (`rectangleHint`, donné en premier ; `boundingRectangle` dans `path.ts`)
- [x] (14/12/2026) Ordre des indices : longueur (affichée d'office, `FREE_HINTS`), zone, départ, arrivée ; multiplication notée « x »

### Phase E — Autres écrans ✅
- [x] Décider s'il faut ajouter un framework UI (Svelte/React) pour gérer les écrans
  (non : routeur maison `ui/screens.ts`, voir `Decisions.md` du 19/12/2026)
- [x] Écrans envisagés :
  - [x] Menu principal (choix du mode). Il contiendrait des boutons vers les autres pages
    (`ui/menu.ts` : « Jouer », « Paramètres », niveau courant affiché ; bouton « Menu » sur les autres écrans)
  - [x] Mode normal (MVP actuel, génération d'une partie aléatoire correspondant aux paramètres définis)
    (écran `#jeu`, énigme créée avec `settingsToConfig(loadSettings())`)
  - [x] Paramètres (`ui/settings.ts`, logique dans `logic/settings.ts`, enregistrés dans `localStorage`).
    Possibilité de gérer chaque paramètre manuellement, ou alors de définir un niveau de difficulté qui changerait automatiquement les paramètres :
    - [x] Niveaux de difficulté (`LEVELS`), qui fixent opérateurs, type de cibles, puissances et parenthèses
      (chaque niveau ajoute un opérateur : + - et cibles entières positives, x et cibles négatives, : et fractions) :
      - débutant : + et - seulement, cibles entières positives (0 compris), ni puissances ni parenthèses ;
      - intermédiaire : + - x, cibles entières (négatives permises), parenthèses, pas de puissances ;
      - avancé : tout, fractions et négatifs, puissances et parenthèses (le jeu d'avant, niveau par défaut).
      Puissances et parenthèses : cases à cocher (cochées : 2 puissances, 1 paire, comme `DEFAULT_CONFIG`).
      Murs (0 à 8) indépendants du niveau. Le niveau n'est pas enregistré :
      il est retrouvé à partir des réglages (`levelOf`), « Personnalisé » si aucun ne correspond.
      Cibles : `negatives` (nouveau) et `maxDenominator` = 1 pour les cibles entières, dans `TargetConfig`.
    - [x] Longueur du chemin secret et indices selon le niveau :
      - la longueur de la solution n'est plus un indice : toujours affichée sous la cible (« Chemin de 7 cases ») ;
      - réglages du niveau : longueur min / max (listes 3 à 9, min ≤ max gardé par `setCount`),
        « Indice de départ et d'arrivée », « Indice de zone » (`HintConfig`, `hintsFor`) ;
      - débutant 3 à 5 cases, les deux indices ; intermédiaire 5 à 7, départ et arrivée ; avancé 7 à 9, aucun
        (bouton « Indice » caché quand aucun indice n'est proposé).
  - [x] Prévoir de la place pour de futurs boutons (cf phases T et Q) : `.menu-buttons` dans `ui/menu.ts`
- [x] Cases hexagonales au lieu de carrées : case « Cases hexagonales » dans « Autres réglages » (indépendante du niveau, décochée par défaut)
  - [x] Grille toujours 5 × 5 ; hexagones à côté plat en haut, colonnes 2 et 4 décalées d'une demi-case vers le bas
    (symétrie par rapport à l'axe vertical) ; 6 voisines (`GridShape`, `areAdjacent` / `neighbours` / `canExtendPath` dans `path.ts`)
  - [x] Forme dans `GridConfig.shape` et `Puzzle.shape` ; `secret.ts`, `target.ts` (cibles triviales) et `game.ts` suivent la forme
  - [x] Affichage : `ui/geometry.ts` (centres des cases), cases découpées en hexagone (`clip-path`), contours en SVG,
    tracé par les centres, case sous le doigt = centre le plus proche (85 % de la demi-hauteur)
  - [x] Mesuré : aucun échec de génération en hexagonal (300 énigmes par niveau), moins de 1 ms en moyenne
  - Indice « zone » gardé tel quel (bande de lignes × colonnes, un peu en escalier avec les hexagones)


### Phase F — Autres fonctionnalités
- [x] Implémentation d'autres opérateurs que les 4 opérateurs usuels
  (`OPERATORS` + `OPERATOR_TABLE`)
  - [x] Parenthèses : cases « ( » / « ) », analyseur récursif dans `expression.ts` (imbrication, puissance d'un groupe,
    signe après « ( » permis ; multiplication sous-entendue refusée) ; chemin secret : un seul niveau, groupe avec opérateur,
    parenthèses utiles (`usefulParentheses`) ; `parentheses` paires par grille (1 par défaut), à la place d'opérateurs
    - [x] Plus fréquentes dans les solutions : `pickPreferredSecret` (`puzzle.ts`) cherche d'abord un chemin avec parenthèses
      (`requireParentheses`) ; environ 7 % des énigmes en 4 × 4, 11 % en 5 × 5 (contre 5 % et 1,5 %), jamais en 3 × 3
    - [x] Solution : pas de nombre 0 (« 7+0 », « 3x0 ») ni de « -( » (`noZeroNumber`, `openParenPlacement`)
  - [x] ~~Factorielle (à limiter aux petits nombres)~~ — abandonnée (14/12/2026)
  - [x] Puissance : seulement carré et cube, cases « ² » / « ³ » (petit 2 ou 3 en haut à droite)
    (`POWERS` dans `types.ts`, calcul dans `tokenize`, règles `powerAfterNumber` / `operatorAfterPower`,
    nombre par grille = `powers` dans `GridConfig`, 2 par défaut, à la place de chiffres ;
    chemin secret : base ≥ 2 et carré ≤ 20², `minPowerBase` / `maxSquareBase` dans `SecretConfig`, règle `reasonablePowerBase`)
  - [x] ~~Pourcentage (50+10% = 50.1)~~ — abandonné (14/12/2026)
- [x] Ajout de cases spéciales (type `Cell`, fonctions de `path.ts`) :
  - [x] Mur : des cases à remplir en noir : pas utilisables.
    Permettrait simplement de varier les affichage : on pourrait ainsi avoir des grilles trouées comme aux mots croisés
    (`WALL` / `isWall` dans `types.ts` ; `isOpen`, `openPositions` et `neighbours` sans murs dans `path.ts` ;
    nombre de murs = `walls` dans `GridConfig`, par défaut la taille de la grille ; placés au hasard par `generateGrid`)
- [ ] Ajout d'un chronomètre ou d'un minuteur
- [ ] Ajout de gestion du score : chaque case utilisée rapporte un point
  - [ ] Bonus : chemin utilisant les 4 opérateurs, chemin plus long que la solution secrète…
- [ ] Après avoir fait quelques parties, génération d'un historique avec l'expression trouvée et le résultat à viser

### Phase T — Mode Tetris ✅
- [x] Quand le joueur trouve une solution, les cases sélectionnées disparaissent.
  Les cases au dessus tombent et le joueur doit trouver la prochaine valeur dans le tableau partiel.
  - [x] Case vide `EMPTY` / `isEmpty` (`types.ts`), refusée par `isOpen` (`path.ts`) : trous en haut des colonnes, pas de nouvelles cases
  - [x] `logic/tetris.ts` : `removeCells`, `applyGravity`, `clearedPath` (chemin du joueur, ou solution après abandon),
    `newTetris` (grille pleine, sans murs, réglages du joueur), `nextRound` (score, chute, cible suivante ou fin)
  - [x] `puzzleOnGrid` (`puzzle.ts`) : cible dans une grille trouée ; longueurs du niveau, puis plus courtes jusqu'à 3 ; null = fin de partie
  - [x] Score : cibles trouvées et cases effacées par le joueur (la solution demandée ne rapporte rien), affiché en titre
  - [x] Écran de jeu : `GameMode.next` (manches à la suite), fondu des cases effacées (`.cell.vanishing`), écran de fin
- [x] Ajouter un bouton sur l'écran principal qui mène vers ce mode de jeu (« Mode Tetris », écran `#tetris`, `ui/tetris.ts`)
- Pour plus tard :
  - [ ] Chute animée case par case (Phase G)
  - [ ] Meilleur score enregistré dans `localStorage`, affiché dans le menu

### Phase Q — Défi Quotidien (anciennement « Phase D — Mode défi du jour »)
- [x] Même grille pour tout le monde chaque jour (`logic/daily.ts`, `dailyChallenge(date)`) :
  - [x] générateur initialisé avec la date locale (`seededRandom` déplacé dans `logic/random.ts`, graine `hashSeed` de « numeroute-AAAA-MM-JJ »),
    changement de défi à minuit heure locale ; numéro du défi compté depuis `DAILY_EPOCH` (n° 1)
  - [x] niveau selon le jour (`DAILY_LEVELS`) : débutant lundi et mardi, intermédiaire mercredi et jeudi, avancé du vendredi au dimanche ;
    cases carrées ou hexagonales tirées au sort chaque jour ; 5 murs ; aucun indice ; paramètres du joueur ignorés
  - [x] test « empreinte » des 3 premiers défis (`tests/daily.test.ts`) : signale qu'une modification de la génération change les défis
- [x] Chronomètre dans l'état de la partie (`startedAt`, `endedAt`, `elapsedMs` dans `logic/game.ts`), affiché dans le défi
- [x] Écran `#defi` (`ui/daily.ts`) : l'écran de jeu paramétré par un `GameMode` (`ui/game.ts`), sans « Rejouer »
- [x] Partie du jour enregistrée dans `localStorage` dès son début (`DailyRecord`) : un rechargement garde le chronomètre,
  une partie finie s'affiche telle quelle (on ne joue le défi qu'une fois)
- [x] Résultat partageable façon Wordle (`shareText` : « Numéroute #12 (Débutant) — trouvé en 1 min 20 s » + lien) :
  bouton « Partager » en fin de partie (feuille de partage du téléphone, sinon presse-papier)
- [x] Bouton « Défi du jour » sur l'écran principal (« ✓ » une fois le défi du jour terminé)
- [ ] Le jour de la mise en ligne sur `main` : mettre cette date dans `DAILY_EPOCH` (`logic/daily.ts`) et le test de `dayNumber`
- Pour plus tard :
  - [ ] Archive des défis passés (rejouer le défi d'un jour précédent : `dailyChallenge(date)` le permet déjà)
  - [ ] Statistiques (défis joués, réussis, série de jours consécutifs, temps moyen), à garder dans `localStorage`

### Phase G — Amélioration des graphismes
- [ ] Rendre le jeu un peu moins basique visuellement
  - [ ] Ajouter un peu de couleur
  - [ ] Augmenter la taille de police des caractères dans les cases
- [ ] Ajouter de petites animations comme par exemple en cas de chemin trouvé.
- [ ] Accessibilité daltonisme : ne pas reposer que sur rouge / vert (ajouter ✓ / ✗ ou une icône)

### Phase P — Confort mobile
- [ ] PWA : installable sur l'écran d'accueil, plein écran, et ouvrable hors ligne même après fermeture de l'onglet (service worker)
- [ ] Dans les écrans de jeu, faire en sorte que tout soit visible sans avoir à scroller

- [ ] Vibration à la victoire (`navigator.vibrate`, Android uniquement)

### Phase M — Maintenance 
- [ ] Implémentation de correctifs suite au retour des joueurs
