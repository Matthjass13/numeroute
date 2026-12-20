import { CLOSE_PAREN, OPEN_PAREN, isDigit, isOperator, type Grid, type GridShape, type Path, type RandomFn } from './types';
import type { Fraction } from './fraction';
import { DEFAULT_CONFIG, type GameConfig } from './config';
import { generateGrid, shuffleFisherYates } from './grid';
import { pickSecretLength, pickSecretPath } from './secret';
import { evaluate } from './expression';
import { cellAt, openPositions, pathToExpression } from './path';

/** Une énigme : la grille, le nombre à trouver et le chemin secret qui a servi à le créer. */
export interface Puzzle {
  grid: Grid;
  target: Fraction;
  /** Chemin secret dont la valeur est `target` (base des indices et de la solution). */
  secret: Path;
  /** Forme des cases (voisinage des chemins). */
  shape: GridShape;
}

/** Nombre de grilles essayées par createPuzzle avant d'abandonner. */
export const MAX_GRID_ATTEMPTS = 50;

/**
 * Crée une énigme selon les réglages `config` :
 * tire une longueur de chemin secret, génère une grille, puis y cherche un chemin secret
 * de cette longueur (avec des parenthèses si possible, voir pickPreferredSecret) ; recommence avec une nouvelle grille (et une nouvelle longueur)
 * s'il n'y en a pas, au plus `maxAttempts` fois.
 *
 * Utilise `random` pour tous les tirages : même graine → même énigme (défi du jour, tests).
 * Lève une erreur si aucune grille ne convient (réglages impossibles à satisfaire).
 */
export function createPuzzle(
  config: GameConfig = DEFAULT_CONFIG,
  random: RandomFn = Math.random,
  maxAttempts: number = MAX_GRID_ATTEMPTS,
): Puzzle {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const length = pickSecretLength(config.grid.size, random, config);
    // Un chemin de `length` cases contient au moins ⌈length / 2⌉ chiffres (bug n° 2).
    const grid = generateGrid({ ...config.grid, random, minDigits: Math.ceil(length / 2) });
    const secret = pickPreferredSecret(grid, length, random, config);
    if (secret === null) continue;
    const target = evaluate(pathToExpression(grid, secret));
    if (target === null) continue;
    return { grid, target, secret, shape: config.grid.shape };
  }
  throw new Error('Impossible de générer une grille avec un chemin secret.');
}

/**
 * Chemin secret de `length` cases, en préférant ceux qui utilisent des parenthèses :
 * si la grille contient « ( » et « ) », on cherche d'abord un chemin qui en contient
 * (config.secret.requireParentheses), puis, à défaut, n'importe quel chemin.
 */
export function pickPreferredSecret(grid: Grid, length: number, random: RandomFn, config: GameConfig): Path | null {
  const cells = grid.flat();
  if (cells.includes(OPEN_PAREN) && cells.includes(CLOSE_PAREN)) {
    const withParens: GameConfig = { ...config, secret: { ...config.secret, requireParentheses: true } };
    const secret = pickSecretPath(grid, length, random, withParens);
    if (secret !== null) return secret;
  }
  return pickSecretPath(grid, length, random, config);
}

/** Plus court chemin secret possible (« a op b ») : puzzleOnGrid descend jusque-là quand la grille se vide. */
export const SHORTEST_SECRET = 3;

/**
 * Énigme sur une grille déjà faite, éventuellement trouée (mode Tetris : cases vides après la chute).
 * Essaie d'abord, dans un ordre tiré au hasard, les longueurs permises par config.secret (au plus le nombre
 * de cases restantes), puis les longueurs plus courtes, jusqu'à SHORTEST_SECRET : la partie dure ainsi
 * le plus longtemps possible. Préfère les chemins avec parenthèses (pickPreferredSecret).
 *
 * Renvoie null s'il n'y a plus aucune énigme possible (fin de la partie Tetris).
 * La forme des cases est celle de config.grid.shape.
 */
export function puzzleOnGrid(grid: Grid, config: GameConfig = DEFAULT_CONFIG, random: RandomFn = Math.random): Puzzle | null {
  const open = openPositions(grid).map((pos) => cellAt(grid, pos));
  // Il faut au moins deux chiffres et un opérateur (évite de chercher pour rien dans une grille presque vide)
  if (open.filter(isDigit).length < 2 || !open.some(isOperator)) return null;

  const { minLength, maxLength } = config.secret;
  const longest = Math.min(maxLength, open.length);
  const preferred: number[] = [];
  for (let length = Math.max(minLength, SHORTEST_SECRET); length <= longest; length++) preferred.push(length);
  shuffleFisherYates(preferred, random);
  const shorter: number[] = [];
  for (let length = Math.min(minLength, longest + 1) - 1; length >= SHORTEST_SECRET; length--) shorter.push(length);

  for (const length of [...preferred, ...shorter]) {
    const secret = pickPreferredSecret(grid, length, random, config);
    if (secret === null) continue;
    const target = evaluate(pathToExpression(grid, secret));
    if (target !== null) return { grid, target, secret, shape: config.grid.shape };
  }
  return null;
}
