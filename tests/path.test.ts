import { describe, expect, it } from 'vitest';
import {
  allPositions,
  areAdjacent,
  boundingRectangle,
  canExtendPath,
  cellAt,
  isInRectangle,
  isInside,
  neighbours,
  pathToExpression,
  samePosition,
} from '../src/logic/path';
import { isDigit, isOperator } from '../src/logic/types';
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

describe('samePosition', () => {
  it('compare ligne et colonne', () => {
    expect(samePosition({ row: 1, col: 2 }, { row: 1, col: 2 })).toBe(true);
    expect(samePosition({ row: 1, col: 2 }, { row: 2, col: 1 })).toBe(false);
  });
});

describe('isInside', () => {
  it('accepte les cases de la grille, coins compris', () => {
    expect(isInside(MOCKUP_GRID, { row: 0, col: 0 })).toBe(true);
    expect(isInside(MOCKUP_GRID, { row: 4, col: 4 })).toBe(true);
  });

  it('refuse les cases en dehors', () => {
    expect(isInside(MOCKUP_GRID, { row: -1, col: 0 })).toBe(false);
    expect(isInside(MOCKUP_GRID, { row: 0, col: 5 })).toBe(false);
    expect(isInside(MOCKUP_GRID, { row: 5, col: 0 })).toBe(false);
  });
});

describe('cellAt', () => {
  it('renvoie le contenu de la case (grid[ligne][colonne])', () => {
    expect(cellAt(MOCKUP_GRID, { row: 1, col: 1 })).toBe('9');
    expect(cellAt(MOCKUP_GRID, { row: 0, col: 2 })).toBe('X');
  });
});

describe('allPositions', () => {
  it('renvoie toutes les cases, ligne par ligne', () => {
    const positions = allPositions(MOCKUP_GRID);
    expect(positions).toHaveLength(25);
    expect(positions[0]).toEqual({ row: 0, col: 0 });
    expect(positions[1]).toEqual({ row: 0, col: 1 });
    expect(positions[24]).toEqual({ row: 4, col: 4 });
  });
});

describe('neighbours', () => {
  it('renvoie les 8 voisines d’une case centrale', () => {
    const result = neighbours(MOCKUP_GRID, { row: 2, col: 2 });
    expect(result).toHaveLength(8);
    expect(result).not.toContainEqual({ row: 2, col: 2 });
  });

  it('ne renvoie que les voisines dans la grille pour un coin ou un bord', () => {
    expect(neighbours(MOCKUP_GRID, { row: 0, col: 0 })).toHaveLength(3);
    expect(neighbours(MOCKUP_GRID, { row: 4, col: 2 })).toHaveLength(5);
  });
});

describe('isDigit / isOperator', () => {
  it('reconnaît les chiffres', () => {
    expect(isDigit('0')).toBe(true);
    expect(isDigit('9')).toBe(true);
    expect(isDigit('+')).toBe(false);
    expect(isDigit('12')).toBe(false);
  });

  it('reconnaît les opérateurs', () => {
    for (const op of ['+', '-', 'X', ':']) expect(isOperator(op)).toBe(true);
    expect(isOperator('5')).toBe(false);
    expect(isOperator('x')).toBe(false);
  });
});

describe('boundingRectangle / isInRectangle', () => {
  const path = [
    { row: 1, col: 1 },
    { row: 0, col: 2 },
    { row: 1, col: 3 },
  ];

  it('renvoie le plus petit rectangle contenant le chemin', () => {
    expect(boundingRectangle(path)).toEqual({ top: 0, bottom: 1, left: 1, right: 3 });
    expect(boundingRectangle([{ row: 2, col: 4 }])).toEqual({ top: 2, bottom: 2, left: 4, right: 4 });
  });

  it('isInRectangle compte les bords comme dedans', () => {
    const rect = boundingRectangle(path);
    expect(isInRectangle(rect, { row: 0, col: 1 })).toBe(true); // coin
    expect(isInRectangle(rect, { row: 1, col: 2 })).toBe(true);
    expect(isInRectangle(rect, { row: 2, col: 2 })).toBe(false);
    expect(isInRectangle(rect, { row: 0, col: 0 })).toBe(false);
  });
});
