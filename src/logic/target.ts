import type { Grid } from './types';
import { equals, type Fraction } from './fraction';
import { evaluate } from './expression';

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
  for(let i=0; i<grid.length; ++i) {
    for(let j=0; j<grid.length;++j) {
      const value = evaluate(grid[i][j]);   
      if (value !== null && equals(value, target)) {
        return true;
      }

      // Expressions de deux cases : la case (i, j) suivie d'une de ses voisines (i2, j2)
      for(let i2=i-1; i2<=i+1; ++i2) {
        for(let j2=j-1; j2<=j+1; ++j2) {
          const isSelf = i2===i && j2===j;
          const isInside = i2>=0 && j2>=0 && i2<grid.length && j2<grid.length;
          if(isSelf || !isInside) continue;

          const value2 = evaluate(grid[i][j] + grid[i2][j2]);
          if (value2 !== null && equals(value2, target)) {
            return true;
          }
        }
      }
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
