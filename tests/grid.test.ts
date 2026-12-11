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

  const countDigits = (grid: string[][]): number =>
    grid.flat().filter((cell) => (DIGITS as readonly string[]).includes(cell)).length;

  it('place environ numberProportion de chiffres (arrondi inférieur)', () => {
    expect(countDigits(generateGrid(3, seededRandom(1), 0.5))).toBe(4); // ⌊4,5⌋
    expect(countDigits(generateGrid(5, seededRandom(1), 0.6))).toBe(15);
  });

  it('place au moins minDigits chiffres (bug n° 2)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      expect(countDigits(generateGrid(3, seededRandom(seed), 0.5, 5))).toBe(5); // chemin de 9 cases
      expect(countDigits(generateGrid(4, seededRandom(seed), 0.1, 8))).toBe(8);
    }
    // minDigits plus petit que la proportion : sans effet.
    expect(countDigits(generateGrid(5, seededRandom(1), 0.6, 3))).toBe(15);
  });
});
