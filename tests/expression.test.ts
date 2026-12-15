import { describe, expect, it } from 'vitest';
import { OPERATOR_TABLE, evaluate, isTargetReached, tokenize } from '../src/logic/expression';
import { OPERATORS } from '../src/logic/types';
import type { Fraction } from '../src/logic/fraction';

/** Raccourci pour écrire les fractions attendues : f(7, 2) = { num: 7, den: 2 }. */
function f(num: number, den: number): Fraction {
  return { num, den };
}

describe('evaluate', () => {
  it('calcule les exemples des mockups', () => {
    expect(evaluate('9x4')).toEqual(f(36, 1));
    expect(evaluate('9x4+30')).toEqual(f(66, 1));
  });

  it('lit un nombre seul, y compris à plusieurs chiffres', () => {
    expect(evaluate('7')).toEqual(f(7, 1));
    expect(evaluate('42')).toEqual(f(42, 1));
  });

  it('applique les priorités : x et : avant + et -', () => {
    expect(evaluate('2+3x4')).toEqual(f(14, 1));
    expect(evaluate('20-6:3')).toEqual(f(18, 1));
    expect(evaluate('2+3x4-6:3')).toEqual(f(12, 1));
  });

  it('calcule de gauche à droite à priorité égale', () => {
    expect(evaluate('10-4-3')).toEqual(f(3, 1));
    expect(evaluate('8:4:2')).toEqual(f(1, 1));
    expect(evaluate('8:4x2')).toEqual(f(4, 1));
  });

  it('donne un résultat exact sous forme de fraction irréductible', () => {
    expect(evaluate('7:2')).toEqual(f(7, 2));
    expect(evaluate('1:4+1')).toEqual(f(5, 4));
    expect(evaluate('1:3')).toEqual(f(1, 3));
    expect(evaluate('6:4')).toEqual(f(3, 2));
    expect(evaluate('3:756')).toEqual(f(1, 252));
    expect(evaluate('-3:756')).toEqual(f(-1, 252));
    expect(evaluate('1:3x3')).toEqual(f(1, 1));
  });

  it('accepte 0 divisé par un nombre', () => {
    expect(evaluate('0:5')).toEqual(f(0, 1));
  });

  it('renvoie null pour une expression vide', () => {
    expect(evaluate('')).toBeNull();
  });

  it('renvoie null si elle commence par un opérateur autre que - ou finit par un opérateur', () => {
    expect(evaluate('+3')).toBeNull();
    expect(evaluate('x3')).toBeNull();
    expect(evaluate(':3')).toBeNull();
    expect(evaluate('3+')).toBeNull();
    expect(evaluate('9x')).toBeNull();
    expect(evaluate('-')).toBeNull();
  });

  it('accepte un signe - au début (nombre négatif)', () => {
    expect(evaluate('-3')).toEqual(f(-3, 1));
    expect(evaluate('-12+5')).toEqual(f(-7, 1));
    expect(evaluate('-3-4')).toEqual(f(-7, 1));
    expect(evaluate('-3x2+1')).toEqual(f(-5, 1));
    expect(evaluate('-8:4:2')).toEqual(f(-1, 1));
  });

  it('refuse un signe - initial mal formé', () => {
    expect(evaluate('--3')).toBeNull();
    expect(evaluate('-05')).toBeNull();
    expect(evaluate('-5:0')).toBeNull();
  });

  it('renvoie null pour deux opérateurs consécutifs', () => {
    expect(evaluate('3++4')).toBeNull();
    expect(evaluate('3x-4')).toBeNull();
    expect(evaluate('3+-4')).toBeNull();
  });

  it('refuse les nombres à plusieurs chiffres commençant par 0', () => {
    expect(evaluate('05')).toBeNull();
    expect(evaluate('05+1')).toBeNull();
    expect(evaluate('1+05')).toBeNull();
    expect(evaluate('00')).toBeNull();
  });

  it('accepte 0 seul et les nombres contenant 0 ailleurs qu’en tête', () => {
    expect(evaluate('0')).toEqual(f(0, 1));
    expect(evaluate('0x5')).toEqual(f(0, 1));
    expect(evaluate('10+20')).toEqual(f(30, 1));
  });

  it('renvoie null pour une division par zéro', () => {
    expect(evaluate('5:0')).toBeNull();
    expect(evaluate('1+5:0x3')).toBeNull();
  });
});

