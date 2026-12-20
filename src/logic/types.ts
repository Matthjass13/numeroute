/** Chiffres pouvant apparaître dans une case. */
export const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
export type Digit = (typeof DIGITS)[number];

/** Opérateurs pouvant apparaître dans une case (mêmes symboles que les mockups). */
export const OPERATORS = ['+', '-', 'x', ':'] as const;
export type Operator = (typeof OPERATORS)[number];

/**
 * Puissances : carré et cube. Une case puissance suit un nombre et l'élève à la puissance (« 4² » vaut 16).
 * Ce ne sont pas des opérateurs : elles ne séparent pas deux nombres.
 */
export const POWERS = ['²', '³'] as const;
export type Power = (typeof POWERS)[number];

/** Exposant de chaque puissance. */
export const POWER_EXPONENT: Record<Power, number> = { '²': 2, '³': 3 };

/** Nombre maximal de chiffres de la base de chaque puissance : carré sans limite (« 12² » valide), cube sur un chiffre (« 12³ » invalide). */
export const POWER_MAX_BASE_DIGITS: Record<Power, number> = { '²': Infinity, '³': 1 };

/** Parenthèses ouvrante et fermante : chacune dans sa propre case. */
export const OPEN_PAREN = '(';
export const CLOSE_PAREN = ')';
export type Paren = typeof OPEN_PAREN | typeof CLOSE_PAREN;

/** Case spéciale « mur » : case noire, par laquelle aucun chemin ne peut passer. */
export const WALL = '#';
export type Wall = typeof WALL;

/**
 * Case vide (mode Tetris) : trou laissé en haut d'une colonne quand des cases disparaissent et que les autres tombent.
 * Comme un mur, aucun chemin ne peut y passer, mais elle n'est pas dessinée.
 */
export const EMPTY = ' ';
export type Empty = typeof EMPTY;

/** Contenu d'une case : un chiffre, un opérateur, une puissance, une parenthèse, un mur ou un trou. */
export type Cell = Digit | Operator | Power | Paren | Wall | Empty;

/** Vrai si `c` est un chiffre (une case chiffre, ou un caractère d'expression). */
export function isDigit(c: string): c is Digit {
  return (DIGITS as readonly string[]).includes(c);
}

/** Vrai si `c` est un opérateur. */
export function isOperator(c: string): c is Operator {
  return (OPERATORS as readonly string[]).includes(c);
}

/** Vrai si `c` est une puissance (² ou ³). */
export function isPower(c: string): c is Power {
  return (POWERS as readonly string[]).includes(c);
}

/** Vrai si `c` est une parenthèse (ouvrante ou fermante). */
export function isParen(c: string): c is Paren {
  return c === OPEN_PAREN || c === CLOSE_PAREN;
}

/** Vrai si `c` est un mur. */
export function isWall(c: string): c is Wall {
  return c === WALL;
}

/** Vrai si `c` est une case vide (mode Tetris). */
export function isEmpty(c: string): c is Empty {
  return c === EMPTY;
}

/** Grille carrée : grid[ligne][colonne]. */
export type Grid = Cell[][];

/**
 * Forme des cases (voisinage dans path.ts, affichage dans ui/geometry.ts) :
 * - 'square' : cases carrées, 8 voisines (diagonales comprises) ;
 * - 'hex' : hexagones à côté plat en haut, colonnes impaires (2e, 4e…) décalées d'une demi-case
 *   vers le bas, 6 voisines. La grille reste un tableau lignes × colonnes.
 */
export type GridShape = 'square' | 'hex';

/** Coordonnées d'une case (0 = première ligne / colonne). */
export interface Position {
  row: number;
  col: number;
}

/** Suite de cases sélectionnées, dans l'ordre du tracé. */
export type Path = Position[];

/** Générateur aléatoire renvoyant un nombre dans [0, 1[, comme Math.random. */
export type RandomFn = () => number;
