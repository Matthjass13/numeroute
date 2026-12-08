import { describe, expect, it } from 'vitest';
import {
  add,
  divide,
  equals,
  fromInteger,
  gcd,
  makeFraction,
  multiply,
  subtract,
  type Fraction,
} from '../src/logic/fraction';

/** Raccourci pour écrire les fractions attendues : f(3, 4) = { num: 3, den: 4 }. */
function f(num: number, den: number): Fraction {
  return { num, den };
}

describe('gcd', () => {
  it('calcule le PGCD de deux entiers positifs', () => {
    expect(gcd(12, 18)).toBe(6);
    expect(gcd(18, 12)).toBe(6);
    expect(gcd(7, 5)).toBe(1);
    expect(gcd(9, 9)).toBe(9);
  });

  it('ignore les signes', () => {
    expect(gcd(-4, 6)).toBe(2);
    expect(gcd(4, -6)).toBe(2);
    expect(gcd(-4, -6)).toBe(2);
  });

  it('gère le zéro', () => {
    expect(gcd(0, 5)).toBe(5);
    expect(gcd(5, 0)).toBe(5);
    expect(gcd(0, 0)).toBe(0);
  });
});

describe('makeFraction', () => {
  it('simplifie la fraction', () => {
    expect(makeFraction(6, 8)).toEqual(f(3, 4));
    expect(makeFraction(3, 756)).toEqual(f(1, 252));
    expect(makeFraction(10, 5)).toEqual(f(2, 1));
  });

  it('laisse une fraction déjà irréductible telle quelle', () => {
    expect(makeFraction(1, 3)).toEqual(f(1, 3));
    expect(makeFraction(7, 1)).toEqual(f(7, 1));
  });

  it('met le signe au numérateur', () => {
    expect(makeFraction(1, -2)).toEqual(f(-1, 2));
    expect(makeFraction(-1, 2)).toEqual(f(-1, 2));
    expect(makeFraction(-6, -8)).toEqual(f(3, 4));
  });

  it('écrit zéro sous la forme 0/1', () => {
    expect(makeFraction(0, 5)).toEqual(f(0, 1));
    expect(makeFraction(0, -5)).toEqual(f(0, 1));
  });

  it('renvoie null si le dénominateur est 0', () => {
    expect(makeFraction(3, 0)).toBeNull();
    expect(makeFraction(0, 0)).toBeNull();
  });
});

describe('fromInteger', () => {
  it('donne n/1', () => {
    expect(fromInteger(7)).toEqual(f(7, 1));
    expect(fromInteger(-3)).toEqual(f(-3, 1));
    expect(fromInteger(0)).toEqual(f(0, 1));
  });
});

describe('add', () => {
  it('additionne et simplifie', () => {
    expect(add(f(1, 2), f(1, 3))).toEqual(f(5, 6));
    expect(add(f(1, 4), f(1, 4))).toEqual(f(1, 2));
    expect(add(f(1, 2), f(1, 2))).toEqual(f(1, 1));
    expect(add(f(2, 1), f(3, 1))).toEqual(f(5, 1));
  });

  it('gère les nombres négatifs et le zéro', () => {
    expect(add(f(-1, 2), f(1, 2))).toEqual(f(0, 1));
    expect(add(f(-1, 3), f(0, 1))).toEqual(f(-1, 3));
  });
});

describe('subtract', () => {
  it('soustrait et simplifie', () => {
    expect(subtract(f(1, 2), f(1, 3))).toEqual(f(1, 6));
    expect(subtract(f(1, 3), f(1, 2))).toEqual(f(-1, 6));
    expect(subtract(f(3, 4), f(1, 4))).toEqual(f(1, 2));
    expect(subtract(f(5, 7), f(5, 7))).toEqual(f(0, 1));
  });
});

describe('multiply', () => {
  it('multiplie et simplifie', () => {
    expect(multiply(f(2, 3), f(3, 4))).toEqual(f(1, 2));
    expect(multiply(f(-2, 1), f(3, 1))).toEqual(f(-6, 1));
    expect(multiply(f(-1, 2), f(-1, 3))).toEqual(f(1, 6));
  });

  it('donne 0/1 quand on multiplie par zéro', () => {
    expect(multiply(f(0, 1), f(-5, 7))).toEqual(f(0, 1));
  });
});

describe('divide', () => {
  it('divise et simplifie', () => {
    expect(divide(f(1, 2), f(1, 4))).toEqual(f(2, 1));
    expect(divide(f(7, 1), f(2, 1))).toEqual(f(7, 2));
    expect(divide(f(3, 1), f(756, 1))).toEqual(f(1, 252));
  });

  it('garde le dénominateur positif quand on divise par un négatif', () => {
    expect(divide(f(1, 1), f(-3, 1))).toEqual(f(-1, 3));
    expect(divide(f(-1, 2), f(-1, 4))).toEqual(f(2, 1));
  });

  it('renvoie null pour une division par zéro', () => {
    expect(divide(f(5, 1), f(0, 1))).toBeNull();
  });

  it('accepte 0 divisé par un nombre', () => {
    expect(divide(f(0, 1), f(5, 1))).toEqual(f(0, 1));
  });
});

describe('equals', () => {
  it('est vrai pour deux fractions égales', () => {
    expect(equals(f(1, 3), f(1, 3))).toBe(true);
    expect(equals(f(0, 1), f(0, 1))).toBe(true);
  });

  it('est faux pour deux fractions différentes', () => {
    expect(equals(f(1, 3), f(33, 100))).toBe(false);
    expect(equals(f(1, 2), f(-1, 2))).toBe(false);
    expect(equals(f(2, 1), f(1, 2))).toBe(false);
  });
});
