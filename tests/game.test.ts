import { describe, expect, it } from 'vitest';
import {
  clearPath,
  elapsedMs,
  finishPath,
  giveUp,
  hintsLeft,
  isOnTarget,
  isOver,
  isSolutionShown,
  newGame,
  pathValue,
  revealNextCell,
  showNextHint,
  startPath,
  visitCell,
  type GameState,
} from '../src/logic/game';
import { HINTS, startHint } from '../src/logic/hints';
import type { Puzzle } from '../src/logic/puzzle';
import { MOCKUP_GRID } from './helpers';
import { WALL, type Grid } from '../src/logic/types';

/** Chemin des mockups : 9 → x → 4 → + → 3 → 0 = 9x4+30 = 66. */
const SECRET = [
  { row: 1, col: 1 }, // 9
  { row: 0, col: 2 }, // x
  { row: 1, col: 3 }, // 4
  { row: 2, col: 3 }, // +
  { row: 2, col: 2 }, // 3
  { row: 3, col: 2 }, // 0
];
const PUZZLE: Puzzle = { grid: MOCKUP_GRID, target: { num: 66, den: 1 }, secret: SECRET, shape: 'square' };

/** Partie où le joueur a tracé les cases de SECRET dont les indices sont donnés, dans l'ordre. */
function traced(...indices: number[]): GameState {
  const state = newGame(PUZZLE);
  startPath(state, SECRET[indices[0]]);
  for (const i of indices.slice(1)) visitCell(state, SECRET[i]);
  return state;
}

describe('newGame', () => {
  it('commence une partie vierge', () => {
    const state = newGame(PUZZLE);
    expect(state.path).toEqual([]);
    expect(state.hintsShown).toBe(0);
    expect(state.hints).toEqual(HINTS); // tous les indices par défaut
    expect(state.status).toBe('playing');
    expect(isOver(state)).toBe(false);
    expect(state.grid).toBe(MOCKUP_GRID);
  });
});

describe('tracé', () => {
  it('startPath commence un nouveau chemin', () => {
    const state = traced(0, 1, 2);
    startPath(state, { row: 4, col: 4 });
    expect(state.path).toEqual([{ row: 4, col: 4 }]);
  });

  it('visitCell ajoute une voisine libre', () => {
    const state = traced(0);
    expect(visitCell(state, SECRET[1])).toBe(true);
    expect(state.path).toEqual([SECRET[0], SECRET[1]]);
  });

  it('visitCell revient en arrière sur l’avant-dernière case', () => {
    const state = traced(0, 1, 2);
    expect(visitCell(state, SECRET[1])).toBe(true);
    expect(state.path).toEqual([SECRET[0], SECRET[1]]);
  });

  it('visitCell ignore la dernière case, une case éloignée ou déjà utilisée', () => {
    const state = traced(0, 1, 2, 3, 4); // dernière case : le 3 en (2, 2)
    expect(visitCell(state, SECRET[4])).toBe(false); // dernière
    expect(visitCell(state, { row: 4, col: 0 })).toBe(false); // éloignée
    expect(visitCell(state, SECRET[0])).toBe(false); // le 9 en (1, 1) : voisine, mais déjà utilisée
    expect(state.path).toHaveLength(5);
  });

  it('pathValue et isOnTarget suivent le chemin', () => {
    expect(pathValue(newGame(PUZZLE))).toBeNull();
    expect(pathValue(traced(0, 1))).toBeNull(); // « 9x » invalide
    expect(pathValue(traced(0, 1, 2))).toEqual({ num: 36, den: 1 });
    expect(isOnTarget(traced(0, 1, 2))).toBe(false);
    expect(isOnTarget(traced(0, 1, 2, 3, 4, 5))).toBe(true);
  });
});

describe('fin du tracé', () => {
  it('finishPath gagne si le chemin vaut la cible', () => {
    const state = traced(0, 1, 2, 3, 4, 5);
    expect(finishPath(state)).toBe(true);
    expect(state.status).toBe('won');
    expect(isOver(state)).toBe(true);
  });

  it('finishPath ne gagne pas sinon, et clearPath efface', () => {
    const state = traced(0, 1, 2);
    expect(finishPath(state)).toBe(false);
    expect(state.status).toBe('playing');
    clearPath(state);
    expect(state.path).toEqual([]);
  });

  it('une partie finie ne se joue plus', () => {
    const state = traced(0, 1, 2, 3, 4, 5);
    finishPath(state);
    expect(startPath(state, { row: 4, col: 4 })).toBe(false);
    expect(visitCell(state, { row: 3, col: 3 })).toBe(false);
    expect(showNextHint(state)).toBe(false);
    expect(giveUp(state)).toBe(false);
    clearPath(state);
    expect(state.path).toHaveLength(6); // le chemin gagnant reste affiché
  });
});

