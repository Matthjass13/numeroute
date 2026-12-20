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

```
src/
  logic/          # Logique du jeu en TypeScript pur, sans DOM (testée dans tests/)
    types.ts      #   types partagés (Grid, Position, Path…), isDigit / isOperator / isPower / isWall / isEmpty
    config.ts     #   réglages d'une partie (GameConfig, DEFAULT_CONFIG) : base des niveaux de difficulté
    path.ts       #   accès à la grille (cellAt, neighbours…), voisinage et chemins
    expression.ts #   évaluation des expressions (tokenize, analyseur récursif, OPERATOR_TABLE)
    fraction.ts   #   fractions irréductibles exactes (toutes les valeurs du jeu)
    grid.ts       #   génération de la grille
    secret.ts     #   choix du chemin secret : règles NEXT_RULES et SECRET_CHECKS, backtracking
    target.ts     #   critères d'une bonne cible (bornes, fraction simple, non triviale)
    puzzle.ts     #   création d'une énigme (grille + chemin secret + cible) selon un GameConfig
    game.ts       #   état d'une partie et actions du joueur (tracer, gagner, indice, abandon)
    hints.ts      #   liste des indices HINTS (texte + cases marquées)
    settings.ts   #   paramètres du joueur, niveaux LEVELS, levelOf, settingsToConfig, parseSettings
    random.ts     #   générateur reproductible seededRandom, graine hashSeed (défi du jour, tests)
    daily.ts      #   défi du jour : dailyChallenge(date), niveau du jour, enregistrement DailyRecord, shareText
    tetris.ts     #   mode Tetris : manches à la suite, cases effacées puis chute (applyGravity), score
  ui/             # Affichage, écrans, styles et gestion du toucher
    screens.ts    #   navigation entre écrans (type Screen, adresse #menu / #jeu), sans framework
    menu.ts       #   menu principal
    settings.ts   #   écran Paramètres, loadSettings (localStorage)
    game.ts       #   écran de jeu : DOM, toucher / souris, minuteurs (appelle logic/game.ts), selon un GameMode
    daily.ts      #   écran du défi du jour (#defi) : GameMode du défi, localStorage
    tetris.ts     #   écran du mode Tetris (#tetris) : GameMode à plusieurs manches (next)
    trace.ts      #   tracé SVG du chemin
    geometry.ts   #   géométrie affichée (centres des cases carrées ou hexagonales, contour d'un hexagone)
    format.ts     #   affichage des valeurs (fractions) et des expressions
    style.css
  main.ts         # Point d'entrée
tests/            # Tests Vitest (*.test.ts, principalement sur src/logic)
index.html
vite.config.ts    # Config Vite + Vitest (base '/numeroute/' pour GitHub Pages)
tsconfig.json     # TypeScript en mode strict
```

La logique (`src/logic/`) ne doit pas dépendre du DOM, pour rester testable et réutilisable
si un framework UI (ex. Svelte) est ajouté plus tard.

## Sources
- Mockups : `mockups/`
- Decisions prises : `Decisions.md`
- Questions ouvertes : `QuestionsOuvertes.md`
- Bugs connus : `BUGS.md`

## Commandes essentielles

Prérequis : Node.js (LTS), puis `npm install` après un clone.
- `npm run dev` : serveur de développement, page sur http://localhost:5173/numeroute/
  (`npm run dev -- --host` pour tester sur téléphone via le Wi-Fi)
- `npm test` : lancer les tests Vitest une fois (`npm run test:watch` pour les relancer à chaque modification)
- `npm run build` : vérifier les types (tsc) et générer le site statique dans `dist/`
- `npm run preview` : servir localement le contenu de `dist/`

