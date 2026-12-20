import { describe, expect, it } from 'vitest';
import { applyGravity, clearedPath, newTetris, nextRound, removeCells, type TetrisState } from '../src/logic/tetris';
import { puzzleOnGrid, SHORTEST_SECRET } from '../src/logic/puzzle';
import { finishPath, giveUp, startPath, visitCell } from '../src/logic/game';
import { DEFAULT_CONFIG, type GameConfig } from '../src/logic/config';
import { evaluate } from '../src/logic/expression';
import { equals } from '../src/logic/fraction';
import { isOpen, openPositions, pathToExpression } from '../src/logic/path';
import { EMPTY, isWall, type Grid } from '../src/logic/types';
import { MOCKUP_GRID, seededRandom } from './helpers';

const _ = EMPTY;

/** Le joueur trace le chemin secret de la manche en cours et le valide. */
function playSecret(state: TetrisState): void {
  const { game } = state;
  startPath(game, game.secret[0]);
  for (const pos of game.secret.slice(1)) visitCell(game, pos);
  expect(finishPath(game)).toBe(true);
}

/** Joue une partie entière (le joueur trouve chaque fois la solution) ; renvoie l'état final et le nombre de manches. */
function playWholeGame(config: GameConfig, seed: number): { state: TetrisState; rounds: number } {
  const random = seededRandom(seed);
  const state = newTetris(config, random);
  let rounds = 1;
  while (!state.over) {
    playSecret(state);
    nextRound(state, random);
    if (!state.over) rounds++;
    expect(rounds).toBeLessThanOrEqual(25);
  }
  return { state, rounds };
}

describe('removeCells', () => {
  it('vide les cases du chemin, sans toucher à la grille de départ', () => {
    const grid: Grid = [
      ['1', '+', '2'],
      ['3', 'x', '4'],
    ];
    const result = removeCells(grid, [{ row: 0, col: 0 }, { row: 1, col: 1 }]);
    expect(result).toEqual([
      [_, '+', '2'],
      ['3', _, '4'],
    ]);
    expect(grid[0][0]).toBe('1');
  });
});

describe('applyGravity', () => {
  it('fait tomber les cases de chaque colonne, les trous remontent', () => {
    const grid: Grid = [
      ['1', '+', _],
      [_, '2', '3'],
      ['4', _, _],
    ];
    expect(applyGravity(grid)).toEqual([
      [_, _, _],
      ['1', '+', _],
      ['4', '2', '3'],
    ]);
  });

  it('garde l\'ordre des cases dans une colonne', () => {
    const grid: Grid = [['1'], [_], ['2'], [_], ['3']];
    expect(applyGravity(grid)).toEqual([[_], [_], ['1'], ['2'], ['3']]);
  });

  it('ne change pas une grille sans trou', () => {
    expect(applyGravity(MOCKUP_GRID)).toEqual(MOCKUP_GRID);
  });
});

describe('cases vides', () => {
  it('aucun chemin ne passe par une case vide', () => {
    const grid: Grid = [
      [_, '+'],
      ['1', '2'],
    ];
    expect(isOpen(grid, { row: 0, col: 0 })).toBe(false);
    expect(openPositions(grid)).toHaveLength(3);
  });
});

describe('puzzleOnGrid', () => {
  it('trouve une énigme valide dans une grille trouée', () => {
    const grid = applyGravity(removeCells(MOCKUP_GRID, [{ row: 0, col: 0 }, { row: 1, col: 0 }, { row: 2, col: 2 }]));
    for (let seed = 1; seed <= 10; seed++) {
      const puzzle = puzzleOnGrid(grid, DEFAULT_CONFIG, seededRandom(seed));
      expect(puzzle).not.toBeNull();
      const { secret, target } = puzzle!;
      for (const pos of secret) expect(isOpen(grid, pos)).toBe(true);
      expect(equals(evaluate(pathToExpression(grid, secret))!, target)).toBe(true);
      expect(secret.length).toBeGreaterThanOrEqual(SHORTEST_SECRET);
    }
  });

  it('descend sous la longueur minimale quand il reste peu de cases', () => {
    const grid: Grid = [
      [_, _, _],
      [_, _, _],
      ['3', '+', '4'],
    ];
    const config: GameConfig = { ...DEFAULT_CONFIG, secret: { ...DEFAULT_CONFIG.secret, minLength: 7, maxLength: 9 } };
    const puzzle = puzzleOnGrid(grid, config, seededRandom(1));
    expect(puzzle?.secret).toHaveLength(3);
  });

  it('renvoie null quand aucune cible n\'est possible', () => {
    const noOperator: Grid = [
      [_, _, _],
      ['1', '2', '3'],
    ];
    expect(puzzleOnGrid(noOperator, DEFAULT_CONFIG, seededRandom(1))).toBeNull();
    const notConnected: Grid = [
      [_, _, _],
      ['1', _, '+'],
      ['2', _, '3'],
    ];
    expect(puzzleOnGrid(notConnected, DEFAULT_CONFIG, seededRandom(1))).toBeNull();
    expect(puzzleOnGrid([[_, _], [_, _]], DEFAULT_CONFIG, seededRandom(1))).toBeNull();
  });
});

