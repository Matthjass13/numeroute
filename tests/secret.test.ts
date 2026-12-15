import { describe, expect, it } from 'vitest';
import {
  candidatePositions,
  isAcceptableSecret,
  isAllowedNext,
  pickSecretLength,
  pickSecretPath,
} from '../src/logic/secret';
import { evaluate } from '../src/logic/expression';
import { DEFAULT_CONFIG, type GameConfig } from '../src/logic/config';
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

  it('respecte les règles du chemin secret (nombres ≤ 2 chiffres, 1 à 4 opérateurs, bonne cible)', () => {
    for (const length of [3, 5, 7, 9, 11]) {
      for (let seed = 1; seed <= 5; seed++) {
        const path = pickSecretPath(MOCKUP_GRID, length, seededRandom(seed));
        expect(path, `longueur ${length}, graine ${seed}`).not.toBeNull();
        const expression = expressionOf(MOCKUP_GRID, path!);
        const body = expression.startsWith('-') ? expression.slice(1) : expression;
        const operators = body.replace(/[0-9]/g, '').length;
        expect(operators, expression).toBeGreaterThanOrEqual(1);
        expect(operators, expression).toBeLessThanOrEqual(4);
        expect(/[0-9]{3}/.test(expression), expression).toBe(false);
        const value = evaluate(expression)!;
        expect(Math.abs(value.num), expression).toBeLessThanOrEqual(100);
        expect(value.den, expression).toBeLessThanOrEqual(10);
      }
    }
  });

  it("renvoie null quand aucun chemin n'est possible", () => {
    const onlyOperators: Grid = [
      ['+', '-', 'x'],
      [':', '+', '-'],
      ['x', ':', '+'],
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
    // Seuls chemins valides de 4 cases : -5x3 et -3x5 (= -15).
    const grid: Grid = [
      ['-', '5'],
      ['x', '3'],
    ];
    for (let seed = 1; seed <= 5; seed++) {
      const path = pickSecretPath(grid, 4, seededRandom(seed));
      expect(path).not.toBeNull();
      expect(['-5x3', '-3x5']).toContain(expressionOf(grid, path!));
    }
  });

  it('renvoie null quand tous les chemins donnent une cible triviale', () => {
    // Chemins valides de 3 cases : 2x1, 1x2, 1x1 → 2 ou 1, déjà écrits dans la grille.
    const grid: Grid = [
      ['2', '1'],
      ['x', '1'],
    ];
    expect(pickSecretPath(grid, 3, seededRandom(1))).toBeNull();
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
const SYMBOLS = ['0', '1', '5', '+', '-', 'x', ':', '²', '³', '(', ')'] as const;
const LINE: Grid = [[...SYMBOLS]];
const at = (symbol: (typeof SYMBOLS)[number]): Position => ({ row: 0, col: SYMBOLS.indexOf(symbol) });
const pathOf = (...symbols: (typeof SYMBOLS)[number][]): Path => symbols.map(at);

describe('isAllowedNext', () => {
  it('1. première case : un chiffre ou le signe -', () => {
    expect(isAllowedNext(LINE, [], at('5'), 3)).toBe(true);
    expect(isAllowedNext(LINE, [], at('0'), 3)).toBe(false); // nombre 0 interdit (5 bis)
    expect(isAllowedNext(LINE, [], at('-'), 3)).toBe(true);
    expect(isAllowedNext(LINE, [], at('+'), 3)).toBe(false);
    expect(isAllowedNext(LINE, [], at('x'), 3)).toBe(false);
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
    expect(isAllowedNext(LINE, pathOf('1', '+'), at('x'), 5)).toBe(false);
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
    expect(isAllowedNext(LINE, pathOf('1', '+', '0'), at('x'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('-', '0'), at('5'), 5)).toBe(false);
  });

  it('un 0 en deuxième chiffre d’un nombre est accepté', () => {
    expect(isAllowedNext(LINE, pathOf('1'), at('0'), 5)).toBe(true); // 10
    expect(isAllowedNext(LINE, pathOf('5', '+', '5'), at('0'), 5)).toBe(true); // 5+50
  });

  it('5. après « : » : pas de 0', () => {
    expect(isAllowedNext(LINE, pathOf('5', ':'), at('0'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('5', ':'), at('1'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('5', 'x'), at('0'), 5)).toBe(false); // nombre 0 interdit (5 bis)
  });

  it('5 bis. pas de nombre 0 (« 7+0 », « 3x0 », « 0+8 »), mais « 10 » permis', () => {
    expect(isAllowedNext(LINE, [], at('0'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('5', '+'), at('0'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('5', '-'), at('0'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('('), at('0'), 7)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('1'), at('0'), 5)).toBe(true); // 10
    expect(isAllowedNext(LINE, pathOf('5', '+', '1'), at('0'), 5)).toBe(true); // 5+10
  });

  it('6. pas plus de 2 chiffres par nombre', () => {
    expect(isAllowedNext(LINE, pathOf('1', '5'), at('0'), 9)).toBe(false); // 150
    expect(isAllowedNext(LINE, pathOf('1', '5'), at('1'), 9)).toBe(false); // 151
    expect(isAllowedNext(LINE, pathOf('1', '5'), at('+'), 9)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('1', '+', '5', '1'), at('5'), 9)).toBe(false); // 1+515
    expect(isAllowedNext(LINE, pathOf('1', '+', '5'), at('1'), 9)).toBe(true); // 1+51
    expect(isAllowedNext(LINE, pathOf('-', '1', '5'), at('1'), 9)).toBe(false); // -151
  });

  it('7. pas plus de 4 opérateurs (le - initial ne compte pas)', () => {
    // 4 opérateurs déjà utilisés : pas de cinquième.
    const four = pathOf('1', '+', '1', '-', '1', 'x', '1', ':', '1');
    expect(isAllowedNext(LINE, four, at('+'), 20)).toBe(false);
    expect(isAllowedNext(LINE, four, at('-'), 20)).toBe(false);
    expect(isAllowedNext(LINE, four, at('5'), 20)).toBe(true); // 2e chiffre du dernier nombre
    // 3 opérateurs : un quatrième est permis.
    const three = pathOf('1', '+', '1', '-', '1', 'x', '1');
    expect(isAllowedNext(LINE, three, at(':'), 20)).toBe(true);
    // Le « - » initial est un signe : ici 3 opérateurs seulement.
    const signed = pathOf('-', '1', '+', '1', '-', '1', 'x', '1');
    expect(isAllowedNext(LINE, signed, at(':'), 20)).toBe(true);
  });
});

describe('isAllowedNext : puissances', () => {
  it('une puissance suit un chiffre', () => {
    expect(isAllowedNext(LINE, pathOf('5'), at('²'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('5'), at('³'), 5)).toBe(true);
    expect(isAllowedNext(LINE, [], at('²'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('-'), at('²'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('5', '+'), at('²'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('5', '²'), at('³'), 5)).toBe(false);
  });

  it('carré d’un nombre à 2 chiffres permis, cube non', () => {
    expect(isAllowedNext(LINE, pathOf('1', '5'), at('²'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('1', '5'), at('³'), 5)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('1', '+', '5'), at('³'), 5)).toBe(true);
  });

  it('base d’au moins 2 (minPowerBase), carré jusqu’à 20 (maxSquareBase)', () => {
    expect(isAllowedNext(LINE, pathOf('1'), at('²'), 5)).toBe(false); // 1²
    expect(isAllowedNext(LINE, pathOf('0'), at('³'), 5)).toBe(false); // 0³
    expect(isAllowedNext(LINE, pathOf('1', '0'), at('²'), 5)).toBe(true); // 10²
    expect(isAllowedNext(LINE, pathOf('1', '5'), at('²'), 5)).toBe(true); // 15²
    expect(isAllowedNext(LINE, pathOf('5', '0'), at('²'), 5)).toBe(false); // 50² > 20²
    expect(isAllowedNext(LINE, pathOf('5', '1'), at('²'), 5)).toBe(false); // 51²
    const config: GameConfig = { ...DEFAULT_CONFIG, secret: { ...DEFAULT_CONFIG.secret, minPowerBase: 0, maxSquareBase: 99 } };
    expect(isAllowedNext(LINE, pathOf('1'), at('²'), 5, config)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('5', '0'), at('²'), 5, config)).toBe(true);
  });

  it('après une puissance : un opérateur', () => {
    expect(isAllowedNext(LINE, pathOf('5', '²'), at('+'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('5', '²'), at('-'), 5)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('5', '²'), at('1'), 5)).toBe(false);
  });

  it('le chemin peut finir par une puissance', () => {
    expect(isAllowedNext(LINE, pathOf('1', '+', '5'), at('²'), 4)).toBe(true);
  });

  it('les puissances ne comptent pas comme opérateurs (maxOperators)', () => {
    const config: GameConfig = { ...DEFAULT_CONFIG, secret: { ...DEFAULT_CONFIG.secret, maxOperators: 1 } };
    expect(isAllowedNext(LINE, pathOf('5', '²'), at('+'), 5, config)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('5', '²', '+', '1'), at('x'), 7, config)).toBe(false);
  });
});

describe('isAllowedNext : parenthèses', () => {
  it('« ( » au début ou après un opérateur', () => {
    expect(isAllowedNext(LINE, [], at('('), 7)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('5', 'x'), at('('), 7)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('-'), at('('), 7)).toBe(false); // -(…) : pas après un signe
    expect(isAllowedNext(LINE, pathOf('5', '-'), at('('), 7)).toBe(true); // 5-(…) : soustraction
    expect(isAllowedNext(LINE, pathOf('5'), at('('), 7)).toBe(false); // 5( : multiplication sous-entendue
    expect(isAllowedNext(LINE, pathOf('5', '²'), at('('), 7)).toBe(false);
  });

  it('pas de parenthèses imbriquées (maxParenDepth = 1)', () => {
    expect(isAllowedNext(LINE, pathOf('('), at('('), 9)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('(', '1', '+'), at('('), 9)).toBe(false);
    const config: GameConfig = { ...DEFAULT_CONFIG, secret: { ...DEFAULT_CONFIG.secret, maxParenDepth: 2 } };
    expect(isAllowedNext(LINE, pathOf('(', '1', '+'), at('('), 9, config)).toBe(true);
  });

  it('après « ( » : un chiffre ou le signe -', () => {
    expect(isAllowedNext(LINE, pathOf('('), at('5'), 7)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('('), at('-'), 7)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('('), at('+'), 7)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('('), at(')'), 7)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('(', '0'), at('5'), 7)).toBe(false); // (05
  });

  it('« ) » ferme un groupe ouvert qui contient un opérateur', () => {
    expect(isAllowedNext(LINE, pathOf('(', '1', '+', '5'), at(')'), 7)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('(', '1', '+', '5', '²'), at(')'), 7)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('1', '+', '5'), at(')'), 7)).toBe(false); // rien d'ouvert
    expect(isAllowedNext(LINE, pathOf('(', '5'), at(')'), 7)).toBe(false); // (5)
    expect(isAllowedNext(LINE, pathOf('(', '-', '5'), at(')'), 7)).toBe(false); // (-5) : signe seulement
    expect(isAllowedNext(LINE, pathOf('(', '1', '+'), at(')'), 7)).toBe(false); // (1+)
  });

  it('après « ) » : un opérateur ou une puissance', () => {
    const group = pathOf('(', '1', '+', '5', ')');
    expect(isAllowedNext(LINE, group, at('x'), 9)).toBe(true);
    expect(isAllowedNext(LINE, group, at('²'), 9)).toBe(true); // (1+5)² = 36
    expect(isAllowedNext(LINE, group, at('5'), 9)).toBe(false);
    expect(isAllowedNext(LINE, group, at('('), 9)).toBe(false);
  });

  it('puissance d’un groupe : base entière entre 2 et 20 (carré) ou 9 (cube)', () => {
    expect(isAllowedNext(LINE, pathOf('(', '1', '+', '5', ')'), at('³'), 9)).toBe(true); // 6³
    expect(isAllowedNext(LINE, pathOf('(', '5', 'x', '5', ')'), at('²'), 9)).toBe(false); // 25²
    expect(isAllowedNext(LINE, pathOf('(', '1', '5', '-', '5', ')'), at('³'), 9)).toBe(false); // 10³
    expect(isAllowedNext(LINE, pathOf('(', '1', ':', '5', ')'), at('²'), 9)).toBe(false); // (1/5)²
    expect(isAllowedNext(LINE, pathOf('(', '1', '-', '5', ')'), at('²'), 9)).toBe(false); // (-4)²
  });

  it('toutes les parenthèses doivent pouvoir être refermées', () => {
    expect(isAllowedNext(LINE, pathOf('5', 'x'), at('('), 3)).toBe(false); // dernière case
    expect(isAllowedNext(LINE, pathOf('(', '1', '+'), at('5'), 4)).toBe(false); // plus de place pour « ) »
    expect(isAllowedNext(LINE, pathOf('(', '1', '+', '5'), at(')'), 5)).toBe(true); // peut finir par « ) »
  });

  it('le signe après « ( » ne compte pas comme opérateur', () => {
    const config: GameConfig = { ...DEFAULT_CONFIG, secret: { ...DEFAULT_CONFIG.secret, maxOperators: 1 } };
    expect(isAllowedNext(LINE, pathOf('('), at('-'), 9, config)).toBe(true);
    expect(isAllowedNext(LINE, pathOf('(', '-', '1'), at('+'), 9, config)).toBe(true);
  });
});

