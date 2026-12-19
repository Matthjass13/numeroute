import { describe, expect, it } from 'vitest';
import {
  HINTS,
  endHint,
  hintsFor,
  hintTexts,
  marksAt,
  rectangleHint,
  startHint,
  type Hint,
} from '../src/logic/hints';
import { allPositions } from '../src/logic/path';
import type { Puzzle } from '../src/logic/puzzle';
import { MOCKUP_GRID } from './helpers';
import { WALL, type Grid } from '../src/logic/types';

/** 9 → x → 4 : lignes 0 à 1, colonnes 1 à 3. */
const SECRET = [
  { row: 1, col: 1 },
  { row: 0, col: 2 },
  { row: 1, col: 3 },
];
const PUZZLE: Puzzle = { grid: MOCKUP_GRID, target: { num: 36, den: 1 }, secret: SECRET, shape: 'square' };

/** Liste fixe pour les tests de hintTexts / marksAt, indépendante de l'ordre choisi dans HINTS. */
const THREE: Hint[] = [startHint, endHint, rectangleHint];

describe('HINTS', () => {
  it('donne zone, départ puis arrivée (la longueur n’est plus un indice)', () => {
    expect(HINTS).toEqual([rectangleHint, startHint, endHint]);
  });
});

describe('hintsFor', () => {
  it('ne garde que les indices permis par les réglages, dans l’ordre de HINTS', () => {
    expect(hintsFor({ zone: true, startEnd: true })).toEqual([rectangleHint, startHint, endHint]);
    expect(hintsFor({ zone: false, startEnd: true })).toEqual([startHint, endHint]);
    expect(hintsFor({ zone: true, startEnd: false })).toEqual([rectangleHint]);
    expect(hintsFor({ zone: false, startEnd: false })).toEqual([]);
  });
});

describe('hintTexts', () => {
  it('renvoie les textes des indices déjà donnés', () => {
    expect(hintTexts(PUZZLE, 0, THREE)).toEqual([]);
    expect(hintTexts(PUZZLE, 1, THREE)).toEqual(['Départ : case orange']);
    expect(hintTexts(PUZZLE, 3, THREE)).toEqual([
      'Départ : case orange',
      'Arrivée : case violette',
      'Zone : la solution évite les cases barrées',
    ]);
  });
});

describe('marksAt', () => {
  it('marque la case de départ puis celle d’arrivée', () => {
    expect(marksAt(PUZZLE, 0, SECRET[0], THREE)).toEqual([]);
    expect(marksAt(PUZZLE, 1, SECRET[0], THREE)).toEqual(['start']);
    expect(marksAt(PUZZLE, 1, SECRET[2], THREE)).toEqual([]);
    expect(marksAt(PUZZLE, 2, SECRET[2], THREE)).toEqual(['end']);
    expect(marksAt(PUZZLE, 2, { row: 4, col: 4 }, THREE)).toEqual([]);
    expect(marksAt(PUZZLE, 3, { row: 4, col: 4 }, THREE)).toEqual(['outside']); // hors de la zone
  });

  it('cumule les marques de plusieurs indices sur une même case', () => {
    const both: Puzzle = { ...PUZZLE, secret: [SECRET[0]] }; // départ = arrivée
    expect(marksAt(both, 2, SECRET[0], THREE)).toEqual(['start', 'end']);
  });

  it('suit l’ordre de la liste d’indices donnée', () => {
    const custom: Hint[] = [endHint, startHint];
    expect(hintTexts(PUZZLE, 1, custom)).toEqual(['Arrivée : case violette']);
    expect(marksAt(PUZZLE, 1, SECRET[0], custom)).toEqual([]);
    expect(marksAt(PUZZLE, 2, SECRET[0], custom)).toEqual(['start']);
  });
});

describe('rectangleHint', () => {
  const only = [rectangleHint];
  const outside = (puzzle: Puzzle) =>
    allPositions(puzzle.grid).filter((pos) => marksAt(puzzle, 1, pos, only).includes('outside'));

  it('barre les cases en dehors du plus petit rectangle contenant la solution', () => {
    // Rectangle : lignes 0-1, colonnes 1-3 → 6 cases dedans, 19 dehors
    const marked = outside(PUZZLE);
    expect(marked).toHaveLength(19);
    expect(marked).toContainEqual({ row: 0, col: 0 });
    expect(marked).toContainEqual({ row: 2, col: 2 });
    expect(marked).not.toContainEqual({ row: 1, col: 2 }); // dans le rectangle, hors du chemin
    for (const pos of SECRET) expect(marked).not.toContainEqual(pos);
    expect(hintTexts(PUZZLE, 1, only)).toEqual(['Zone : la solution évite les cases barrées']);
  });

  it('ne barre rien si la solution touche les quatre bords', () => {
    const corners: Puzzle = {
      ...PUZZLE,
      secret: [
        { row: 0, col: 0 },
        { row: 1, col: 1 },
        { row: 2, col: 2 },
        { row: 3, col: 3 },
        { row: 4, col: 4 },
      ],
    };
    expect(outside(corners)).toEqual([]);
    expect(hintTexts(corners, 1, only)).toEqual(['Zone : la solution s’étend sur toute la grille']);
  });
});

describe('rectangleHint et murs', () => {
  it('ne barre pas les murs', () => {
    const grid: Grid = MOCKUP_GRID.map((row) => [...row]);
    grid[4][4] = WALL; // hors du rectangle de la solution
    const puzzle: Puzzle = { ...PUZZLE, grid };
    const marked = allPositions(grid).filter((pos) => marksAt(puzzle, 1, pos, [rectangleHint]).includes('outside'));
    expect(marked).toHaveLength(18);
    expect(marked).not.toContainEqual({ row: 4, col: 4 });
  });
});