describe('newTetris', () => {
  it('commence sur une grille pleine, sans murs, score à zéro', () => {
    const state = newTetris(DEFAULT_CONFIG, seededRandom(3));
    expect(state.game.grid.flat().some(isWall)).toBe(false);
    expect(state.game.grid.flat()).not.toContain(EMPTY);
    expect(state).toMatchObject({ targetsFound: 0, cellsCleared: 0, over: false });
  });
});

describe('clearedPath', () => {
  it('chemin du joueur s\'il a gagné, solution s\'il a abandonné, rien pendant la manche', () => {
    const state = newTetris(DEFAULT_CONFIG, seededRandom(4));
    expect(clearedPath(state.game)).toBeNull();
    playSecret(state);
    expect(clearedPath(state.game)).toEqual(state.game.path);

    const other = newTetris(DEFAULT_CONFIG, seededRandom(5));
    giveUp(other.game);
    expect(clearedPath(other.game)).toEqual(other.game.secret);
  });
});

describe('nextRound', () => {
  it('ne fait rien tant que la manche est en cours', () => {
    const state = newTetris(DEFAULT_CONFIG, seededRandom(6));
    const game = state.game;
    expect(nextRound(state, seededRandom(1))).toBeNull();
    expect(state.game).toBe(game);
  });

  it('après une victoire : score compté, cases effacées et tombées, nouvelle cible', () => {
    const random = seededRandom(7);
    const state = newTetris(DEFAULT_CONFIG, random);
    const length = state.game.secret.length;
    playSecret(state);
    const grid = nextRound(state, random);
    expect(grid).not.toBeNull();
    expect(state).toMatchObject({ targetsFound: 1, cellsCleared: length });
    expect(grid!.flat().filter((c) => c === EMPTY)).toHaveLength(length);
    // Trous en haut de chaque colonne
    for (let col = 0; col < grid![0].length; col++) {
      const column = grid!.map((line) => line[col]);
      const firstFull = column.findIndex((c) => c !== EMPTY);
      if (firstFull >= 0) expect(column.slice(firstFull)).not.toContain(EMPTY);
    }
    expect(state.over).toBe(false);
    expect(state.game.grid).toEqual(grid);
    expect(state.game.status).toBe('playing');
  });

  it('après un abandon : la solution est effacée, sans point', () => {
    const random = seededRandom(8);
    const state = newTetris(DEFAULT_CONFIG, random);
    const length = state.game.secret.length;
    giveUp(state.game);
    const grid = nextRound(state, random);
    expect(state).toMatchObject({ targetsFound: 0, cellsCleared: 0 });
    expect(grid!.flat().filter((c) => c === EMPTY)).toHaveLength(length);
  });

  it('une partie entière se termine, avec des cases trouées, en cases carrées et hexagonales', () => {
    for (const shape of ['square', 'hex'] as const) {
      const config: GameConfig = { ...DEFAULT_CONFIG, grid: { ...DEFAULT_CONFIG.grid, shape } };
      for (let seed = 1; seed <= 5; seed++) {
        const { state, rounds } = playWholeGame(config, seed);
        expect(state.over).toBe(true);
        expect(state.targetsFound).toBe(rounds);
        expect(nextRound(state, seededRandom(1))).toBeNull();
      }
    }
  });
});
