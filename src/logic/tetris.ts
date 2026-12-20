import { EMPTY, type Grid, type Path, type RandomFn } from './types';
import { DEFAULT_CONFIG, type GameConfig } from './config';
import { createPuzzle, puzzleOnGrid } from './puzzle';
import { newGame, type GameState } from './game';
import { HINTS, type Hint } from './hints';
import { samePosition } from './path';

/*
 * Mode Tetris : une suite de manches sur la même grille.
 * Quand une manche se termine, les cases du chemin disparaissent (celles du joueur s'il a gagné,
 * celles de la solution s'il a abandonné) ; les cases du dessus tombent dans leur colonne
 * et laissent des trous (EMPTY) en haut. La manche suivante cherche une cible dans ce qui reste ;
 * la partie se termine quand il n'y en a plus (puzzleOnGrid renvoie null).
 * Chaque manche est une partie ordinaire (GameState de './game') : tracé, indices et abandon ne changent pas.
 */

/** Partie Tetris : la manche en cours et le score. */
export interface TetrisState {
  /** Réglages de la partie (ceux du joueur, sans murs). */
  config: GameConfig;
  /** Manche en cours (sa grille est la grille actuelle). */
  game: GameState;
  /** Nombre de cibles trouvées par le joueur (les solutions demandées ne comptent pas). */
  targetsFound: number;
  /** Nombre de cases effacées par le joueur : chaque case de ses chemins gagnants rapporte un point. */
  cellsCleared: number;
  /** Vrai quand plus aucune cible n'est possible : la partie est finie. */
  over: boolean;
}

/**
 * Nouvelle partie Tetris : grille pleine, sans murs (les trous en tiendront lieu), selon `config`.
 * Lève une erreur si aucune énigme ne peut être créée (comme createPuzzle).
 */
export function newTetris(
  config: GameConfig = DEFAULT_CONFIG,
  random: RandomFn = Math.random,
  hints: readonly Hint[] = HINTS,
  now: number = Date.now(),
): TetrisState {
  const noWalls: GameConfig = { ...config, grid: { ...config.grid, walls: 0 } };
  const game = newGame(createPuzzle(noWalls, random), hints, now);
  return { config: noWalls, game, targetsFound: 0, cellsCleared: 0, over: false };
}

/**
 * Cases qui vont disparaître à la fin de la manche : le chemin du joueur s'il a gagné,
 * la solution s'il a abandonné ; null si la manche est en cours.
 */
export function clearedPath(game: GameState): Path | null {
  if (game.status === 'won') return game.path;
  if (game.status === 'revealed') return game.secret;
  return null;
}

/** Copie de `grid` où les cases de `path` sont vides. */
export function removeCells(grid: Grid, path: Path): Grid {
  return grid.map((line, row) => line.map((cell, col) => (path.some((p) => samePosition(p, { row, col })) ? EMPTY : cell)));
}

/**
 * Copie de `grid` où, dans chaque colonne, les cases tombent vers le bas en bouchant les trous :
 * elles gardent leur ordre, les trous se retrouvent en haut.
 * Les colonnes ne changent pas : ça vaut aussi pour les hexagones.
 */
export function applyGravity(grid: Grid): Grid {
  const result: Grid = grid.map((line) => line.map(() => EMPTY));
  const cols = grid[0]?.length ?? 0;
  for (let col = 0; col < cols; col++) {
    let target = grid.length - 1;
    for (let row = grid.length - 1; row >= 0; row--) {
      if (grid[row][col] !== EMPTY) result[target--][col] = grid[row][col];
    }
  }
  return result;
}

/**
 * Passe à la manche suivante, une fois la manche en cours terminée (gagnée ou abandonnée) :
 * compte le score si le joueur a gagné, efface les cases (clearedPath), fait tomber celles du dessus
 * et cherche une nouvelle cible dans ce qui reste, avec les mêmes indices.
 * S'il n'y en a plus, la partie est finie (`over`) : la manche reste la dernière jouée.
 *
 * Renvoie la grille après la chute (la nouvelle manche l'utilise ; en fin de partie, c'est la grille finale),
 * ou null si rien ne s'est passé (manche en cours, ou partie déjà finie).
 */
export function nextRound(state: TetrisState, random: RandomFn = Math.random, now: number = Date.now()): Grid | null {
  const cleared = clearedPath(state.game);
  if (state.over || cleared === null) return null;
  if (state.game.status === 'won') {
    state.targetsFound++;
    state.cellsCleared += cleared.length;
  }
  const grid = applyGravity(removeCells(state.game.grid, cleared));
  const puzzle = puzzleOnGrid(grid, state.config, random);
  if (puzzle === null) state.over = true;
  else state.game = newGame(puzzle, state.game.hints, now);
  return grid;
}
