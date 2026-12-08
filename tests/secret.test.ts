import { describe, expect, it } from 'vitest';
import { candidatePositions, isAllowedNext, pickSecretPath } from '../src/logic/secret';
import { evaluate } from '../src/logic/expression';
import type { Grid, Path, Position } from '../src/logic/types';
import { MOCKUP_GRID, seededRandom } from './helpers';

/** Vérifie qu'un chemin est bien formé, indépendamment de ton code de path.ts. */
function expectValidPath(grid: Grid, path: Path): void {
  const seen = new Set<string>();
  path.forEach((pos, i) => {
    expect(pos.row).toBeGreaterThanOrEqual(0);
    expect(pos.row).toBeLessThan(grid.length);
    expect(pos.col).toBeGreaterThanOrEqual(0);
    expect(pos.col).toBeLessThan(grid.length);

    const key = `${pos.row},${pos.col}`;
    expect(seen.has(key), `case ${key} utilisée deux fois`).toBe(false);
    seen.add(key);

    if (i > 0) {
      const prev = path[i - 1];
      const dr = Math.abs(pos.row - prev.row);
      const dc = Math.abs(pos.col - prev.col);
      expect(dr <= 1 && dc <= 1, `case ${key} non voisine de la précédente`).toBe(true);
    }
  });
}

function expressionOf(grid: Grid, path: Path): string {
  return path.map((p) => grid[p.row][p.col]).join('');
}

describe('pickSecretPath', () => {
  it.each([3, 5, 7])('trouve un chemin valide de %i cases', (length) => {
    const path = pickSecretPath(MOCKUP_GRID, length, seededRandom(length));
    expect(path).not.toBeNull();
    expect(path).toHaveLength(length);
    expectValidPath(MOCKUP_GRID, path!);
  });

  it('donne une expression valide (valeur négative ou fractionnaire acceptée)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const path = pickSecretPath(MOCKUP_GRID, 5, seededRandom(seed))!;
      const value = evaluate(expressionOf(MOCKUP_GRID, path));
      expect(value).not.toBeNull();
    }
  });

  it("renvoie null quand aucun chemin n'est possible", () => {
    const onlyOperators: Grid = [
      ['+', '-', 'X'],
      [':', '+', '-'],
      ['X', ':', '+'],
    ];
    expect(pickSecretPath(onlyOperators, 3, seededRandom(1))).toBeNull();
  });
});

describe('pickSecretPath (cas difficiles pour un tirage au hasard)', () => {
  it('trouve un chemin même quand il en existe très peu', () => {
    // Seuls chemins valides de 5 cases : 1+2+3 et 3+2+1 (en diagonale).
    const rare: Grid = [
      ['1', '+', '+', '+', '+'],
      ['+', '+', '+', '+', '+'],
      ['+', '+', '2', '+', '+'],
      ['+', '+', '+', '+', '+'],
      ['+', '+', '+', '+', '3'],
    ];
    for (let seed = 1; seed <= 10; seed++) {
      const path = pickSecretPath(rare, 5, seededRandom(seed));
      expect(path).not.toBeNull();
      expectValidPath(rare, path!);
      expect(['1+2+3', '3+2+1']).toContain(expressionOf(rare, path!));
    }
  });

  it('peut commencer par un signe -', () => {
    // Seul chemin valide de 2 cases : -5.
    const grid: Grid = [
      ['-', '5'],
      ['+', 'X'],
    ];
    const path = pickSecretPath(grid, 2, seededRandom(1));
    expect(path).not.toBeNull();
    expect(expressionOf(grid, path!)).toBe('-5');
  });

  it('renvoie null quand il y a des chiffres mais aucune expression valide', () => {
    const zeros: Grid = [
      ['0', '0'],
      ['0', '0'],
    ];
    expect(pickSecretPath(zeros, 2, seededRandom(1))).toBeNull(); // "00" est interdit
  });
});

/**
 * Grille d'une seule ligne contenant chaque symbole une fois.
 * isAllowedNext ne vérifie pas le voisinage : on peut donc enchaîner n'importe quelles cases.
 */
const SYMBOLS = ['0', '1', '5', '+', '-', 'X', ':'] as const;
const LINE: Grid = [[...SYMBOLS]];
const at = (symbol: (typeof SYMBOLS)[number]): Position => ({ row: 0, col: SYMBOLS.indexOf(symbol) });
const pathOf = (...symbols: (typeof SYMBOLS)[number][]): Path => symbols.map(at);

