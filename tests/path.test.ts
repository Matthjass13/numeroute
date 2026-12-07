import { describe, expect, it } from 'vitest';
import { areAdjacent, canExtendPath, pathToExpression } from '../src/logic/path';
import { MOCKUP_GRID } from './helpers';

describe('areAdjacent', () => {
  it('accepte les voisines horizontales et verticales', () => {
    expect(areAdjacent({ row: 2, col: 2 }, { row: 2, col: 3 })).toBe(true);
    expect(areAdjacent({ row: 2, col: 2 }, { row: 1, col: 2 })).toBe(true);
  });

  it('accepte les voisines en diagonale', () => {
    expect(areAdjacent({ row: 2, col: 2 }, { row: 1, col: 1 })).toBe(true);
    expect(areAdjacent({ row: 2, col: 2 }, { row: 3, col: 1 })).toBe(true);
  });

  it("refuse une case avec elle-même", () => {
    expect(areAdjacent({ row: 2, col: 2 }, { row: 2, col: 2 })).toBe(false);
  });

  it('refuse les cases éloignées', () => {
    expect(areAdjacent({ row: 0, col: 0 }, { row: 0, col: 2 })).toBe(false);
    expect(areAdjacent({ row: 0, col: 0 }, { row: 2, col: 1 })).toBe(false);
  });
});

describe('canExtendPath', () => {
  it("accepte n'importe quelle case pour un chemin vide", () => {
    expect(canExtendPath([], { row: 4, col: 4 })).toBe(true);
  });

  it('accepte une voisine de la dernière case', () => {
    expect(canExtendPath([{ row: 0, col: 0 }, { row: 1, col: 1 }], { row: 2, col: 2 })).toBe(true);
  });

  it("refuse une case qui n'est pas voisine de la dernière", () => {
    expect(canExtendPath([{ row: 0, col: 0 }, { row: 1, col: 1 }], { row: 3, col: 3 })).toBe(false);
  });

  it('refuse une case déjà utilisée', () => {
    expect(canExtendPath([{ row: 0, col: 0 }, { row: 1, col: 1 }], { row: 0, col: 0 })).toBe(false);
  });
});

describe('pathToExpression', () => {
  it("reconstitue l'expression des mockups", () => {
    const path = [
      { row: 1, col: 1 }, // 9
      { row: 0, col: 2 }, // X
      { row: 1, col: 3 }, // 4
      { row: 2, col: 3 }, // +
      { row: 2, col: 2 }, // 3
      { row: 3, col: 2 }, // 0
    ];
    expect(pathToExpression(MOCKUP_GRID, path)).toBe('9X4+30');
  });

  it('renvoie une chaîne vide pour un chemin vide', () => {
    expect(pathToExpression(MOCKUP_GRID, [])).toBe('');
  });
});
