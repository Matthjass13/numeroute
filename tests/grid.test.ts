import { describe, expect, it } from 'vitest';
import { generateGrid } from '../src/logic/grid';
import { DIGITS, OPERATORS, POWERS, WALL, isOperator, isPower } from '../src/logic/types';
import { seededRandom } from './helpers';

const ALLOWED: readonly string[] = [...DIGITS, ...OPERATORS, ...POWERS, '(', ')', WALL];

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

  it('ne contient que des chiffres, des opérateurs, des puissances et des murs', () => {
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

  it('utilise par défaut les réglages de DEFAULT_CONFIG (5 × 5, 5 murs, 60 % de chiffres parmi les 20 autres cases, dont 2 puissances)', () => {
    const grid = generateGrid({ random: seededRandom(1) });
    expect(grid).toHaveLength(5);
    expect(countWalls(grid)).toBe(5);
    expect(countDigits(grid)).toBe(10);
    expect(grid.flat().filter(isPower)).toHaveLength(2);
  });

  it("n'utilise que les opérateurs demandés", () => {
    for (let seed = 1; seed <= 10; seed++) {
      const grid = generateGrid({ size: 5, random: seededRandom(seed), operators: ['+', '-'] });
      for (const cell of grid.flat()) expect(['+', '-', ...DIGITS, ...POWERS, '(', ')', WALL]).toContain(cell);
    }
  });

  const countDigits = (grid: string[][]): number =>
    grid.flat().filter((cell) => (DIGITS as readonly string[]).includes(cell)).length;
  const countWalls = (grid: string[][]): number => grid.flat().filter((cell) => cell === WALL).length;

  it('place environ digitProportion de chiffres (arrondi inférieur)', () => {
    const noPowers = { powers: 0 };
    expect(countDigits(generateGrid({ size: 3, random: seededRandom(1), digitProportion: 0.5, walls: 0, ...noPowers }))).toBe(4); // ⌊4,5⌋
    expect(countDigits(generateGrid({ size: 5, random: seededRandom(1), digitProportion: 0.6, walls: 0, ...noPowers }))).toBe(15);
    // Avec des murs, la proportion porte sur les autres cases : 3 × 3 - 3 murs = 6 cases → 3 chiffres
    expect(countDigits(generateGrid({ size: 3, random: seededRandom(1), digitProportion: 0.5, walls: 3, ...noPowers }))).toBe(3);
  });

  it('place au moins minDigits chiffres (bug n° 2)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const random = seededRandom(seed);
      expect(countDigits(generateGrid({ size: 3, random, digitProportion: 0.5, minDigits: 5 }))).toBe(5); // chemin de 9 cases
      expect(countDigits(generateGrid({ size: 4, random, digitProportion: 0.1, minDigits: 8 }))).toBe(8);
    }
    // minDigits plus petit que la proportion : sans effet.
    expect(countDigits(generateGrid({ size: 5, random: seededRandom(1), digitProportion: 0.6, minDigits: 3, powers: 0 }))).toBe(12);
  });

  describe('puissances', () => {
    const countPowers = (grid: string[][]): number => grid.flat().filter(isPower).length;

    it('place par défaut 2 puissances', () => {
      for (let seed = 1; seed <= 10; seed++) expect(countPowers(generateGrid({ random: seededRandom(seed) }))).toBe(2);
    });

    const countOperators = (grid: string[][]): number => grid.flat().filter(isOperator).length;

    it('place le nombre de puissances demandé (powers), 0 compris, à la place de chiffres', () => {
      const without = generateGrid({ size: 5, random: seededRandom(1), powers: 0 });
      expect(countPowers(without)).toBe(0);
      expect(countDigits(without)).toBe(12);
      const grid = generateGrid({ size: 5, random: seededRandom(1), powers: 4 });
      expect(countPowers(grid)).toBe(4);
      expect(countDigits(grid)).toBe(8); // 12 - 4
      expect(countOperators(grid)).toBe(countOperators(without)); // les opérateurs ne changent pas
    });

    it('tire des carrés et des cubes', () => {
      const all = new Set([1, 2, 3, 4, 5, 6, 7, 8].flatMap((seed) => generateGrid({ random: seededRandom(seed) }).flat().filter(isPower)));
      expect([...all].sort()).toEqual(['²', '³']);
    });

    it('garde toujours au moins minDigits chiffres (moins de puissances sinon)', () => {
      // 3 × 3 sans murs, 50 % : 4 cases de chiffres ; minDigits 3 → une seule puissance possible
      const grid = generateGrid({ size: 3, random: seededRandom(1), walls: 0, digitProportion: 0.5, minDigits: 3, powers: 5 });
      expect(countPowers(grid)).toBe(1);
      expect(countDigits(grid)).toBe(3);
    });
  });

  describe('parenthèses', () => {
    const count = (grid: string[][], c: string): number => grid.flat().filter((cell) => cell === c).length;

    it('place par défaut une paire « ( » / « ) »', () => {
      for (let seed = 1; seed <= 10; seed++) {
        const grid = generateGrid({ random: seededRandom(seed) });
        expect(count(grid, '(')).toBe(1);
        expect(count(grid, ')')).toBe(1);
      }
    });

    it('place le nombre de paires demandé (parentheses), à la place d’opérateurs', () => {
      const without = generateGrid({ size: 5, random: seededRandom(1), parentheses: 0 });
      expect(count(without, '(') + count(without, ')')).toBe(0);
      const grid = generateGrid({ size: 5, random: seededRandom(1), parentheses: 2 });
      expect(count(grid, '(')).toBe(2);
      expect(count(grid, ')')).toBe(2);
      expect(countDigits(grid)).toBe(countDigits(without)); // les chiffres ne changent pas
    });

    it('laissent toujours au moins 2 opérateurs (MIN_OPERATORS)', () => {
      for (let seed = 1; seed <= 20; seed++) {
        const grid = generateGrid({ size: 3, random: seededRandom(seed) }); // 3 murs, 3 cases de chiffres, 3 autres
        expect(grid.flat().filter(isOperator).length).toBeGreaterThanOrEqual(2);
      }
    });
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
