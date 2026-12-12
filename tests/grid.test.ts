import { describe, expect, it } from 'vitest';
import { generateGrid } from '../src/logic/grid';
import { DIGITS, OPERATORS } from '../src/logic/types';
import { seededRandom } from './helpers';

const ALLOWED: readonly string[] = [...DIGITS, ...OPERATORS];

describe('generateGrid', () => {
  it('crée une grille 5 × 5', () => {
    const grid = generateGrid({ size: 5 });
    expect(grid).toHaveLength(5);
    for (const row of grid) expect(row).toHaveLength(5);
  });

  it('respecte la taille demandée', () => {
    const grid = generateGrid({ size: 3 });
    expect(grid).toHaveLength(3);
    for (const row of grid) expect(row).toHaveLength(3);
  });

  it('ne contient que des chiffres et des opérateurs', () => {
    const grid = generateGrid({ size: 5 });
    for (const row of grid) {
      for (const cell of row) expect(ALLOWED).toContain(cell);
    }
  });

  it('utilise le générateur aléatoire fourni (même graine → même grille)', () => {
    expect(generateGrid({ size: 5, random: seededRandom(42) })).toEqual(
      generateGrid({ size: 5, random: seededRandom(42) }),
    );
  });

  it('utilise par défaut les réglages de DEFAULT_CONFIG (5 × 5, 60 % de chiffres)', () => {
    const grid = generateGrid({ random: seededRandom(1) });
    expect(grid).toHaveLength(5);
    expect(countDigits(grid)).toBe(15);
  });

  it("n'utilise que les opérateurs demandés", () => {
    for (let seed = 1; seed <= 10; seed++) {
      const grid = generateGrid({ size: 5, random: seededRandom(seed), operators: ['+', '-'] });
      for (const cell of grid.flat()) expect(['+', '-', ...DIGITS]).toContain(cell);
    }
  });

  const countDigits = (grid: string[][]): number =>
    grid.flat().filter((cell) => (DIGITS as readonly string[]).includes(cell)).length;

  it('place environ digitProportion de chiffres (arrondi inférieur)', () => {
    expect(countDigits(generateGrid({ size: 3, random: seededRandom(1), digitProportion: 0.5 }))).toBe(4); // ⌊4,5⌋
    expect(countDigits(generateGrid({ size: 5, random: seededRandom(1), digitProportion: 0.6 }))).toBe(15);
  });

  it('place au moins minDigits chiffres (bug n° 2)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const random = seededRandom(seed);
      expect(countDigits(generateGrid({ size: 3, random, digitProportion: 0.5, minDigits: 5 }))).toBe(5); // chemin de 9 cases
      expect(countDigits(generateGrid({ size: 4, random, digitProportion: 0.1, minDigits: 8 }))).toBe(8);
    }
    // minDigits plus petit que la proportion : sans effet.
    expect(countDigits(generateGrid({ size: 5, random: seededRandom(1), digitProportion: 0.6, minDigits: 3 }))).toBe(15);
  });
});
