import { describe, expect, it } from 'vitest';
import { createPuzzle } from '../src/logic/puzzle';
import { DEFAULT_CONFIG, type GameConfig } from '../src/logic/config';
import { evaluate } from '../src/logic/expression';
import { equals } from '../src/logic/fraction';
import { areAdjacent, pathToExpression, samePosition } from '../src/logic/path';
import { isAcceptableTarget } from '../src/logic/target';
import { isOperator, isWall } from '../src/logic/types';
import { seededRandom } from './helpers';

const withGrid = (grid: Partial<GameConfig['grid']>): GameConfig => ({
  ...DEFAULT_CONFIG,
  grid: { ...DEFAULT_CONFIG.grid, ...grid },
});

describe('createPuzzle', () => {
  it('crée une grille de la taille demandée', () => {
    for (const size of [3, 4, 5]) {
      const { grid } = createPuzzle(withGrid({ size }), seededRandom(size));
      expect(grid).toHaveLength(size);
      for (const row of grid) expect(row).toHaveLength(size);
    }
  });

  it('la cible est la valeur du chemin secret, et une bonne cible', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { grid, target, secret } = createPuzzle(DEFAULT_CONFIG, seededRandom(seed));
      const value = evaluate(pathToExpression(grid, secret));
      expect(value).not.toBeNull();
      expect(equals(value!, target)).toBe(true);
      expect(isAcceptableTarget(grid, target, DEFAULT_CONFIG.target)).toBe(true);
    }
  });

  it('le chemin secret est un vrai chemin, de longueur permise', () => {
    const { minLength, maxLength } = DEFAULT_CONFIG.secret;
    for (let seed = 1; seed <= 20; seed++) {
      const { secret } = createPuzzle(DEFAULT_CONFIG, seededRandom(seed));
      expect(secret.length).toBeGreaterThanOrEqual(minLength);
      expect(secret.length).toBeLessThanOrEqual(maxLength);
      for (let i = 1; i < secret.length; i++) expect(areAdjacent(secret[i - 1], secret[i])).toBe(true);
      for (let i = 0; i < secret.length; i++) {
        for (let j = i + 1; j < secret.length; j++) expect(samePosition(secret[i], secret[j])).toBe(false);
      }
    }
  });

  it('la grille a size murs par défaut, et le chemin secret n’en traverse aucun', () => {
    for (const size of [3, 4, 5]) {
      for (let seed = 1; seed <= 10; seed++) {
        const { grid, secret } = createPuzzle(withGrid({ size }), seededRandom(seed));
        expect(grid.flat().filter(isWall)).toHaveLength(size);
        for (const pos of secret) expect(isWall(grid[pos.row][pos.col])).toBe(false);
      }
    }
  });

  it('walls règle le nombre de murs', () => {
    for (const walls of [0, 8]) {
      const { grid } = createPuzzle(withGrid({ walls }), seededRandom(walls + 1));
      expect(grid.flat().filter(isWall)).toHaveLength(walls);
    }
  });

  it('même graine → même énigme', () => {
    expect(createPuzzle(DEFAULT_CONFIG, seededRandom(42))).toEqual(createPuzzle(DEFAULT_CONFIG, seededRandom(42)));
  });

  it("n'utilise que les opérateurs des réglages", () => {
    const config = withGrid({ operators: ['+', '-'] });
    for (let seed = 1; seed <= 10; seed++) {
      const { grid, target } = createPuzzle(config, seededRandom(seed));
      for (const cell of grid.flat()) if (isOperator(cell)) expect(['+', '-']).toContain(cell);
      expect(target.den).toBe(1); // ni x ni : → toujours un entier
    }
  });

  it('lève une erreur si les réglages sont impossibles à satisfaire', () => {
    const impossible: GameConfig = { ...DEFAULT_CONFIG, target: { limit: -1, maxDenominator: 10 } };
    expect(() => createPuzzle(impossible, seededRandom(1), 3)).toThrow();
  });
});
