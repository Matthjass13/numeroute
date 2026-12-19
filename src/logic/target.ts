import type { Grid, GridShape } from './types';
import { equals, type Fraction } from './fraction';
import { evaluate } from './expression';
import { cellAt, neighbours, openPositions } from './path';
import { DEFAULT_CONFIG, type TargetConfig } from './config';

/**
 * Vrai si `target` peut être obtenue avec un chemin de 1 ou 2 cases de la grille :
 * - un seul chiffre (« 7 ») ;
 * - deux chiffres voisins formant un nombre (« 72 » ; « 05 » est invalide) ;
 * - un « - » voisin d'un chiffre (« -4 »).
 * Une telle cible est « triviale » : le joueur la trouverait sans calculer.
 *
 * Idée : pour chaque case (hors murs), tester l'expression d'une case, puis celle de deux cases
 * avec chacune de ses voisines (evaluate de './expression', equals de './fraction').
 */
export function isTrivialTarget(grid: Grid, target: Fraction, shape: GridShape = 'square'): boolean {
  const reaches = (expression: string) => {
    const value = evaluate(expression);
    return value !== null && equals(value, target);
  };

  for (const pos of openPositions(grid)) {
    const first = cellAt(grid, pos);
    if (reaches(first)) return true;
    // Expressions de deux cases : la case pos suivie d'une de ses voisines
    for (const next of neighbours(grid, pos, shape)) {
      if (reaches(first + cellAt(grid, next))) return true;
    }
  }
  return false;
}

/**
 * Vrai si `target` est une bonne cible pour la grille (réglages : `config`, voir TargetConfig) :
 * - -limit ≤ numérateur ≤ limit (par défaut -100 ≤ numérateur ≤ 100, donc aussi -100 ≤ target ≤ 100) ;
 * - dénominateur ≤ maxDenominator (par défaut 10 ; les entiers ont den = 1) ;
 * - positive (0 compris) si negatives est faux ;
 * - pas triviale (isTrivialTarget, avec le voisinage de `shape`).
 */
export function isAcceptableTarget(
  grid: Grid,
  target: Fraction,
  config: TargetConfig = DEFAULT_CONFIG.target,
  shape: GridShape = 'square',
): boolean {
  if(Math.abs(target.num) > config.limit) return false;
  if(target.den > config.maxDenominator) return false;
  if(config.negatives === false && target.num < 0) return false;
  return !isTrivialTarget(grid, target, shape);
}