describe('indices', () => {
  it('donne les indices un par un, jusqu’à épuisement', () => {
    const state = newGame(PUZZLE);
    expect(hintsLeft(state)).toBe(HINTS.length);
    for (let i = 1; i <= HINTS.length; i++) {
      expect(showNextHint(state)).toBe(true);
      expect(state.hintsShown).toBe(i);
    }
    expect(hintsLeft(state)).toBe(0);
    expect(showNextHint(state)).toBe(false);
    expect(state.hintsShown).toBe(HINTS.length);
  });

  it('ne propose que les indices de la partie (réglages)', () => {
    const one = newGame(PUZZLE, [startHint]);
    expect(hintsLeft(one)).toBe(1);
    expect(showNextHint(one)).toBe(true);
    expect(showNextHint(one)).toBe(false);

    const none = newGame(PUZZLE, []);
    expect(hintsLeft(none)).toBe(0);
    expect(showNextHint(none)).toBe(false);
  });
});

describe('abandon', () => {
  it('giveUp termine la partie et efface le tracé', () => {
    const state = traced(0, 1, 2);
    expect(giveUp(state)).toBe(true);
    expect(state.status).toBe('revealed');
    expect(state.path).toEqual([]);
    expect(isOver(state)).toBe(true);
  });

  it('revealNextCell dessine la solution case par case', () => {
    const state = newGame(PUZZLE);
    expect(revealNextCell(state)).toBe(false); // pas d'abandon
    giveUp(state);
    for (let i = 1; i <= SECRET.length; i++) {
      expect(isSolutionShown(state)).toBe(false);
      expect(revealNextCell(state)).toBe(true);
      expect(state.path).toEqual(SECRET.slice(0, i));
    }
    expect(isSolutionShown(state)).toBe(true);
    expect(revealNextCell(state)).toBe(false);
  });
});

describe('murs', () => {
  /** Grille des mockups avec un mur à la place du « 2 » en (1, 0), hors du chemin secret. */
  const grid: Grid = MOCKUP_GRID.map((row) => [...row]);
  grid[1][0] = WALL;
  const walled = (): GameState => newGame({ ...PUZZLE, grid });

  it('on ne peut pas commencer un tracé sur un mur', () => {
    const state = walled();
    expect(startPath(state, { row: 1, col: 0 })).toBe(false);
    expect(state.path).toEqual([]);
  });

  it('un tracé ne peut pas passer par un mur', () => {
    const state = walled();
    startPath(state, { row: 0, col: 0 }); // 4
    expect(visitCell(state, { row: 1, col: 0 })).toBe(false); // mur
    expect(state.path).toEqual([{ row: 0, col: 0 }]);
    expect(visitCell(state, { row: 0, col: 1 })).toBe(true); // 2, case libre
  });
});

describe('chronomètre', () => {
  it('compte le temps depuis le début tant que la partie est en cours', () => {
    const state = newGame(PUZZLE, HINTS, 1000);
    expect(state.endedAt).toBeNull();
    expect(elapsedMs(state, 4500)).toBe(3500);
  });

  it("s'arrête à la victoire", () => {
    const state = newGame(PUZZLE, HINTS, 1000);
    startPath(state, SECRET[0]);
    for (const pos of SECRET.slice(1)) visitCell(state, pos);
    expect(finishPath(state, 8000)).toBe(true);
    expect(elapsedMs(state, 60_000)).toBe(7000);
  });

  it("s'arrête à l'abandon", () => {
    const state = newGame(PUZZLE, HINTS, 1000);
    giveUp(state, 3000);
    expect(state.endedAt).toBe(3000);
    expect(elapsedMs(state, 60_000)).toBe(2000);
  });

  it("un essai raté ne l'arrête pas", () => {
    const state = newGame(PUZZLE, HINTS, 1000);
    startPath(state, SECRET[0]);
    expect(finishPath(state, 2000)).toBe(false);
    expect(state.endedAt).toBeNull();
  });
});
