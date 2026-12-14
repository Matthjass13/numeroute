/** Chiffres pouvant apparaître dans une case. */
export const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
export type Digit = (typeof DIGITS)[number];

/** Opérateurs pouvant apparaître dans une case (mêmes symboles que les mockups). */
export const OPERATORS = ['+', '-', 'x', ':'] as const;
export type Operator = (typeof OPERATORS)[number];

/** Case spéciale « mur » : case noire, par laquelle aucun chemin ne peut passer. */
export const WALL = '#';
export type Wall = typeof WALL;

/** Contenu d'une case : un chiffre, un opérateur ou un mur. */
export type Cell = Digit | Operator | Wall;

/** Vrai si `c` est un chiffre (une case chiffre, ou un caractère d'expression). */
export function isDigit(c: string): c is Digit {
  return (DIGITS as readonly string[]).includes(c);
}

/** Vrai si `c` est un opérateur. */
export function isOperator(c: string): c is Operator {
  return (OPERATORS as readonly string[]).includes(c);
}

/** Vrai si `c` est un mur. */
export function isWall(c: string): c is Wall {
  return c === WALL;
}

/** Grille carrée : grid[ligne][colonne]. */
export type Grid = Cell[][];

/** Coordonnées d'une case (0 = première ligne / colonne). */
export interface Position {
  row: number;
  col: number;
}

/** Suite de cases sélectionnées, dans l'ordre du tracé. */
export type Path = Position[];

/** Générateur aléatoire renvoyant un nombre dans [0, 1[, comme Math.random. */
export type RandomFn = () => number;