describe('isAcceptableSecret', () => {
  // Nombres en 1 ou 2 cases : 4, 7, 2, 9, 6, 72, 27, 62, 26, -4, -9.
  const grid: Grid = [
    ['4', '+', '7'],
    ['-', 'x', '2'],
    ['9', ':', '6'],
  ];
  const p = (...cells: [number, number][]): Path => cells.map(([row, col]) => ({ row, col }));

  it('accepte une expression valide, avec opérateur et bonne cible', () => {
    expect(isAcceptableSecret(grid, p([0, 0], [0, 1], [0, 2]))).toBe(true); // 4+7 = 11
    expect(isAcceptableSecret(grid, p([0, 0], [1, 1], [2, 0]))).toBe(true); // 4x9 = 36
    expect(isAcceptableSecret(grid, p([2, 2], [2, 1], [2, 0]))).toBe(true); // 6:9 = 2/3
    expect(isAcceptableSecret(grid, p([1, 0], [2, 0], [1, 1], [1, 2]))).toBe(true); // -9x2 = -18
  });

  it('refuse une expression invalide', () => {
    expect(isAcceptableSecret(grid, p([0, 0], [0, 1]))).toBe(false); // 4+
  });

  it('refuse une expression sans opérateur (le - initial ne compte pas)', () => {
    expect(isAcceptableSecret(grid, p([0, 2], [1, 2]))).toBe(false); // 72
    expect(isAcceptableSecret(grid, p([1, 0], [2, 0]))).toBe(false); // -9
  });

  it('refuse une cible hors de [-100 ; 100]', () => {
    expect(isAcceptableSecret(grid, p([2, 0], [1, 1], [0, 2], [1, 2]))).toBe(false); // 9x72 = 648
  });

  it('refuse une cible triviale', () => {
    expect(isAcceptableSecret(grid, p([0, 2], [0, 1], [1, 2]))).toBe(false); // 7+2 = 9, déjà dans la grille
  });
});

