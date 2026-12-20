import type { Cell, Grid, GridShape, Path, Position } from './types';
import { isEmpty, isWall } from './types';

/*
 * Fonctions de base sur la grille et les chemins.
 * Tout le reste du code passe par elles pour lire une case ou trouver ses voisines :
 * pour changer la forme de la grille (murs, cases hexagonales…), c'est ici qu'il faut agir.
 */

/** Vrai si a et b désignent la même case. */
export function samePosition(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

/** Vrai si `pos` est dans la grille. */
export function isInside(grid: Grid, pos: Position): boolean {
  return pos.row >= 0 && pos.row < grid.length && pos.col >= 0 && pos.col < grid[pos.row].length;
}

/** Contenu de la case `pos` (qui doit être dans la grille). */
export function cellAt(grid: Grid, pos: Position): Cell {
  return grid[pos.row][pos.col];
}

/** Vrai si un chemin peut passer par la case `pos` : elle est dans la grille et n'est ni un mur ni vide (mode Tetris). */
export function isOpen(grid: Grid, pos: Position): boolean {
  if (!isInside(grid, pos)) return false;
  const cell = cellAt(grid, pos);
  return !isWall(cell) && !isEmpty(cell);
}

/** Toutes les positions de la grille (murs compris), ligne par ligne. */
export function allPositions(grid: Grid): Position[] {
  const positions: Position[] = [];
  grid.forEach((line, row) => line.forEach((_, col) => positions.push({ row, col })));
  return positions;
}

/**
 * Vrai si les cases a et b sont voisines. Une case n'est pas voisine d'elle-même.
 * - Cases carrées : 8 directions, diagonales comprises.
 * - Hexagones (colonnes impaires décalées vers le bas) : 6 voisines, celles du dessus et du dessous
 *   dans la même colonne, et deux dans chaque colonne voisine : lignes r-1 et r depuis une colonne paire,
 *   lignes r et r+1 depuis une colonne impaire (qui est plus bas d'une demi-case).
 */
export function areAdjacent(a: Position, b: Position, shape: GridShape = 'square'): boolean {
  if (samePosition(a, b)) return false;
  const dRow = b.row - a.row;
  const dCol = b.col - a.col;
  if (Math.abs(dCol) > 1 || Math.abs(dRow) > 1) return false;
  if (shape === 'square' || dCol === 0) return true;
  return a.col % 2 === 0 ? dRow <= 0 : dRow >= 0;
}

/** Positions des cases par lesquelles un chemin peut passer (isOpen : murs exclus), ligne par ligne. */
export function openPositions(grid: Grid): Position[] {
  return allPositions(grid).filter((pos) => isOpen(grid, pos));
}

/** Cases voisines de `pos` (areAdjacent) par lesquelles un chemin peut passer (isOpen : dans la grille, pas un mur). */
export function neighbours(grid: Grid, pos: Position, shape: GridShape = 'square'): Position[] {
  const result: Position[] = [];
  for (let row = pos.row - 1; row <= pos.row + 1; row++) {
    for (let col = pos.col - 1; col <= pos.col + 1; col++) {
      const candidate = { row, col };
      if (isOpen(grid, candidate) && areAdjacent(pos, candidate, shape)) result.push(candidate);
    }
  }
  return result;
}

/**
 * Vrai si `next` peut être ajoutée à la fin du chemin :
 * - le chemin est vide, ou
 * - `next` est voisine de la dernière case ET n'est pas déjà dans le chemin.
 * (Les bornes de la grille ne sont pas vérifiées ici.)
 */
export function canExtendPath(path: Path, next: Position, shape: GridShape = 'square'): boolean {
  if (path.length === 0) return true;
  if (path.some((p) => samePosition(p, next))) return false;
  return areAdjacent(path[path.length - 1], next, shape);
}

/** Rectangle de cases, bornes comprises (lignes top à bottom, colonnes left à right). */
export interface Rectangle {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/** Plus petit rectangle contenant toutes les cases de `path` (qui ne doit pas être vide). */
export function boundingRectangle(path: Path): Rectangle {
  const rows = path.map((p) => p.row);
  const cols = path.map((p) => p.col);
  return {
    top: Math.min(...rows),
    bottom: Math.max(...rows),
    left: Math.min(...cols),
    right: Math.max(...cols),
  };
}

/** Vrai si la case `pos` est dans le rectangle `rect` (bords compris). */
export function isInRectangle(rect: Rectangle, pos: Position): boolean {
  return pos.row >= rect.top && pos.row <= rect.bottom && pos.col >= rect.left && pos.col <= rect.right;
}

/**
 * Concatène les symboles des cases du chemin, dans l'ordre.
 * Ex. : le chemin 9 → x → 4 → + → 3 → 0 donne "9x4+30". Chemin vide → "".
 */
export function pathToExpression(grid: Grid, path: Path): string {
  return path.map((p) => cellAt(grid, p)).join('');
}
