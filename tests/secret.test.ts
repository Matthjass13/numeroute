import { describe, expect, it } from 'vitest';
import { pickSecretPath } from '../src/logic/secret';
import { evaluate } from '../src/logic/expression';
import type { Grid, Path } from '../src/logic/types';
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

  it('donne une expression qui vaut un entier strictement positif', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const path = pickSecretPath(MOCKUP_GRID, 5, seededRandom(seed))!;
      const value = evaluate(expressionOf(MOCKUP_GRID, path));
      expect(value).not.toBeNull();
      expect(Number.isInteger(value)).toBe(true);
      expect(value!).toBeGreaterThan(0);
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
