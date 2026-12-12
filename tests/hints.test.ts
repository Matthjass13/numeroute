import { describe, expect, it } from 'vitest';
import { HINTS, endHint, hintTexts, lengthHint, marksAt, startHint, type Hint } from '../src/logic/hints';
import type { Puzzle } from '../src/logic/puzzle';
import { MOCKUP_GRID } from './helpers';

const SECRET = [
  { row: 1, col: 1 },
  { row: 0, col: 2 },
  { row: 1, col: 3 },
];
const PUZZLE: Puzzle = { grid: MOCKUP_GRID, target: { num: 36, den: 1 }, secret: SECRET };

describe('HINTS', () => {
  it('donne départ, arrivée puis longueur', () => {
    expect(HINTS).toEqual([startHint, endHint, lengthHint]);
  });
});

describe('hintTexts', () => {
  it('renvoie les textes des indices déjà donnés', () => {
    expect(hintTexts(PUZZLE, 0)).toEqual([]);
    expect(hintTexts(PUZZLE, 1)).toEqual(['Départ : case orange']);
    expect(hintTexts(PUZZLE, 3)).toEqual(['Départ : case orange', 'Arrivée : case violette', 'Longueur : 3 cases']);
  });
});

describe('marksAt', () => {
  it('marque la case de départ puis celle d’arrivée', () => {
    expect(marksAt(PUZZLE, 0, SECRET[0])).toEqual([]);
    expect(marksAt(PUZZLE, 1, SECRET[0])).toEqual(['start']);
    expect(marksAt(PUZZLE, 1, SECRET[2])).toEqual([]);
    expect(marksAt(PUZZLE, 2, SECRET[2])).toEqual(['end']);
    expect(marksAt(PUZZLE, 3, { row: 4, col: 4 })).toEqual([]);
  });

  it('cumule les marques de plusieurs indices sur une même case', () => {
    const both: Puzzle = { ...PUZZLE, secret: [SECRET[0]] }; // départ = arrivée
    expect(marksAt(both, 2, SECRET[0])).toEqual(['start', 'end']);
  });

  it('accepte une autre liste d’indices', () => {
    const custom: Hint[] = [lengthHint, startHint];
    expect(hintTexts(PUZZLE, 1, custom)).toEqual(['Longueur : 3 cases']);
    expect(marksAt(PUZZLE, 1, SECRET[0], custom)).toEqual([]);
    expect(marksAt(PUZZLE, 2, SECRET[0], custom)).toEqual(['start']);
  });
});
