import { OPERATORS, type GridShape, type Operator } from './types';

/*
 * Réglages d'une partie, regroupés au même endroit.
 * Un niveau de difficulté (Phase E) sera simplement un autre GameConfig.
 */

/** Composition de la grille (generateGrid). */
export interface GridConfig {
  /** Nombre de lignes et de colonnes. */
  readonly size: number;
  /** Proportion de chiffres dans la grille (le reste : opérateurs). */
  readonly digitProportion: number;
  /** Opérateurs pouvant apparaître dans la grille (sous-ensemble de OPERATORS). */
  readonly operators: readonly Operator[];
  /**
   * Nombre de murs (cases noires, infranchissables) placés au hasard dans la grille.
   * Facultatif : par défaut, autant que la taille de la grille (5 murs en 5 × 5), voir wallCount.
   */
  readonly walls?: number;
  /**
   * Nombre de cases puissance (² ou ³, tirées au hasard) placées dans la grille, prises sur la part des chiffres.
   * 0 : pas de puissances.
   */
  readonly powers: number;
  /**
   * Nombre de paires de parenthèses : autant de cases « ( » que de cases « ) », placées au hasard
   * (pas forcément voisines), prises sur la part des opérateurs. 0 : pas de parenthèses.
   */
  readonly parentheses: number;
  /** Forme des cases : carrées (8 voisines) ou hexagonales (6 voisines), voir GridShape. */
  readonly shape: GridShape;
}

/** Nombre de murs d'une grille : `walls`, ou par défaut sa taille (`size`). */
export function wallCount(grid: Pick<GridConfig, 'size' | 'walls'>): number {
  return grid.walls ?? grid.size;
}

/** Forme du chemin secret (pickSecretLength, isAllowedNext). */
export interface SecretConfig {
  /** Longueur minimale : « a op b » avec des nombres d'un chiffre. */
  readonly minLength: number;
  /**
   * Longueur maximale. Les règles de isAllowedNext permettraient jusqu'à 15 cases
   * (« -12+34-56x78:91 »), mais au-delà de 8 ou 9 le chemin est trop dur à retrouver pour le joueur
   * (les niveaux de settings.ts vont jusqu'à 9, SETTING_RANGES aussi).
   * Avec 8 cases, il y a au plus 3 opérateurs (« -1+2-3x4 ») ; avec 9, 4 (« 1+2-3x4:5 »), soit maxOperators.
   */
  readonly maxLength: number;
  /** Nombre maximal de chiffres d'un nombre (règle 6 de isAllowedNext : « 12 » oui, « 123 » non). */
  readonly maxNumberDigits: number;
  /** Nombre maximal d'opérateurs, sans compter le « - » initial (règle 7 de isAllowedNext). */
  readonly maxOperators: number;
  /** Plus petite base d'une puissance (2 : pas de « 0² » ni de « 1³ », qui ne changent rien au nombre). */
  readonly minPowerBase: number;
  /** Plus grande base d'un carré (20 : « 20² » oui, « 21² » non) ; le cube est déjà limité à un chiffre. */
  readonly maxSquareBase: number;
  /** Plus grande base d'un cube (9) : pour un nombre, c'est déjà le cas (un seul chiffre) ; sert pour « (2+3)³ ». */
  readonly maxCubeBase: number;
  /** Nombre maximal de parenthèses ouvertes en même temps (1 : pas de parenthèses imbriquées dans la solution). */
  readonly maxParenDepth: number;
  /**
   * Vrai : le chemin secret doit contenir des parenthèses. Facultatif (faux par défaut) ;
   * createPuzzle l'active pour un premier essai quand la grille en contient.
   */
  readonly requireParentheses?: boolean;
}

/** Critères d'une bonne cible (isAcceptableTarget). */
export interface TargetConfig {
  /**
   * Le numérateur de la cible doit être compris entre -limit et limit (bornes comprises).
   * Pour un entier, c'est la cible elle-même ; pour une fraction, ça évite les « 273/8 ».
   */
  readonly limit: number;
  /** Dénominateur maximal d'une cible fractionnaire (« fraction pas trop compliquée ») ; 1 : cibles entières seulement. */
  readonly maxDenominator: number;
  /** Faux : cibles positives seulement (0 compris). Facultatif : cibles négatives permises par défaut. */
  readonly negatives?: boolean;
}

/** Indices proposés par le bouton « Indice » (hintsFor) ; la longueur de la solution est toujours affichée. */
export interface HintConfig {
  /** Indice « zone » : cases hors du rectangle de la solution barrées. */
  readonly zone: boolean;
  /** Indices « départ » et « arrivée » : première et dernière case de la solution. */
  readonly startEnd: boolean;
}

export interface GameConfig {
  readonly grid: GridConfig;
  readonly secret: SecretConfig;
  readonly target: TargetConfig;
  readonly hints: HintConfig;
}

/** Réglages actuels du jeu (voir Decisions.md, 11/12/2026 et 12/12/2026). */
export const DEFAULT_CONFIG: GameConfig = {
  grid: { size: 5, digitProportion: 0.6, operators: OPERATORS, powers: 2, parentheses: 1, shape: 'square' }, // walls non précisé : 5 murs (= size)
  secret: { minLength: 3, maxLength: 8, maxNumberDigits: 2, maxOperators: 4, minPowerBase: 2, maxSquareBase: 20,
    maxCubeBase: 9, maxParenDepth: 1 },
  target: { limit: 100, maxDenominator: 10 },
  hints: { zone: true, startEnd: true },
};
