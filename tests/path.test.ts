import { describe, expect, it } from 'vitest';
import {
  allPositions,
  areAdjacent,
  boundingRectangle,
  canExtendPath,
  cellAt,
  isInRectangle,
  isInside,
  isOpen,
  neighbours,
  openPositions,
  pathToExpression,
  samePosition,
} from '../src/logic/path';
import { isDigit, isOperator, isWall, WALL, type Grid } from '../src/logic/types';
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
      { row: 0, col: 2 }, // x
      { row: 1, col: 3 }, // 4
      { row: 2, col: 3 }, // +
      { row: 2, col: 2 }, // 3
      { row: 3, col: 2 }, // 0
    ];
    expect(pathToExpression(MOCKUP_GRID, path)).toBe('9x4+30');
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
    expect(cellAt(MOCKUP_GRID, { row: 0, col: 2 })).toBe('x');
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
    for (const op of ['+', '-', 'x', ':']) expect(isOperator(op)).toBe(true);
    expect(isOperator('5')).toBe(false);
    expect(isOperator('X')).toBe(false); // X majuscule : plus un opérateur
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

describe('murs', () => {
  /** Grille 3 × 3 avec deux murs : au centre et en haut à droite. */
  const WALLED: Grid = [
    ['1', '+', WALL],
    ['2', WALL, '3'],
    ['-', '4', 'x'],
  ];

  it('isWall ne reconnaît que les murs', () => {
    expect(isWall(WALL)).toBe(true);
    expect(isWall('1')).toBe(false);
    expect(isWall('+')).toBe(false);
    expect(isDigit(WALL)).toBe(false);
    expect(isOperator(WALL)).toBe(false);
  });

  it('isOpen : dans la grille et pas un mur', () => {
    expect(isOpen(WALLED, { row: 0, col: 0 })).toBe(true);
    expect(isOpen(WALLED, { row: 1, col: 1 })).toBe(false);
    expect(isOpen(WALLED, { row: 0, col: 2 })).toBe(false);
    expect(isOpen(WALLED, { row: 3, col: 0 })).toBe(false); // hors grille
  });

  it('openPositions : toutes les cases sauf les murs', () => {
    expect(allPositions(WALLED)).toHaveLength(9);
    expect(openPositions(WALLED)).toHaveLength(7);
    expect(openPositions(WALLED)).not.toContainEqual({ row: 1, col: 1 });
  });

  it('neighbours ne renvoie jamais un mur', () => {
    // Le 1 en haut à gauche : voisines +, 2 (le centre est un mur)
    expect(neighbours(WALLED, { row: 0, col: 0 })).toEqual([
      { row: 0, col: 1 },
      { row: 1, col: 0 },
    ]);
    for (const pos of allPositions(WALLED)) {
      for (const n of neighbours(WALLED, pos)) expect(isWall(cellAt(WALLED, n))).toBe(false);
    }
  });
});

describe('cases hexagonales (colonnes impaires décalées vers le bas)', () => {
  const sorted = (positions: { row: number; col: number }[]) =>
    positions.map((p) => `${p.row},${p.col}`).sort();

  it('colonne paire : voisines du dessus et du dessous, lignes r-1 et r dans les colonnes voisines', () => {
    expect(sorted(neighbours(MOCKUP_GRID, { row: 2, col: 2 }, 'hex'))).toEqual(
      sorted([
        { row: 1, col: 2 }, { row: 3, col: 2 },
        { row: 1, col: 1 }, { row: 2, col: 1 },
        { row: 1, col: 3 }, { row: 2, col: 3 },
      ]),
    );
  });

  it('colonne impaire : lignes r et r+1 dans les colonnes voisines', () => {
    expect(sorted(neighbours(MOCKUP_GRID, { row: 2, col: 1 }, 'hex'))).toEqual(
      sorted([
        { row: 1, col: 1 }, { row: 3, col: 1 },
        { row: 2, col: 0 }, { row: 3, col: 0 },
        { row: 2, col: 2 }, { row: 3, col: 2 },
      ]),
    );
  });

  it('au plus 6 voisines ; moins au bord', () => {
    for (const pos of allPositions(MOCKUP_GRID)) {
      expect(neighbours(MOCKUP_GRID, pos, 'hex').length).toBeLessThanOrEqual(6);
    }
    expect(neighbours(MOCKUP_GRID, { row: 0, col: 0 }, 'hex')).toHaveLength(2); // dessous et (0, 1)
    expect(neighbours(MOCKUP_GRID, { row: 4, col: 1 }, 'hex')).toHaveLength(3); // dessus, (4, 0) et (4, 2)
  });

  it('le voisinage est symétrique', () => {
    for (const a of allPositions(MOCKUP_GRID)) {
      for (const b of allPositions(MOCKUP_GRID)) {
        expect(areAdjacent(a, b, 'hex'), `${a.row},${a.col} / ${b.row},${b.col}`).toBe(areAdjacent(b, a, 'hex'));
      }
    }
  });

  it('pas de « diagonale » carrée : (2, 2) et (3, 1) ne sont pas voisines', () => {
    expect(areAdjacent({ row: 2, col: 2 }, { row: 3, col: 1 })).toBe(true);
    expect(areAdjacent({ row: 2, col: 2 }, { row: 3, col: 1 }, 'hex')).toBe(false);
    expect(canExtendPath([{ row: 2, col: 2 }], { row: 3, col: 1 }, 'hex')).toBe(false);
    expect(canExtendPath([{ row: 2, col: 2 }], { row: 2, col: 1 }, 'hex')).toBe(true);
  });
});
