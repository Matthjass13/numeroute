import type { Grid } from './types';
import { equals, type Fraction } from './fraction';
import { evaluate } from './expression';
import { allPositions, cellAt, neighbours } from './path';

/**
 * Le numérateur de la cible doit être compris entre -TARGET_LIMIT et TARGET_LIMIT (bornes comprises).
 * Pour un entier, c'est la cible elle-même ; pour une fraction, ça évite les « 273/8 ».
 */
export const TARGET_LIMIT = 100;

/** Une cible fractionnaire doit avoir un dénominateur ≤ MAX_TARGET_DENOMINATOR (« fraction pas trop compliquée »). */
export const MAX_TARGET_DENOMINATOR = 10;

/**
 * Vrai si `target` peut être obtenue avec un chemin de 1 ou 2 cases de la grille :
 * - un seul chiffre (« 7 ») ;
 * - deux chiffres voisins formant un nombre (« 72 » ; « 05 » est invalide) ;
 * - un « - » voisin d'un chiffre (« -4 »).
 * Une telle cible est « triviale » : le joueur la trouverait sans calculer.
 *
 * Idée : pour chaque case, tester l'expression d'une case, puis celle de deux cases
 * avec chacune de ses voisines (evaluate de './expression', equals de './fraction').
 */
export function isTrivialTarget(grid: Grid, target: Fraction): boolean {
  const reaches = (expression: string) => {
    const value = evaluate(expression);
    return value !== null && equals(value, target);
  };

  for (const pos of allPositions(grid)) {
    const first = cellAt(grid, pos);
    if (reaches(first)) return true;
    // Expressions de deux cases : la case pos suivie d'une de ses voisines
    for (const next of neighbours(grid, pos)) {
      if (reaches(first + cellAt(grid, next))) return true;
    }
  }
  return false;
}

/**
 * Vrai si `target` est une bonne cible pour la grille :
 * - -TARGET_LIMIT ≤ numérateur ≤ TARGET_LIMIT (donc aussi -100 ≤ target ≤ 100) ;
 * - dénominateur ≤ MAX_TARGET_DENOMINATOR (les entiers ont den = 1) ;
 * - pas triviale (isTrivialTarget).
 */
export function isAcceptableTarget(grid: Grid, target: Fraction): boolean {
  if(Math.abs(target.num) > TARGET_LIMIT) return false;
  if(target.den > MAX_TARGET_DENOMINATOR) return false;
  return !isTrivialTarget(grid, target);
}