describe('pickSecretLength', () => {
  function lengths(size: number): Set<number> {
    const random = seededRandom(size);
    const result = new Set<number>();
    for (let i = 0; i < 500; i++) result.add(pickSecretLength(size, random));
    return result;
  }

  it('grilles 4×4 et 5×5 : toutes les longueurs de 3 à 8 (maxLength), et seulement elles', () => {
    for (const size of [4, 5]) {
      expect([...lengths(size)].sort((a, b) => a - b)).toEqual([3, 4, 5, 6, 7, 8]);
    }
  });

  it('grille 3×3 avec 3 murs (par défaut) : la longueur ne dépasse pas cases ouvertes - 1 = 5', () => {
    expect([...lengths(3)].sort((a, b) => a - b)).toEqual([3, 4, 5]);
  });

  it('grille 2×2 : la longueur ne dépasse pas taille² - 1', () => {
    expect([...lengths(2)]).toEqual([3]);
  });
});

describe('candidatePositions', () => {
  const grid: Grid = [
    ['1', '+', '4'],
    ['-', 'x', '2'],
    [':', '5', '3'],
  ];

  it('chemin vide : toutes les cases qui peuvent commencer (chiffre ou -)', () => {
    const result = candidatePositions(grid, [], 3);
    expect(result).toHaveLength(6);
    expect(result).toEqual(
      expect.arrayContaining([
        { row: 0, col: 0 }, // 1
        { row: 0, col: 2 }, // 4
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
        { row: 0, col: 2 }, // 4
        { row: 1, col: 2 }, // 2
      ]),
    );
  });
});

