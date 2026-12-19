import { describe, expect, it } from 'vitest';
import {
  applyLevel,
  DEFAULT_SETTINGS,
  LEVEL_NAMES,
  LEVELS,
  levelOf,
  parseSettings,
  SETTING_RANGES,
  settingsToConfig,
  toggleOperator,
  type Settings,
} from '../src/logic/settings';
import { DEFAULT_CONFIG } from '../src/logic/config';
import { createPuzzle } from '../src/logic/puzzle';
import { OPERATORS, isOperator, isPower, isWall, OPEN_PAREN } from '../src/logic/types';
import { seededRandom } from './helpers';

describe('niveaux', () => {
  it('par défaut : niveau avancé, et les réglages de DEFAULT_CONFIG', () => {
    expect(levelOf(DEFAULT_SETTINGS)).toBe('avance');
    expect(settingsToConfig(DEFAULT_SETTINGS)).toEqual({
      ...DEFAULT_CONFIG,
      grid: { ...DEFAULT_CONFIG.grid, walls: 5 },
      target: { ...DEFAULT_CONFIG.target, negatives: true },
    });
  });

  it('débutant : + -, cibles entières positives, ni puissances ni parenthèses', () => {
    expect(LEVELS.debutant).toEqual({
      operators: ['+', '-'], negatives: false, fractions: false, powers: false, parentheses: false,
    });
  });

  it('intermédiaire : + - x, cibles entières négatives permises, parenthèses sans puissances', () => {
    expect(LEVELS.intermediaire).toEqual({
      operators: ['+', '-', 'x'], negatives: true, fractions: false, powers: false, parentheses: true,
    });
  });

  it('applyLevel change les réglages du niveau et garde les murs', () => {
    const settings: Settings = { ...DEFAULT_SETTINGS, walls: 2 };
    const beginner = applyLevel(settings, 'debutant');
    expect(beginner).toEqual({ ...LEVELS.debutant, walls: 2 });
    expect(levelOf(beginner)).toBe('debutant');
  });

  it('levelOf retrouve chaque niveau, quel que soit le nombre de murs', () => {
    for (const level of LEVEL_NAMES) {
      expect(levelOf(applyLevel({ ...DEFAULT_SETTINGS, walls: 0 }, level))).toBe(level);
    }
  });

  it('levelOf : null (personnalisé) dès qu’un réglage du niveau change', () => {
    const beginner = applyLevel(DEFAULT_SETTINGS, 'debutant');
    expect(levelOf({ ...beginner, powers: true })).toBeNull();
    expect(levelOf({ ...beginner, parentheses: true })).toBeNull();
    expect(levelOf({ ...beginner, negatives: true })).toBeNull();
    expect(levelOf(toggleOperator(beginner, 'x'))).toBeNull();
    // Revenir aux réglages du niveau le retrouve
    expect(levelOf(toggleOperator(toggleOperator(beginner, 'x'), 'x'))).toBe('debutant');
  });
});

describe('toggleOperator', () => {
  it('ajoute dans l’ordre de OPERATORS, retire', () => {
    const beginner = applyLevel(DEFAULT_SETTINGS, 'debutant');
    expect(toggleOperator(beginner, ':').operators).toEqual(['+', '-', ':']);
    expect(toggleOperator(beginner, '+').operators).toEqual(['-']);
  });

  it('ne retire pas le dernier opérateur', () => {
    const only = { ...DEFAULT_SETTINGS, operators: ['x'] as const };
    expect(toggleOperator(only, 'x').operators).toEqual(['x']);
  });
});

describe('settingsToConfig', () => {
  it('sans fractions : dénominateur maximal 1 ; sans négatifs : negatives faux', () => {
    const config = settingsToConfig({ ...DEFAULT_SETTINGS, fractions: false, negatives: false });
    expect(config.target).toEqual({ ...DEFAULT_CONFIG.target, maxDenominator: 1, negatives: false });
  });

  it('puissances et parenthèses cochées : 2 puissances et 1 paire ; sinon aucune', () => {
    const on = settingsToConfig({ ...DEFAULT_SETTINGS, powers: true, parentheses: true }).grid;
    expect([on.powers, on.parentheses]).toEqual([2, 1]);
    const off = settingsToConfig({ ...DEFAULT_SETTINGS, powers: false, parentheses: false }).grid;
    expect([off.powers, off.parentheses]).toEqual([0, 0]);
  });

  it('chaque niveau donne des énigmes qui respectent ses réglages', () => {
    for (const level of LEVEL_NAMES) {
      const settings = applyLevel(DEFAULT_SETTINGS, level);
      for (let seed = 1; seed <= 15; seed++) {
        const { grid, target } = createPuzzle(settingsToConfig(settings), seededRandom(seed));
        for (const cell of grid.flat()) if (isOperator(cell)) expect(settings.operators).toContain(cell);
        if (!settings.powers) expect(grid.flat().filter(isPower), level).toHaveLength(0);
        if (!settings.parentheses) expect(grid.flat(), level).not.toContain(OPEN_PAREN);
        if (!settings.fractions) expect(target.den, level).toBe(1);
        if (!settings.negatives) expect(target.num, level).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('murs aux bornes de SETTING_RANGES, avec tout coché ou rien', () => {
    for (const all of [false, true]) {
      for (const walls of [SETTING_RANGES.walls.min, SETTING_RANGES.walls.max]) {
        const settings: Settings = { ...DEFAULT_SETTINGS, walls, powers: all, parentheses: all, negatives: all, fractions: all };
        for (let seed = 1; seed <= 5; seed++) {
          const { grid } = createPuzzle(settingsToConfig(settings), seededRandom(seed));
          expect(grid.flat().filter(isWall)).toHaveLength(walls);
        }
      }
    }
  });

  it('chaque opérateur seul, avec cibles entières positives : une énigme est trouvée', () => {
    for (const op of OPERATORS) {
      const settings: Settings = { ...DEFAULT_SETTINGS, operators: [op], fractions: false, negatives: false };
      for (let seed = 1; seed <= 5; seed++) {
        expect(() => createPuzzle(settingsToConfig(settings), seededRandom(seed)), op).not.toThrow();
      }
    }
  });
});

describe('parseSettings', () => {
  it('relit des paramètres enregistrés (aller-retour JSON)', () => {
    const settings: Settings = { ...applyLevel(DEFAULT_SETTINGS, 'debutant'), walls: 3, parentheses: true };
    expect(parseSettings(JSON.parse(JSON.stringify(settings)))).toEqual(settings);
  });

  it('valeur absente ou abîmée : paramètres par défaut', () => {
    for (const value of [null, undefined, 42, 'texte', [], {}]) expect(parseSettings(value)).toEqual(DEFAULT_SETTINGS);
  });

  it('remplace chaque réglage invalide par sa valeur par défaut (dont les anciens nombres de puissances)', () => {
    const parsed = parseSettings({
      operators: ['x', '?', 'x', '+'], powers: 0, parentheses: 2, walls: -1, fractions: 'oui', negatives: false,
    });
    expect(parsed).toEqual({ ...DEFAULT_SETTINGS, operators: ['+', 'x'], negatives: false });
  });

  it('liste d’opérateurs vide : opérateurs par défaut', () => {
    expect(parseSettings({ operators: [] }).operators).toEqual(DEFAULT_SETTINGS.operators);
  });
});