## Règles
### Travail
- Lire PLAN.md avant de commencer une tâche et le mettre à jour à la fin, ainis que les autres sources.
- Demander confirmation avant les grosses décisions
- Faire des changements petits et ciblés, sans refactoring non demandé
- PLAN.md est un document mouvant : il contient une structure initiale, mais il ne faut pas hésiter à la modifier selon la direction que prend le projet.
### Code
- Commits au format Conventional Commits (`feat:`, `fix:`, `chore:`)
- Je crée moi-même les nouvelles branches au fur et à mesure.
- Tout push sur `main` déclenche le déploiement sur GitHub Pages (https://matthjass13.github.io/numeroute/)

## Où modifier quoi
- **Réglage, niveau de difficulté** : `GameConfig` dans `src/logic/config.ts` (réglages par défaut).
  Niveaux et réglages proposés au joueur : `LEVELS`, `Settings`, `SETTING_RANGES` et `settingsToConfig` (`logic/settings.ts`) ;
  un nouveau réglage à l'écran = un champ dans `Settings` (+ `parseSettings`) et dans le formulaire de `ui/settings.ts`.
- **Opérateur binaire** : `OPERATORS` (`types.ts`) + une entrée dans `OPERATOR_TABLE` (`expression.ts`).
  Puissances (² ³) : `POWERS`, `POWER_EXPONENT`, `POWER_MAX_BASE_DIGITS` (`types.ts`),
  calculées par l'analyseur (`Parser.parseFactor`), nombre par grille = `powers` dans `GridConfig`.
  Parenthèses : `OPEN_PAREN` / `CLOSE_PAREN` (`types.ts`), analyseur dans `expression.ts`, `parentheses` dans `GridConfig`,
  `maxParenDepth` dans `SecretConfig`.
- **Contrainte sur le chemin secret** : une fonction dans `NEXT_RULES` (case par case) ou `SECRET_CHECKS`
  (chemin complet), dans `secret.ts`.
- **Indice** : une entrée dans `HINTS` (`hints.ts`) avec son réglage `setting` (un champ de `HintConfig`, `config.ts`) ;
  les indices d'une partie = `hintsFor(config.hints)`, passés à `newGame`. Réglage à l'écran : `zoneHint` / `startEndHint` dans `Settings`.
  La longueur de la solution n'est pas un indice : toujours affichée sous la cible (`ui/game.ts`).
  Une nouvelle marque de case = un `CellMark` + la classe CSS `hint-<marque>`.
- **Forme de la grille, cases spéciales** (murs, hexagones) : passer par `path.ts` (`cellAt`, `isInside`, `isOpen`, `neighbours`,
  `allPositions`, `openPositions`), seul endroit qui sait comment la grille est faite ; le type `Cell` est dans `types.ts`.
  Murs : `WALL` / `isWall` (`types.ts`), nombre réglé par `walls` dans `GridConfig` (par défaut la taille), classe CSS `wall`.
  Hexagones : `GridShape` (`types.ts`), `shape` dans `GridConfig` et dans `Puzzle` ; voisinage dans `areAdjacent`
  (colonnes impaires décalées vers le bas, 6 voisines) ; affichage par `ui/geometry.ts` (cases placées, contours SVG,
  case sous le doigt = centre le plus proche) ; réglage `hexagons` dans `Settings`.
- **Nouvel écran** : une fonction `Screen` (remplit `root`, renvoie son nettoyage : minuteurs…) dans `src/ui/`,
  son nom dans `ScreenName` (`screens.ts`), son entrée dans `main.ts`, un bouton dans `.menu-buttons` (`menu.ts`).
- **Mode de jeu, score** : actions du joueur dans `logic/game.ts` (chronomètre : `startedAt`, `endedAt`, `elapsedMs`) ;
  `createPuzzle(config, random)` pour une énigme reproductible (même graine → même énigme, `seededRandom` de `random.ts`).
  Un mode qui garde l'écran de jeu = un `GameMode` (`ui/game.ts` : création de la partie, titre, « Rejouer », chronomètre,
  fin de partie, partage) passé à `mountGameScreen`, comme `ui/daily.ts`.
- **Mode Tetris** : règles dans `logic/tetris.ts` (`nextRound` : score, cases effacées, chute, manche suivante) ;
  cible dans une grille trouée : `puzzleOnGrid` (`puzzle.ts`) ; case vide : `EMPTY` / `isEmpty` (`types.ts`), classe CSS `empty`.
  Un mode à plusieurs manches donne `next` dans son `GameMode` (fondu : `FADE_MS`, `.cell.vanishing`).
- **Défi du jour** : réglages dans `logic/daily.ts` (`DAILY_LEVELS` par jour de la semaine, `DAILY_WALLS`, numéro 1 = `DAILY_EPOCH`).
  Toute modification de la génération change les défis : mettre à jour le test « empreinte » de `tests/daily.test.ts`.

## Points d'attention connus