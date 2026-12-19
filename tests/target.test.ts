import { describe, expect, it } from 'vitest';
import { isAcceptableTarget, isTrivialTarget } from '../src/logic/target';
import type { Fraction } from '../src/logic/fraction';
import type { Grid } from '../src/logic/types';

const f = (num: number, den = 1): Fraction => ({ num, den });

// Chiffres voisins : 1-3, 2-3, 3-4, 3-5 (le 3 est au centre).
// Le « - » (milieu droite) est voisin de 2, 3 et 5.
const GRID: Grid = [
  ['1', '+', '2'],
  ['x', '3', '-'],
  ['4', ':', '5'],
];

describe('isTrivialTarget', () => {
  it('un chiffre de la grille est trivial', () => {
    expect(isTrivialTarget(GRID, f(3))).toBe(true);
    expect(isTrivialTarget(GRID, f(1))).toBe(true);
  });

  it('deux chiffres voisins forment un nombre trivial, dans les deux sens', () => {
    expect(isTrivialTarget(GRID, f(13))).toBe(true);
    expect(isTrivialTarget(GRID, f(31))).toBe(true);
    expect(isTrivialTarget(GRID, f(53))).toBe(true);
  });

  it('un « - » voisin d’un chiffre donne un nombre négatif trivial', () => {
    expect(isTrivialTarget(GRID, f(-5))).toBe(true);
    expect(isTrivialTarget(GRID, f(-2))).toBe(true);
  });

  it('les autres cibles ne sont pas triviales', () => {
    expect(isTrivialTarget(GRID, f(12))).toBe(false); // 1 et 2 pas voisins
    expect(isTrivialTarget(GRID, f(-1))).toBe(false); // - pas voisin de 1
    expect(isTrivialTarget(GRID, f(6))).toBe(false); // pas dans la grille
    expect(isTrivialTarget(GRID, f(1, 2))).toBe(false);
  });

  it('gère le 0 (« 0 » et « 50 » triviaux, « 05 » invalide sans lever d’erreur)', () => {
    const zero: Grid = [
      ['0', '5'],
      ['+', '+'],
    ];
    expect(isTrivialTarget(zero, f(0))).toBe(true);
    expect(isTrivialTarget(zero, f(50))).toBe(true);
    expect(isTrivialTarget(zero, f(-5))).toBe(false); // « + » n'est pas un signe
  });
});

describe('isAcceptableTarget', () => {
  it('accepte les entiers entre -100 et 100 non triviaux', () => {
    expect(isAcceptableTarget(GRID, f(7))).toBe(true);
    expect(isAcceptableTarget(GRID, f(100))).toBe(true);
    expect(isAcceptableTarget(GRID, f(-100))).toBe(true);
    expect(isAcceptableTarget(GRID, f(0))).toBe(true); // pas de 0 dans la grille
  });

  it('refuse les cibles hors de [-100 ; 100]', () => {
    expect(isAcceptableTarget(GRID, f(101))).toBe(false);
    expect(isAcceptableTarget(GRID, f(-101))).toBe(false);
  });

  it('refuse les fractions de numérateur hors de [-100 ; 100]', () => {
    expect(isAcceptableTarget(GRID, f(199, 2))).toBe(false); // 99,5 mais numérateur 199
    expect(isAcceptableTarget(GRID, f(-273, 8))).toBe(false);
    expect(isAcceptableTarget(GRID, f(99, 2))).toBe(true);
    expect(isAcceptableTarget(GRID, f(-100, 7))).toBe(true);
  });

  it('accepte les fractions de dénominateur ≤ 10, refuse les autres', () => {
    expect(isAcceptableTarget(GRID, f(7, 2))).toBe(true);
    expect(isAcceptableTarget(GRID, f(-1, 10))).toBe(true);
    expect(isAcceptableTarget(GRID, f(1, 11))).toBe(false);
    expect(isAcceptableTarget(GRID, f(1, 252))).toBe(false);
  });

  it('refuse les cibles triviales', () => {
    expect(isAcceptableTarget(GRID, f(3))).toBe(false);
    expect(isAcceptableTarget(GRID, f(31))).toBe(false);
    expect(isAcceptableTarget(GRID, f(-5))).toBe(false);
  });
});

describe('réglages de la cible (config.target)', () => {
  it('isAcceptableTarget respecte limit et maxDenominator', () => {
    const config = { limit: 20, maxDenominator: 2 };
    expect(isAcceptableTarget(GRID, f(20), config)).toBe(true);
    expect(isAcceptableTarget(GRID, f(21), config)).toBe(false);
    expect(isAcceptableTarget(GRID, f(7, 2), config)).toBe(true);
    expect(isAcceptableTarget(GRID, f(7, 3), config)).toBe(false);
  });

  it('negatives faux : cibles positives seulement, 0 compris ; permises par défaut', () => {
    const positive = { limit: 20, maxDenominator: 2, negatives: false };
    expect(isAcceptableTarget(GRID, f(-7, 2), { limit: 20, maxDenominator: 2 })).toBe(true);
    expect(isAcceptableTarget(GRID, f(-7, 2), positive)).toBe(false);
    expect(isAcceptableTarget(GRID, f(7, 2), positive)).toBe(true);
    expect(isAcceptableTarget(GRID, f(0), { ...positive, negatives: true })).toBe(
      isAcceptableTarget(GRID, f(0), positive),
    );
  });
});
