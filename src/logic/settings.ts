import { OPERATORS, isOperator, type Operator } from './types';
import { DEFAULT_CONFIG, wallCount, type GameConfig } from './config';

/*
 * Paramètres choisis par le joueur (écran Paramètres) et niveaux de difficulté.
 * Un niveau fixe les opérateurs, le type de cibles, les puissances et les parenthèses ;
 * les murs en sont indépendants. Le niveau affiché n'est pas enregistré : il est retrouvé à partir
 * des réglages (levelOf), « personnalisé » si aucun niveau ne correspond.
 * settingsToConfig traduit les paramètres en GameConfig pour createPuzzle.
 */

export type LevelName = 'debutant' | 'intermediaire' | 'avance';

/** Niveaux, du plus facile au plus difficile (ordre d'affichage). */
export const LEVEL_NAMES: readonly LevelName[] = ['debutant', 'intermediaire', 'avance'];

/** Réglages oui / non des paramètres (cases à cocher de l'écran). */
export type SettingFlag = 'negatives' | 'fractions' | 'powers' | 'parentheses';

/** Réglages fixés par un niveau de difficulté. */
export interface LevelSettings {
  /** Opérateurs de la grille, dans l'ordre de OPERATORS, au moins un. */
  readonly operators: readonly Operator[];
  /** Vrai : cibles négatives permises ; faux : cibles positives (0 compris). */
  readonly negatives: boolean;
  /** Vrai : cibles fractionnaires permises ; faux : cibles entières seulement. */
  readonly fractions: boolean;
  /** Vrai : la grille contient des puissances (² ³), autant que dans DEFAULT_CONFIG (2). */
  readonly powers: boolean;
  /** Vrai : la grille contient des parenthèses, autant de paires que dans DEFAULT_CONFIG (1). */
  readonly parentheses: boolean;
}

/** Tous les paramètres du joueur : ceux du niveau, plus ceux qui en sont indépendants. */
export interface Settings extends LevelSettings {
  /** Nombre de murs. */
  readonly walls: number;
}

/**
 * Chaque niveau ajoute un opérateur et ce qu'il amène :
 * + - et cibles entières positives, x et cibles négatives, : et cibles fractionnaires.
 */
export const LEVELS: Record<LevelName, LevelSettings> = {
  debutant: { operators: ['+', '-'], negatives: false, fractions: false, powers: false, parentheses: false },
  intermediaire: { operators: ['+', '-', 'x'], negatives: true, fractions: false, powers: false, parentheses: true },
  avance: { operators: OPERATORS, negatives: true, fractions: true, powers: true, parentheses: true },
};

/** Réglages numériques : bornes proposées à l'écran (comprises), qui restent jouables en 5 × 5. */
export const SETTING_RANGES = {
  walls: { min: 0, max: 8 },
} as const satisfies Record<string, { min: number; max: number }>;

/** Paramètres à la première visite : niveau avancé (le jeu de DEFAULT_CONFIG). */
export const DEFAULT_SETTINGS: Settings = {
  ...LEVELS.avance,
  walls: wallCount(DEFAULT_CONFIG.grid),
};

/** Les réglages de `level`, en gardant les murs de `settings`. */
export function applyLevel(settings: Settings, level: LevelName): Settings {
  return { ...settings, ...LEVELS[level] };
}

/** Le niveau dont `settings` a exactement les réglages ; null si aucun (« personnalisé »). */
export function levelOf(settings: Settings): LevelName | null {
  return LEVEL_NAMES.find((name) => sameLevelSettings(settings, LEVELS[name])) ?? null;
}

function sameLevelSettings(a: LevelSettings, b: LevelSettings): boolean {
  return (
    a.negatives === b.negatives &&
    a.fractions === b.fractions &&
    a.powers === b.powers &&
    a.parentheses === b.parentheses &&
    a.operators.length === b.operators.length &&
    a.operators.every((op) => b.operators.includes(op))
  );
}

/** Ajoute ou retire `operator` (rangé dans l'ordre de OPERATORS) ; le dernier opérateur ne peut pas être retiré. */
export function toggleOperator(settings: Settings, operator: Operator): Settings {
  const has = settings.operators.includes(operator);
  if (has && settings.operators.length === 1) return settings;
  const operators = OPERATORS.filter((op) => (op === operator ? !has : settings.operators.includes(op)));
  return { ...settings, operators };
}

/**
 * Réglages d'une partie selon les paramètres du joueur (les autres réglages : ceux de `base`).
 * Puissances et parenthèses cochées : autant que dans `base` (2 puissances, 1 paire) ; sinon aucune.
 */
export function settingsToConfig(settings: Settings, base: GameConfig = DEFAULT_CONFIG): GameConfig {
  return {
    ...base,
    grid: {
      ...base.grid,
      operators: settings.operators,
      walls: settings.walls,
      powers: settings.powers ? base.grid.powers : 0,
      parentheses: settings.parentheses ? base.grid.parentheses : 0,
    },
    target: {
      ...base.target,
      maxDenominator: settings.fractions ? base.target.maxDenominator : 1,
      negatives: settings.negatives,
    },
  };
}

/**
 * Paramètres lus depuis une valeur inconnue (JSON enregistré dans localStorage, peut-être ancien ou abîmé) :
 * chaque réglage invalide ou absent est remplacé par celui de DEFAULT_SETTINGS.
 */
export function parseSettings(value: unknown): Settings {
  const data = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};

  const count = (key: keyof typeof SETTING_RANGES): number => {
    const n = data[key];
    const { min, max } = SETTING_RANGES[key];
    return Number.isInteger(n) && (n as number) >= min && (n as number) <= max ? (n as number) : DEFAULT_SETTINGS[key];
  };
  const flag = (key: SettingFlag): boolean => {
    const b = data[key];
    return typeof b === 'boolean' ? b : DEFAULT_SETTINGS[key];
  };

  const saved = Array.isArray(data.operators) ? data.operators.filter((op): op is Operator => isOperator(String(op))) : [];
  const operators = OPERATORS.filter((op) => saved.includes(op));

  return {
    operators: operators.length > 0 ? operators : DEFAULT_SETTINGS.operators,
    negatives: flag('negatives'),
    fractions: flag('fractions'),
    powers: flag('powers'),
    parentheses: flag('parentheses'),
    walls: count('walls'),
  };
}
