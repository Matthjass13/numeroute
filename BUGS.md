# Bugs connus

## 1. Nombre cible arrondi : l'ovale n'affiche pas la vraie cible

**Statut** : ouvert — découvert le 08/12/2026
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

### Correction envisagée (option A, à valider)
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
- **D** Afficher les valeurs décimales sous forme de fraction irréductibles ?
