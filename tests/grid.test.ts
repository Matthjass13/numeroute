import { describe, expect, it } from 'vitest';
import { generateGrid } from '../src/logic/grid';
import { DIGITS, OPERATORS } from '../src/logic/types';
import { seededRandom } from './helpers';

const ALLOWED: readonly string[] = [...DIGITS, ...OPERATORS];

describe('generateGrid', () => {
  it('crée une grille 5 × 5', () => {
    const grid = generateGrid(5);
    expect(grid).toHaveLength(5);
    for (const row of grid) expect(row).toHaveLength(5);
  });

  it('respecte la taille demandée', () => {
    const grid = generateGrid(3);
    expect(grid).toHaveLength(3);
    for (const row of grid) expect(row).toHaveLength(3);
  });

  it('ne contient que des chiffres et des opérateurs', () => {
    const grid = generateGrid(5);
    for (const row of grid) {
      for (const cell of row) expect(ALLOWED).toContain(cell);
    }
  });

  it('utilise le générateur aléatoire fourni (même graine → même grille)', () => {
    expect(generateGrid(5, seededRandom(42))).toEqual(generateGrid(5, seededRandom(42)));
  });
});
