import { OPERATORS, isOperator, type Operator } from './types';
import { DEFAULT_CONFIG, wallCount, type GameConfig } from './config';

/*
 * Paramètres choisis par le joueur (écran Paramètres) et niveaux de difficulté.
 * Un niveau fixe les opérateurs, les puissances et le type de cibles ; les murs et les parenthèses
 * en sont indépendants. Le niveau affiché n'est pas enregistré : il est retrouvé à partir des
 * réglages (levelOf), « personnalisé » si aucun niveau ne correspond.
 * settingsToConfig traduit les paramètres en GameConfig pour createPuzzle.
 */

export type LevelName = 'debutant' | 'intermediaire' | 'avance';

/** Niveaux, du plus facile au plus difficile (ordre d'affichage). */
export const LEVEL_NAMES: readonly LevelName[] = ['debutant', 'intermediaire', 'avance'];

/** Réglages fixés par un niveau de difficulté. */
export interface LevelSettings {
  /** Opérateurs de la grille, dans l'ordre de OPERATORS, au moins un. */
  readonly operators: readonly Operator[];
  /** Nombre de cases puissance (² ³). */
  readonly powers: number;
  /** Vrai : cibles fractionnaires permises ; faux : cibles entières seulement. */
  readonly fractions: boolean;
  /** Vrai : cibles négatives permises ; faux : cibles positives (0 compris). */
  readonly negatives: boolean;
}

/** Tous les paramètres du joueur : ceux du niveau, plus ceux qui en sont indépendants. */
export interface Settings extends LevelSettings {
  /** Nombre de murs. */
  readonly walls: number;
  /** Nombre de paires de parenthèses. */
  readonly parentheses: number;
}

export const LEVELS: Record<LevelName, LevelSettings> = {
  debutant: { operators: ['+', '-'], powers: 0, fractions: false, negatives: false },
  intermediaire: { operators: OPERATORS, powers: 2, fractions: false, negatives: true },
  avance: { operators: OPERATORS, powers: 2, fractions: true, negatives: true },
};

/** Réglages numériques : bornes proposées à l'écran (comprises), qui restent jouables en 5 × 5. */
export const SETTING_RANGES = {
  walls: { min: 0, max: 8 },
  powers: { min: 0, max: 4 },
  parentheses: { min: 0, max: 2 },
} as const satisfies Record<string, { min: number; max: number }>;

/** Paramètres à la première visite : niveau avancé (le jeu de DEFAULT_CONFIG). */
export const DEFAULT_SETTINGS: Settings = {
  ...LEVELS.avance,
  walls: wallCount(DEFAULT_CONFIG.grid),
  parentheses: DEFAULT_CONFIG.grid.parentheses,
};

/** Les réglages de `level`, en gardant les murs et les parenthèses de `settings`. */
export function applyLevel(settings: Settings, level: LevelName): Settings {
  return { ...settings, ...LEVELS[level] };
}

/** Le niveau dont `settings` a exactement les réglages ; null si aucun (« personnalisé »). */
export function levelOf(settings: Settings): LevelName | null {
  return LEVEL_NAMES.find((name) => sameLevelSettings(settings, LEVELS[name])) ?? null;
}

function sameLevelSettings(a: LevelSettings, b: LevelSettings): boolean {
  return (
    a.powers === b.powers &&
    a.fractions === b.fractions &&
    a.negatives === b.negatives &&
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

/** Réglages d'une partie selon les paramètres du joueur (les autres réglages : ceux de `base`). */
export function settingsToConfig(settings: Settings, base: GameConfig = DEFAULT_CONFIG): GameConfig {
  return {
    ...base,
    grid: {
      ...base.grid,
      operators: settings.operators,
      walls: settings.walls,
      powers: settings.powers,
      parentheses: settings.parentheses,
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
  const flag = (key: 'fractions' | 'negatives'): boolean =>
    typeof data[key] === 'boolean' ? data[key] : DEFAULT_SETTINGS[key];

  const saved = Array.isArray(data.operators) ? data.operators.filter((op): op is Operator => isOperator(String(op))) : [];
  const operators = OPERATORS.filter((op) => saved.includes(op));

  return {
    operators: operators.length > 0 ? operators : DEFAULT_SETTINGS.operators,
    powers: count('powers'),
    fractions: flag('fractions'),
    negatives: flag('negatives'),
    walls: count('walls'),
    parentheses: count('parentheses'),
  };
}
