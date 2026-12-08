import type { Grid, Path, Position } from './types';

/**
 * Vrai si les cases a et b sont voisines : 8 directions, diagonales comprises.
 * Une case n'est pas voisine d'elle-même.
 */
export function areAdjacent(a: Position, b: Position): boolean {
  if(a.col==b.col && a.row==b.row) 
    return false;
  return(Math.abs(a.col-b.col)<=1 && Math.abs(a.row-b.row)<=1);
}

/**
 * Vrai si `next` peut être ajoutée à la fin du chemin :
 * - le chemin est vide, ou
 * - `next` est voisine de la dernière case ET n'est pas déjà dans le chemin.
 * (Les bornes de la grille ne sont pas vérifiées ici.)
 */
export function canExtendPath(path: Path, next: Position): boolean {
  if(path.length==0) return true;
  if(path.some(p => p.row === next.row && p.col === next.col)) return false;
  const last = path[path.length-1];
  return areAdjacent(last, next);
}

/**
 * Concatène les symboles des cases du chemin, dans l'ordre.
 * Ex. : le chemin 9 → X → 4 → + → 3 → 0 donne "9X4+30". Chemin vide → "".
 */
export function pathToExpression(grid: Grid, path: Path): string {
  return path.map(p => grid[p.row][p.col]).join("");
}