describe('réglages du chemin secret (config.secret)', () => {
  const withSecret = (secret: Partial<GameConfig['secret']>): GameConfig => ({
    ...DEFAULT_CONFIG,
    secret: { ...DEFAULT_CONFIG.secret, ...secret },
  });

  it('pickSecretLength respecte minLength et maxLength', () => {
    const config = withSecret({ minLength: 4, maxLength: 6 });
    const random = seededRandom(7);
    const result = new Set<number>();
    for (let i = 0; i < 300; i++) result.add(pickSecretLength(5, random, config));
    expect([...result].sort((a, b) => a - b)).toEqual([4, 5, 6]);
  });

  it('isAllowedNext respecte maxNumberDigits', () => {
    const config = withSecret({ maxNumberDigits: 1 });
    expect(isAllowedNext(LINE, pathOf('1'), at('5'), 9, config)).toBe(false); // 15
    expect(isAllowedNext(LINE, pathOf('1'), at('+'), 9, config)).toBe(true);
  });

  it('isAllowedNext respecte maxOperators', () => {
    const config = withSecret({ maxOperators: 1 });
    expect(isAllowedNext(LINE, pathOf('1', '+', '5'), at('x'), 9, config)).toBe(false);
    expect(isAllowedNext(LINE, pathOf('-', '1'), at('+'), 9, config)).toBe(true); // le « - » initial ne compte pas
  });

  it('pickSecretPath respecte les réglages', () => {
    const config = withSecret({ maxOperators: 1 });
    for (let seed = 1; seed <= 10; seed++) {
      const path = pickSecretPath(MOCKUP_GRID, 5, seededRandom(seed), config);
      expect(path).not.toBeNull();
      const operators = path!.slice(1).filter((p) => !/[0-9]/.test(MOCKUP_GRID[p.row][p.col]));
      expect(operators).toHaveLength(1);
    }
  });
});

