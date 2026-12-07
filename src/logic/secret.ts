import type { Grid, Path, RandomFn } from './types';
import { todo } from './todo';

/**
 * Choisit au hasard dans la grille un chemin secret de `length` cases tel que :
 * - chaque case est voisine de la précédente et aucune case n'est utilisée deux fois ;
 * - son expression est valide et vaut un entier strictement positif (ce sera le nombre cible).
 *
 * Renvoie null si aucun chemin convenable n'est trouvé (après un nombre d'essais raisonnable).
 * Utilise `random` plutôt que Math.random, comme generateGrid.
 */
export function pickSecretPath(grid: Grid, length: number, random: RandomFn = Math.random): Path | null {
  return todo(grid, length, random);
}
