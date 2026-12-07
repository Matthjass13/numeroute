import type { Grid, Path, Position } from './types';
import { todo } from './todo';

/**
 * Vrai si les cases a et b sont voisines : 8 directions, diagonales comprises.
 * Une case n'est pas voisine d'elle-même.
 */
export function areAdjacent(a: Position, b: Position): boolean {
  return todo(a, b);
}

/**
 * Vrai si `next` peut être ajoutée à la fin du chemin :
 * - le chemin est vide, ou
 * - `next` est voisine de la dernière case ET n'est pas déjà dans le chemin.
 * (Les bornes de la grille ne sont pas vérifiées ici.)
 */
export function canExtendPath(path: Path, next: Position): boolean {
  return todo(path, next);
}

/**
 * Concatène les symboles des cases du chemin, dans l'ordre.
 * Ex. : le chemin 9 → X → 4 → + → 3 → 0 donne "9X4+30". Chemin vide → "".
 */
export function pathToExpression(grid: Grid, path: Path): string {
  return todo(grid, path);
}
