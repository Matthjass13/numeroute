import { describe, expect, it } from 'vitest';
import { evaluate, isTargetReached } from '../src/logic/expression';

describe('evaluate', () => {
  it('calcule les exemples des mockups', () => {
    expect(evaluate('9X4')).toBe(36);
    expect(evaluate('9X4+30')).toBe(66);
  });

  it('lit un nombre seul, y compris à plusieurs chiffres', () => {
    expect(evaluate('7')).toBe(7);
    expect(evaluate('42')).toBe(42);
  });

  it('applique les priorités : X et : avant + et -', () => {
    expect(evaluate('2+3X4')).toBe(14);
    expect(evaluate('20-6:3')).toBe(18);
    expect(evaluate('2+3X4-6:3')).toBe(12);
  });

  it('calcule de gauche à droite à priorité égale', () => {
    expect(evaluate('10-4-3')).toBe(3);
    expect(evaluate('8:4:2')).toBe(1);
    expect(evaluate('8:4X2')).toBe(4);
  });

  it('autorise les résultats décimaux', () => {
    expect(evaluate('7:2')).toBe(3.5);
    expect(evaluate('1:4+1')).toBe(1.25);
  });

  it('accepte 0 divisé par un nombre', () => {
    expect(evaluate('0:5')).toBe(0);
  });

  it('renvoie null pour une expression vide', () => {
    expect(evaluate('')).toBeNull();
  });

  it('renvoie null si elle commence par un opérateur autre que - ou finit par un opérateur', () => {
    expect(evaluate('+3')).toBeNull();
    expect(evaluate('X3')).toBeNull();
    expect(evaluate(':3')).toBeNull();
    expect(evaluate('3+')).toBeNull();
    expect(evaluate('9X')).toBeNull();
    expect(evaluate('-')).toBeNull();
  });

  it('accepte un signe - au début (nombre négatif)', () => {
    expect(evaluate('-3')).toBe(-3);
    expect(evaluate('-12+5')).toBe(-7);
    expect(evaluate('-3-4')).toBe(-7);
    expect(evaluate('-3X2+1')).toBe(-5);
    expect(evaluate('-8:4:2')).toBe(-1);
  });

  it('refuse un signe - initial mal formé', () => {
    expect(evaluate('--3')).toBeNull();
    expect(evaluate('-05')).toBeNull();
    expect(evaluate('-5:0')).toBeNull();
  });

  it('renvoie null pour deux opérateurs consécutifs', () => {
    expect(evaluate('3++4')).toBeNull();
    expect(evaluate('3X-4')).toBeNull();
    expect(evaluate('3+-4')).toBeNull();
  });

  it('refuse les nombres à plusieurs chiffres commençant par 0', () => {
    expect(evaluate('05')).toBeNull();
    expect(evaluate('05+1')).toBeNull();
    expect(evaluate('1+05')).toBeNull();
    expect(evaluate('00')).toBeNull();
  });

  it('accepte 0 seul et les nombres contenant 0 ailleurs qu’en tête', () => {
    expect(evaluate('0')).toBe(0);
    expect(evaluate('0X5')).toBe(0);
    expect(evaluate('10+20')).toBe(30);
  });

  it('renvoie null pour une division par zéro', () => {
    expect(evaluate('5:0')).toBeNull();
    expect(evaluate('1+5:0X3')).toBeNull();
  });
});

describe('isTargetReached', () => {
  it('est vrai quand la valeur égale la cible', () => {
    expect(isTargetReached(66, 66)).toBe(true);
  });

  it('est faux quand la valeur diffère', () => {
    expect(isTargetReached(36, 66)).toBe(false);
  });

  it('est faux quand la valeur est null', () => {
    expect(isTargetReached(null, 66)).toBe(false);
  });

  it('tolère les petites erreurs d’arrondi', () => {
    expect(isTargetReached(5.0000000001, 5)).toBe(true);
    expect(isTargetReached(5.001, 5)).toBe(false);
  });
});