describe('isTargetReached', () => {
  it('est vrai quand la valeur égale la cible', () => {
    expect(isTargetReached(f(66, 1), f(66, 1))).toBe(true);
    expect(isTargetReached(f(1, 3), f(1, 3))).toBe(true);
  });

  it('est faux quand la valeur diffère', () => {
    expect(isTargetReached(f(36, 1), f(66, 1))).toBe(false);
    expect(isTargetReached(f(-1, 3), f(1, 3))).toBe(false);
  });

  it('est faux quand la valeur est null', () => {
    expect(isTargetReached(null, f(66, 1))).toBe(false);
  });

  it('compare exactement, sans arrondi (bug n° 1)', () => {
    expect(isTargetReached(evaluate('0x8'), evaluate('3:756')!)).toBe(false);
    expect(isTargetReached(f(33, 100), f(1, 3))).toBe(false);
    expect(isTargetReached(evaluate('2:6'), evaluate('1:3')!)).toBe(true);
  });
});

describe('tokenize', () => {
  it('découpe en nombres et opérateurs', () => {
    expect(tokenize('9x4+30')).toEqual([
      { kind: 'number', value: 9 },
      { kind: 'operator', operator: 'x' },
      { kind: 'number', value: 4 },
      { kind: 'operator', operator: '+' },
      { kind: 'number', value: 30 },
    ]);
    expect(tokenize('-7')).toEqual([
      { kind: 'operator', operator: '-' },
      { kind: 'number', value: 7 },
    ]);
  });

  it("renvoie une liste vide pour l'expression vide", () => {
    expect(tokenize('')).toEqual([]);
  });

  it("ne vérifie pas l'ordre des morceaux", () => {
    expect(tokenize('3++')).toHaveLength(3);
  });

  it('accepte 0 seul ou en fin de nombre, refuse un nombre commençant par 0', () => {
    expect(tokenize('0+10')).toEqual([
      { kind: 'number', value: 0 },
      { kind: 'operator', operator: '+' },
      { kind: 'number', value: 10 },
    ]);
    expect(tokenize('05')).toBeNull();
    expect(tokenize('1+05')).toBeNull();
  });

  it('refuse un caractère inconnu', () => {
    expect(tokenize('3X4')).toBeNull(); // X majuscule : plus un opérateur
    expect(tokenize('3 + 4')).toBeNull();
    expect(tokenize('[3]')).toBeNull();
  });
});

describe('OPERATOR_TABLE', () => {
  it('décrit chaque opérateur de OPERATORS', () => {
    for (const operator of OPERATORS) expect(OPERATOR_TABLE[operator]).toBeDefined();
  });

  it('calcule chaque opérateur', () => {
    expect(OPERATOR_TABLE['+'].apply(f(1, 2), f(1, 3))).toEqual(f(5, 6));
    expect(OPERATOR_TABLE['-'].apply(f(1, 2), f(1, 3))).toEqual(f(1, 6));
    expect(OPERATOR_TABLE.x.apply(f(1, 2), f(2, 3))).toEqual(f(1, 3));
    expect(OPERATOR_TABLE[':'].apply(f(1, 2), f(1, 4))).toEqual(f(2, 1));
    expect(OPERATOR_TABLE[':'].apply(f(1, 2), f(0, 1))).toBeNull();
  });

  it('x et : passent avant + et -', () => {
    expect(OPERATOR_TABLE.x.precedence).toBeGreaterThan(OPERATOR_TABLE['+'].precedence);
    expect(OPERATOR_TABLE[':'].precedence).toBeGreaterThan(OPERATOR_TABLE['-'].precedence);
  });
});

