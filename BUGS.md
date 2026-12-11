# Bugs connus

## 1. Nombre cible arrondi : l'ovale n'affiche pas la vraie cible

**Statut** : résolu le 08/12/2026 (option D) — découvert le 08/12/2026
**Capture** : `tests/errors/erreur1.png`

### Symptôme
L'ovale affiche « 0 ». Le joueur trace `0X8`, qui vaut exactement 0, et le résultat
s'affiche « 0 »… mais en rouge : la cible n'est pas atteinte.

### Cause
Le chemin secret peut donner une valeur avec beaucoup de décimales, par exemple
`3:756 ≈ 0,00397` (chemin 3 → : → 7 → 5 → 6, présent dans la grille de la capture).
`formatNumber` (`src/ui/game.ts`) arrondit l'affichage à 2 décimales et montre « 0 »,
mais `isTargetReached` compare avec la valeur exacte : 0 ≠ 0,00397.
Même chose pour une cible négative comme `-3:756`, affichée « 0 » elle aussi.

Le cas `1:3` affiché « 0,33 » (voir `QuestionsOuvertes.md`) est le même problème, en moins visible.

### Option A (écartée au profit de D)
N'accepter comme chemin secret que les expressions dont la valeur a **au plus 2 décimales**,
pour que l'ovale affiche toujours la valeur exacte :
1. Nouvelle fonction `isDisplayableTarget(value: number): boolean` dans `src/logic/` :
   comparer `value` et `Math.round(value * 100) / 100`, avec une petite tolérance
   (comme `isTargetReached`) à cause des erreurs d'arrondi des décimaux.
2. Faire la vérification **dans `extendPath`** (cas d'arrêt : `length` cases **et** cible affichable),
   et non dans `pickSecretPath` : le backtracking essaie alors d'autres chemins au lieu d'échouer.
3. Tests : `3.5`, `0.25`, `-7` acceptés ; `1/3`, `3/756` refusés ; une grille dont la seule
   expression valide est du type `1:3` → `pickSecretPath` renvoie `null`.
4. Ajouter la règle dans `Decisions.md` et retirer la question ouverte sur `0,33`.

### Alternatives écartées pour l'instant
- **B.** Comparer le résultat du joueur avec la valeur *affichée* : plus simple, mais
  mathématiquement faux (`1:3` et `33:100` seraient égaux).
- **C.** Afficher plus de décimales ou « ≈ » : plus honnête, mais une cible « ≈ 0,004 » reste injouable.
- **D.** Afficher les valeurs décimales sous forme de fraction irréductible → **retenue**, voir ci-dessous.

### Correction retenue (option D)
Toutes les valeurs deviennent des **fractions irréductibles exactes** : plus aucun nombre décimal.
1. `src/logic/fraction.ts` : type `Fraction { num, den }` (den > 0, irréductible, zéro = 0/1)
   et `gcd`, `makeFraction`, `fromInteger`, `add`, `subtract`, `multiply`, `divide`, `equals`
   (tests : `tests/fraction.test.ts`).
2. `evaluate` renvoie `Fraction | null` ; `isTargetReached` compare exactement avec `equals` (plus de tolérance).
3. UI : entier affiché tel quel, sinon fraction superposée (numérateur / barre / dénominateur), signe devant.

Implémentée et testée (69 tests au vert).

## 2. « Impossible de générer une grille avec un chemin secret » sur une grille 3×3 avec un chemin de 9

**Statut** : résolu le 11/12/2026 (option B) — découvert le 08/12/2026

### Symptôme
Avec `GRID_SIZE = 3` et `SECRET_LENGTH = 9` dans `src/ui/game.ts`, le jeu affiche toujours
« Logique du jeu : Impossible de générer une grille avec un chemin secret. »

### Cause
Ce n'est pas le backtracking qui est en faute : il prouve correctement qu'aucun chemin n'existe.
Le problème est la **composition de la grille** :
- `generateGrid` place `Math.floor(0.5 × 9) = 4` chiffres et donc **5 opérateurs** ;
- un chemin de 9 cases sur une grille de 9 cases utilise **toutes** les cases, donc ces 5 opérateurs ;
- or une expression valide ne peut pas avoir plus d'opérateurs que de chiffres : deux opérateurs ne
  se suivent jamais et l'expression finit par un chiffre. Le meilleur cas est `-1+2X3:4`
  (4 opérateurs, 4 chiffres, 8 cases).

Aucune grille générée ne peut donc convenir : mesuré sur 500 grilles, 0 avec un chemin de 9.
Les 50 essais de `createGame` échouent tous.
Avec 5 chiffres (proportion ≥ 0,56) : 272/500 ; avec 6 chiffres (0,7) : 430/500.

Règle générale : un chemin de `length` cases contient au plus `⌊length / 2⌋` opérateurs,
donc il faut que la grille contienne au moins `⌈length / 2⌉` chiffres. Ce n'est pas suffisant
(il faut aussi que les cases soient bien placées), mais c'est nécessaire.

### Correction retenue (option B)
`generateGrid` reçoit un paramètre `minDigits` ; `createGame` (`src/ui/game.ts`) passe
`Math.ceil(longueur / 2)`. De plus, la longueur est désormais tirée entre 3 et min(12, taille² - 1) :
un chemin ne remplit donc plus jamais toute la grille (effet proche de l'option C).
Mesuré sur 300 parties par taille (3×3, 4×4, 5×5) : 0 échec, environ 1 grille générée par partie.

### Corrections possibles (pour mémoire)
- **A.** Arrondir le nombre de chiffres au-dessus (`Math.ceil` au lieu de `Math.floor`) dans `generateGrid` :
  règle le cas 3×3 / 9 (5 chiffres), mais une grille pleine reste difficile.
- **B.** Garantir au moins `⌈length / 2⌉` chiffres dans la grille (paramètre de `generateGrid`).
- **C.** Interdire (ou plafonner) un `SECRET_LENGTH` égal à `size²` : chemin « hamiltonien », très contraint.
- **D.** Message d'erreur plus clair dans l'UI (l'erreur vient des paramètres, pas d'un bug de logique).
À traiter avec les ajustements de jouabilité (proportion chiffres/opérateurs, longueur du chemin).
