import { describe, expect, it } from 'vitest';
import { generateGrid } from '../src/logic/grid';
import { DIGITS, OPERATORS, WALL } from '../src/logic/types';
import { seededRandom } from './helpers';

const ALLOWED: readonly string[] = [...DIGITS, ...OPERATORS, WALL];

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

  it('ne contient que des chiffres, des opérateurs et des murs', () => {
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

  it('utilise par défaut les réglages de DEFAULT_CONFIG (5 × 5, 5 murs, 60 % de chiffres parmi les 20 autres cases)', () => {
    const grid = generateGrid({ random: seededRandom(1) });
    expect(grid).toHaveLength(5);
    expect(countWalls(grid)).toBe(5);
    expect(countDigits(grid)).toBe(12);
  });

  it("n'utilise que les opérateurs demandés", () => {
    for (let seed = 1; seed <= 10; seed++) {
      const grid = generateGrid({ size: 5, random: seededRandom(seed), operators: ['+', '-'] });
      for (const cell of grid.flat()) expect(['+', '-', ...DIGITS, WALL]).toContain(cell);
    }
  });

  const countDigits = (grid: string[][]): number =>
    grid.flat().filter((cell) => (DIGITS as readonly string[]).includes(cell)).length;
  const countWalls = (grid: string[][]): number => grid.flat().filter((cell) => cell === WALL).length;

  it('place environ digitProportion de chiffres (arrondi inférieur)', () => {
    expect(countDigits(generateGrid({ size: 3, random: seededRandom(1), digitProportion: 0.5, walls: 0 }))).toBe(4); // ⌊4,5⌋
    expect(countDigits(generateGrid({ size: 5, random: seededRandom(1), digitProportion: 0.6, walls: 0 }))).toBe(15);
    // Avec des murs, la proportion porte sur les autres cases : 3 × 3 - 3 murs = 6 cases → 3 chiffres
    expect(countDigits(generateGrid({ size: 3, random: seededRandom(1), digitProportion: 0.5, walls: 3 }))).toBe(3);
  });

  it('place au moins minDigits chiffres (bug n° 2)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const random = seededRandom(seed);
      expect(countDigits(generateGrid({ size: 3, random, digitProportion: 0.5, minDigits: 5 }))).toBe(5); // chemin de 9 cases
      expect(countDigits(generateGrid({ size: 4, random, digitProportion: 0.1, minDigits: 8 }))).toBe(8);
    }
    // minDigits plus petit que la proportion : sans effet.
    expect(countDigits(generateGrid({ size: 5, random: seededRandom(1), digitProportion: 0.6, minDigits: 3 }))).toBe(12);
  });

  describe('murs', () => {
    it('place par défaut autant de murs que la taille de la grille', () => {
      for (const size of [3, 4, 5]) {
        expect(countWalls(generateGrid({ size, random: seededRandom(size) }))).toBe(size);
      }
    });

    it('place le nombre de murs demandé (walls), 0 compris', () => {
      expect(countWalls(generateGrid({ size: 5, random: seededRandom(1), walls: 0 }))).toBe(0);
      expect(countWalls(generateGrid({ size: 5, random: seededRandom(1), walls: 8 }))).toBe(8);
    });

    it('place les murs au hasard', () => {
      const wallPositions = (seed: number) =>
        generateGrid({ size: 5, random: seededRandom(seed) })
          .flat()
          .map((cell, i) => (cell === WALL ? i : -1))
          .filter((i) => i >= 0)
          .join(',');
      const layouts = new Set([1, 2, 3, 4, 5, 6, 7, 8].map(wallPositions));
      expect(layouts.size).toBeGreaterThan(1);
    });

    it('retire des murs s’ils ne laissent pas la place aux minDigits chiffres', () => {
      const grid = generateGrid({ size: 3, random: seededRandom(1), walls: 8, minDigits: 3 });
      expect(countWalls(grid)).toBe(6);
      expect(countDigits(grid)).toBe(3);
    });
  });
});