describe('puissances ² et ³', () => {
  it('élèvent au carré ou au cube le nombre qui les précède', () => {
    expect(evaluate('4²')).toEqual(f(16, 1));
    expect(evaluate('2³')).toEqual(f(8, 1));
    expect(evaluate('12²')).toEqual(f(144, 1)); // carré : base de plusieurs chiffres permise
    expect(evaluate('0²')).toEqual(f(0, 1));
  });

  it('sont calculées avant les opérateurs', () => {
    expect(evaluate('2x3²')).toEqual(f(18, 1));
    expect(evaluate('3²+4²')).toEqual(f(25, 1));
    expect(evaluate('1:2³')).toEqual(f(1, 8));
    expect(evaluate('10-3²')).toEqual(f(1, 1));
  });

  it('passent avant le signe initial : -3² = -9', () => {
    expect(evaluate('-3²')).toEqual(f(-9, 1));
    expect(evaluate('-2³+1')).toEqual(f(-7, 1));
  });

  it('cube : la base n’a qu’un chiffre', () => {
    expect(evaluate('12³')).toBeNull();
    expect(evaluate('1+12³')).toBeNull();
  });

  it('refusent une puissance mal placée', () => {
    expect(evaluate('²')).toBeNull();
    expect(evaluate('²4')).toBeNull();
    expect(evaluate('3+²')).toBeNull();
    expect(evaluate('-²')).toBeNull();
    expect(evaluate('4²²')).toBeNull();
    expect(evaluate('4²³')).toBeNull();
    expect(evaluate('4²3')).toBeNull(); // pas de chiffre juste après une puissance
  });

  it('tokenize découpe la puissance à part', () => {
    expect(tokenize('4²+1')).toEqual([
      { kind: 'number', value: 4 },
      { kind: 'power', power: '²' },
      { kind: 'operator', operator: '+' },
      { kind: 'number', value: 1 },
    ]);
  });
});

describe('parenthèses', () => {
  it('sont calculées en premier', () => {
    expect(evaluate('(2+3)x4')).toEqual(f(20, 1));
    expect(evaluate('2x(3+4)')).toEqual(f(14, 1));
    expect(evaluate('12:(1+2)')).toEqual(f(4, 1));
    expect(evaluate('(1+2)x(3+4)')).toEqual(f(21, 1));
    expect(evaluate('10-(4-1)')).toEqual(f(7, 1));
    expect(evaluate('(5)')).toEqual(f(5, 1)); // inutiles mais valides
  });

  it('peuvent être imbriquées', () => {
    expect(evaluate('((1+2)x3-1)x2')).toEqual(f(16, 1));
    expect(evaluate('((4))')).toEqual(f(4, 1));
  });

  it('acceptent une puissance sur un groupe', () => {
    expect(evaluate('(2+3)²')).toEqual(f(25, 1));
    expect(evaluate('(1+1)³')).toEqual(f(8, 1));
    expect(evaluate('(12)³')).toEqual(f(1728, 1)); // cube d'un groupe : pas de limite de chiffres
    expect(evaluate('(1:2)²')).toEqual(f(1, 4));
  });

  it('acceptent un signe juste après « ( »', () => {
    expect(evaluate('2x(-3+5)')).toEqual(f(4, 1));
    expect(evaluate('(-3)²')).toEqual(f(9, 1));
    expect(evaluate('-3²')).toEqual(f(-9, 1));
    expect(evaluate('-(2+3)')).toEqual(f(-5, 1));
    expect(evaluate('3x-4')).toBeNull(); // toujours invalide hors du début ou d'une « ( »
    expect(evaluate('(--3)')).toBeNull();
  });

  it('refusent les parenthèses mal formées', () => {
    expect(evaluate('(2+3')).toBeNull();
    expect(evaluate('2+3)')).toBeNull();
    expect(evaluate('()')).toBeNull();
    expect(evaluate(')2+3(')).toBeNull();
    expect(evaluate('(2+)3')).toBeNull();
    expect(evaluate('(+2)')).toBeNull();
  });

  it('refusent la multiplication sous-entendue', () => {
    expect(evaluate('2(3+4)')).toBeNull();
    expect(evaluate('(1+2)(3+4)')).toBeNull();
    expect(evaluate('(1+2)3')).toBeNull();
    expect(evaluate('(1+2)²3')).toBeNull();
  });

  it('division par un groupe nul : invalide', () => {
    expect(evaluate('5:(3-3)')).toBeNull();
  });
});