describe('isAcceptableSecret : puissances', () => {
  const grid: Grid = [
    ['4', '²'],
    ['3', '+'],
  ];
  const p = (...cells: [number, number][]): Path => cells.map(([row, col]) => ({ row, col }));

  it('une puissance seule ne suffit pas : il faut un opérateur', () => {
    expect(isAcceptableSecret(grid, p([0, 0], [0, 1]))).toBe(false); // 4² = 16
  });

  it('accepte un chemin avec puissance et opérateur', () => {
    expect(isAcceptableSecret(grid, p([0, 0], [0, 1], [1, 1], [1, 0]))).toBe(true); // 4²+3 = 19
  });
});

describe('isAcceptableSecret : parenthèses', () => {
  // ( 2 +
  // x 3 )
  // 4 1 #
  const grid: Grid = [
    ['(', '2', '+'],
    ['x', '3', ')'],
    ['4', '1', '#'],
  ];
  const p = (...cells: [number, number][]): Path => cells.map(([row, col]) => ({ row, col }));

  it('accepte des parenthèses utiles', () => {
    // 4x(2+3) = 20
    expect(isAcceptableSecret(grid, p([2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [1, 1], [1, 2]))).toBe(true);
  });

  it('refuse des parenthèses inutiles', () => {
    // (2+3) seul : sans parenthèses, 2+3 a la même valeur
    expect(isAcceptableSecret(grid, p([0, 0], [0, 1], [0, 2], [1, 1], [1, 2]))).toBe(false);
  });
});