describe('isAllowedNext', () => {
  it('1. première case : un chiffre ou le signe -', () => {
    expect(isAllowedNext(LINE, [], at('5'), 3)).toBe(true);
    expect(isAllowedNext(LINE, [], at('0'), 3)).toBe(true);
    expect(isAllowedNext(LINE, [], at('-'), 3)).toBe(true);
    expect(isAllowedNext(LINE, [], at('+'), 3)).toBe(false);
    expect(isAllowedNext(LINE, [], at('X'), 3)).toBe(false);
    expect(isAllowedNext(LINE, [], at(':'), 3)).toBe(false);
  });

  it('2. dernière case : un chiffre', () => {
    expect(isAllowedNext(LINE, pathOf('1'), at('5'), 2)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('1'), at('+'), 2)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('1', '+'), at('5'), 3)).toBe(true);
    // un chemin d'une seule case ne peut pas être juste « - »
    expect(isAllowedNext(LINE, [], at('-'), 1)).toBe(false);
    expect(isAllowedNext(LINE, [], at('5'), 1)).toBe(true);
  });

  it('3. après un opérateur : un chiffre', () => {
    expect(isAllowedNext(LINE, pathOf('1', '+'), at('5'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('1', '+'), at('-'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('1', '+'), at('X'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('-'), at('5'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('-'), at('-'), 5)).toBe(false);
  });

  it('après un chiffre : un chiffre ou un opérateur', () => {
    expect(isAllowedNext(LINE, pathOf('1'), at('5'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('1'), at('-'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('1'), at(':'), 5)).toBe(true);
  });

  it('4. après un 0 qui commence un nombre : un opérateur', () => {
    expect(isAllowedNext(LINE, pathOf('0'), at('5'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('0'), at('0'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('0'), at('+'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('1', '+', '0'), at('1'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('1', '+', '0'), at('X'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('-', '0'), at('5'), 5)).toBe(false);
  });

  it('un 0 à l’intérieur d’un nombre est accepté', () => {
    expect(isAllowedNext(LINE, pathOf('1', '0'), at('5'), 5)).toBe(true); // 105
    expect(isAllowedNext(LINE, pathOf('1', '0'), at('0'), 5)).toBe(true); // 100
    expect(isAllowedNext(LINE, pathOf('5', '0', '0'), at('1'), 5)).toBe(true); // 5001
  });

  it('5. après « : » : pas de 0', () => {
    expect(isAllowedNext(LINE, pathOf('5', ':'), at('0'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('5', ':'), at('1'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('5', 'X'), at('0'), 5)).toBe(true);
  });
});

describe('candidatePositions', () => {
  const grid: Grid = [
    ['1', '+', '0'],
    ['-', 'X', '2'],
    [':', '5', '3'],
  ];

  it('chemin vide : toutes les cases qui peuvent commencer (chiffre ou -)', () => {
    const result = candidatePositions(grid, [], 3);
    expect(result).toHaveLength(6);
    expect(result).toEqual(
      expect.arrayContaining([
        { row: 0, col: 0 }, // 1
        { row: 0, col: 2 }, // 0
        { row: 1, col: 0 }, // -
        { row: 1, col: 2 }, // 2
        { row: 2, col: 1 }, // 5
        { row: 2, col: 2 }, // 3
      ]),
    );
  });

  it('sinon : voisines libres de la dernière case, autorisées par isAllowedNext', () => {
    // Depuis le 1 en haut à gauche : ses 3 voisines sont des opérateurs, autorisés après un chiffre.
    const fromOne = candidatePositions(grid, [{ row: 0, col: 0 }], 4);
    expect(fromOne).toHaveLength(3);
    expect(fromOne).toEqual(
      expect.arrayContaining([
        { row: 0, col: 1 },
        { row: 1, col: 0 },
        { row: 1, col: 1 },
      ]),
    );

    // Après « 1+ » : seulement les chiffres voisins du +, sans revenir sur le 1.
    const afterPlus = candidatePositions(grid, [{ row: 0, col: 0 }, { row: 0, col: 1 }], 4);
    expect(afterPlus).toHaveLength(2);
    expect(afterPlus).toEqual(
      expect.arrayContaining([
        { row: 0, col: 2 }, // 0
        { row: 1, col: 2 }, // 2
      ]),
    );
  });
});
