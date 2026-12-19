import { describe, expect, it } from 'vitest';
import {
  applyLevel,
  DEFAULT_SETTINGS,
  LEVEL_NAMES,
  LEVELS,
  levelOf,
  parseSettings,
  SETTING_RANGES,
  setCount,
  settingsToConfig,
  toggleOperator,
  type Settings,
} from '../src/logic/settings';
import { DEFAULT_CONFIG } from '../src/logic/config';
import { createPuzzle } from '../src/logic/puzzle';
import { OPERATORS, isOperator, isPower, isWall, OPEN_PAREN } from '../src/logic/types';
import { seededRandom } from './helpers';

describe('niveaux', () => {
  it('par défaut : niveau avancé (grille de DEFAULT_CONFIG, chemin de 7 à 9 cases, sans indice)', () => {
    expect(levelOf(DEFAULT_SETTINGS)).toBe('avance');
    expect(settingsToConfig(DEFAULT_SETTINGS)).toEqual({
      ...DEFAULT_CONFIG,
      grid: { ...DEFAULT_CONFIG.grid, walls: 5 },
      secret: { ...DEFAULT_CONFIG.secret, minLength: 7, maxLength: 9 },
      target: { ...DEFAULT_CONFIG.target, negatives: true },
      hints: { zone: false, startEnd: false },
    });
  });

  it('débutant : + -, cibles entières positives, ni puissances ni parenthèses, 3 à 5 cases, tous les indices', () => {
    expect(LEVELS.debutant).toEqual({
      operators: ['+', '-'], negatives: false, fractions: false, powers: false, parentheses: false,
      minLength: 3, maxLength: 5, startEndHint: true, zoneHint: true,
    });
  });

  it('intermédiaire : + - x, cibles entières négatives permises, parenthèses, 5 à 7 cases, départ et arrivée', () => {
    expect(LEVELS.intermediaire).toEqual({
      operators: ['+', '-', 'x'], negatives: true, fractions: false, powers: false, parentheses: true,
      minLength: 5, maxLength: 7, startEndHint: true, zoneHint: false,
    });
  });

  it('applyLevel change les réglages du niveau et garde les murs et la forme des cases', () => {
    const settings: Settings = { ...DEFAULT_SETTINGS, walls: 2, hexagons: true };
    const beginner = applyLevel(settings, 'debutant');
    expect(beginner).toEqual({ ...LEVELS.debutant, walls: 2, hexagons: true });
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
    expect(levelOf({ ...beginner, maxLength: 6 })).toBeNull();
    expect(levelOf({ ...beginner, zoneHint: false })).toBeNull();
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

describe('setCount', () => {
  it('change un réglage numérique', () => {
    expect(setCount(DEFAULT_SETTINGS, 'walls', 3).walls).toBe(3);
    expect(setCount(DEFAULT_SETTINGS, 'minLength', 8)).toMatchObject({ minLength: 8, maxLength: 9 });
  });

  it('garde minLength ≤ maxLength : l’autre longueur suit', () => {
    const beginner = applyLevel(DEFAULT_SETTINGS, 'debutant'); // 3 à 5
    expect(setCount(beginner, 'minLength', 7)).toMatchObject({ minLength: 7, maxLength: 7 });
    expect(setCount(beginner, 'maxLength', 3)).toMatchObject({ minLength: 3, maxLength: 3 });
    const intermediate = applyLevel(DEFAULT_SETTINGS, 'intermediaire'); // 5 à 7
    expect(setCount(intermediate, 'maxLength', 4)).toMatchObject({ minLength: 4, maxLength: 4 });
  });
});

describe('settingsToConfig', () => {
  it('cases hexagonales : forme « hex » ; sinon carrées', () => {
    expect(settingsToConfig(DEFAULT_SETTINGS).grid.shape).toBe('square');
    expect(settingsToConfig({ ...DEFAULT_SETTINGS, hexagons: true }).grid.shape).toBe('hex');
    expect(levelOf({ ...DEFAULT_SETTINGS, hexagons: true })).toBe('avance'); // indépendant du niveau
  });

  it('longueurs du chemin secret et indices proposés', () => {
    const config = settingsToConfig(applyLevel(DEFAULT_SETTINGS, 'intermediaire'));
    expect(config.secret).toEqual({ ...DEFAULT_CONFIG.secret, minLength: 5, maxLength: 7 });
    expect(config.hints).toEqual({ zone: false, startEnd: true });
  });

  it('le chemin secret de chaque niveau a une longueur permise', () => {
    for (const level of LEVEL_NAMES) {
      const settings = applyLevel(DEFAULT_SETTINGS, level);
      const lengths = new Set<number>();
      // Graines espacées : avec des graines proches, le premier tirage (la longueur) varie très peu
      for (let seed = 1; seed <= 15; seed++) {
        lengths.add(createPuzzle(settingsToConfig(settings), seededRandom(seed * 100003)).secret.length);
      }
      for (const length of lengths) {
        expect(length, level).toBeGreaterThanOrEqual(settings.minLength);
        expect(length, level).toBeLessThanOrEqual(settings.maxLength);
      }
      expect(lengths.size, level).toBeGreaterThan(1);
    }
  });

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

  it('paramètres d’avant les longueurs et indices : ceux par défaut pour ces réglages', () => {
    const old = { operators: ['+', '-'], negatives: false, fractions: false, powers: false, parentheses: false, walls: 3 };
    expect(parseSettings(old)).toEqual({
      ...old,
      minLength: DEFAULT_SETTINGS.minLength, maxLength: DEFAULT_SETTINGS.maxLength,
      startEndHint: DEFAULT_SETTINGS.startEndHint, zoneHint: DEFAULT_SETTINGS.zoneHint, hexagons: false,
    });
  });

  it('longueurs hors bornes ou croisées (min > max) : longueurs par défaut', () => {
    const defaults = { minLength: DEFAULT_SETTINGS.minLength, maxLength: DEFAULT_SETTINGS.maxLength };
    expect(parseSettings({ minLength: 6, maxLength: 4 })).toMatchObject(defaults);
    expect(parseSettings({ minLength: 2, maxLength: 12 })).toMatchObject(defaults);
    expect(parseSettings({ minLength: 4, maxLength: 6 })).toMatchObject({ minLength: 4, maxLength: 6 });
  });

  it('liste d’opérateurs vide : opérateurs par défaut', () => {
    expect(parseSettings({ operators: [] }).operators).toEqual(DEFAULT_SETTINGS.operators);
  });
});
