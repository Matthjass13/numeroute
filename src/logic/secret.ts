import type { Cell, Grid, Path, Position, RandomFn } from './types';
import { isDigit, isOperator, isPower, POWER_MAX_BASE_DIGITS } from './types';
import { evaluate } from './expression';
import type { Fraction } from './fraction';
import { canExtendPath, cellAt, neighbours, openPositions, pathToExpression } from './path';
import { shuffleFisherYates } from './grid';
import { isAcceptableTarget } from './target';
import { DEFAULT_CONFIG, wallCount, type GameConfig } from './config';

/*
 * Toutes les fonctions de ce fichier reçoivent en dernier paramètre les réglages de la partie
 * (`config`, DEFAULT_CONFIG par défaut) : config.secret pour la forme du chemin,
 * config.target pour la cible.
 */

/**
 * Tire au hasard (uniformément) la longueur du chemin secret pour une grille size × size :
 * un entier entre config.secret.minLength et min(config.secret.maxLength, cases ouvertes - 1), bornes comprises,
 * où cases ouvertes = size × size - nombre de murs (wallCount, par défaut size).
 * Un chemin ne remplit jamais toutes les cases ouvertes (trop contraint, souvent impossible).
 * Ex. (réglages par défaut : 3 à 8, size murs) : 3×3 → entre 3 et 5 ; 4×4 et 5×5 → entre 3 et 8.
 */
export function pickSecretLength(size: number, random: RandomFn = Math.random, config: GameConfig = DEFAULT_CONFIG): number {
  const { minLength } = config.secret;
  const openCells = size*size - wallCount({ size, walls: config.grid.walls });
  const maxLength = Math.max(minLength, Math.min(config.secret.maxLength, openCells - 1));
  const numberOfChoices = maxLength - minLength + 1;
  return minLength + Math.floor(random()*numberOfChoices);
}



/** 
 * Choisit au hasard dans la grille un chemin secret de `length` cases tel que :
 * - chaque case est voisine de la précédente et aucune case n'est utilisée deux fois ;
 * - isAcceptableSecret est vrai : expression valide, au moins un opérateur, bonne cible
 *   (par défaut : entre -100 et 100, fraction simple, non triviale).
 *
 * Renvoie null s'il n'existe aucun chemin convenable dans la grille.
 * Utilise `random` plutôt que Math.random, comme generateGrid.
 *
 * Algorithme (retour arrière / backtracking) :
 * partir d'un chemin vide et appeler extendPath ; si extendPath réussit, vérifier
 * par sécurité que evaluate(...) n'est pas null, puis renvoyer le chemin.
 */
export function pickSecretPath(grid: Grid, length: number, random: RandomFn = Math.random, config: GameConfig = DEFAULT_CONFIG): Path | null {

  const path:Path = [];

  if(!extendPath(grid, path, length, random, config)) return null;

  if(evaluate(pathToExpression(grid, path))===null) return null;

  return path;
  
}


/** 
 * Retour arrière (backtracking) : complète `path`, modifié sur place, jusqu'à `length` cases.
 *
 * - Si `path` a déjà `length` cases : c'est réussi seulement si isAcceptableSecret(grid, path) ;
 *   sinon renvoyer false, pour que le retour arrière essaie un autre chemin.
 * - Sinon, récupérer les cases candidates (candidatePositions), les mélanger avec
 *   shuffleFisherYates (import depuis './grid') pour que le chemin soit aléatoire,
 *   puis pour chacune : l'ajouter, appeler extendPath récursivement ;
 *   si ça réussit, renvoyer true ; sinon la retirer (path.pop()) et essayer la suivante.
 * - Si aucune candidate ne marche : renvoyer false (`path` est alors revenu à son état de départ).
 */
export function extendPath(grid: Grid, path: Path, length: number, random: RandomFn, config: GameConfig = DEFAULT_CONFIG): boolean {

  if(path.length===length) return isAcceptableSecret(grid, path, config);
  const candidates:Position[] = candidatePositions(grid, path, length, config);

  shuffleFisherYates(candidates, random);


  for(const position of candidates) {
    path.push(position);
    if(extendPath(grid, path, length, random, config)) return true;
    path.pop();
  }

  return false;
}


/**
 * Cases qui peuvent être ajoutées à la fin de `path` :
 * - si le chemin est vide : toutes les cases de la grille sauf les murs (openPositions) ;
 * - sinon : les voisines de la dernière case (hors murs) pas encore utilisées (neighbours, canExtendPath) ;
 * en ne gardant que celles qui respectent isAllowedNext.
 */
export function candidatePositions(grid: Grid, path: Path, length: number, config: GameConfig = DEFAULT_CONFIG): Position[] {

  const positions = path.length === 0
    ? openPositions(grid)
    : neighbours(grid, path[path.length - 1]).filter(p => canExtendPath(path, p));

  return positions.filter(p => isAllowedNext(grid, path, p, length, config));

}


/*
 * Règles du chemin secret
 * -----------------------
 * Chaque règle est une petite fonction nommée, rangée dans une liste :
 * - NEXT_RULES : règles de construction, vérifiées à chaque case ajoutée (isAllowedNext) ;
 * - SECRET_CHECKS : vérifications du chemin complet (isAcceptableSecret).
 * Pour ajouter une contrainte : écrire une fonction et l'ajouter à la bonne liste.
 * Pour en retirer une : l'enlever de la liste. Une règle peut lire ses seuils dans `config`.
 */

/** Ce que voit une règle de construction quand on propose d'ajouter une case au chemin. */
export interface NextContext {
  /** Symboles des cases déjà dans le chemin, dans l'ordre. */
  chars: readonly Cell[];
  /** Symbole de la case proposée. */
  next: Cell;
  /** Longueur visée du chemin complet. */
  length: number;
  config: GameConfig;
}

/** Règle de construction : vrai si la case proposée est permise. */
export type NextRule = (ctx: NextContext) => boolean;

/** 1. Première case : un chiffre ou le signe « - » (nombre négatif). */
export const startsWithDigitOrSign: NextRule = ({ chars, next }) =>
  chars.length > 0 || isDigit(next) || next === '-';

/** 2. Dernière case (quand `next` sera la case n° `length`) : un chiffre ou une puissance (« 3+4² »). */
export const endsWithNumber: NextRule = ({ chars, next, length }) =>
  chars.length + 1 !== length || isDigit(next) || isPower(next);

/** 3. Après un opérateur (y compris le « - » initial) : un chiffre. */
export const digitAfterOperator: NextRule = ({ chars, next }) => {
  const last = chars.at(-1);
  return last === undefined || !isOperator(last) || isDigit(next);
};

/**
 * 3 bis. Une puissance suit un chiffre, dont le nombre n'a pas trop de chiffres pour elle
 *        (POWER_MAX_BASE_DIGITS : « 12² » oui, « 12³ » non).
 */
export const powerAfterNumber: NextRule = ({ chars, next }) =>
  !isPower(next) || (lastNumberDigits(chars) > 0 && lastNumberDigits(chars) <= POWER_MAX_BASE_DIGITS[next]);

/**
 * 3 quater. Base d'une puissance jouable en calcul mental : au moins config.secret.minPowerBase (2),
 *           et au plus config.secret.maxSquareBase (20) pour un carré. Ne vaut que pour le chemin secret :
 *           le joueur peut utiliser « 1² » ou « 25² ».
 */
export const reasonablePowerBase: NextRule = ({ chars, next, config }) => {
  if (!isPower(next)) return true;
  const base = Number(chars.slice(chars.length - lastNumberDigits(chars)).join(''));
  if (base < config.secret.minPowerBase) return false;
  return next !== '²' || base <= config.secret.maxSquareBase;
};

/** 3 ter. Après une puissance : un opérateur (« 4²3 » et « 4²² » sont invalides). */
export const operatorAfterPower: NextRule = ({ chars, next }) => {
  const last = chars.at(-1);
  return last === undefined || !isPower(last) || isOperator(next);
};

/** Nombre de chiffres consécutifs à la fin de `chars` (0 si la dernière case n'est pas un chiffre). */
function lastNumberDigits(chars: readonly Cell[]): number {
  let count = 0;
  for (let k = chars.length - 1; k >= 0 && isDigit(chars[k]); --k) ++count;
  return count;
}

/**
 * 4. Après un « 0 » qui commence un nombre (en première position, ou juste après un opérateur) :
 *    pas de chiffre, car « 05 » est interdit. Un « 0 » en 2e chiffre (« 10 ») est accepté.
 */
export const noLeadingZero: NextRule = ({ chars, next }) => {
  if (chars.at(-1) !== '0' || !isDigit(next)) return true;
  const beforeLast = chars.at(-2);
  return beforeLast !== undefined && isDigit(beforeLast);
};

/** 5. Après « : » : pas de « 0 » (« :0 » donne soit une division par zéro, soit « :05 »). */
export const noZeroAfterDivision: NextRule = ({ chars, next }) =>
  !(chars.at(-1) === ':' && next === '0');

/** 6. Pas plus de config.secret.maxNumberDigits chiffres consécutifs (par défaut 2 : « 12 » oui, « 123 » non). */
export const maxNumberDigits: NextRule = ({ chars, next, config }) => {
  return !isDigit(next) || lastNumberDigits(chars) < config.secret.maxNumberDigits;
};

/**
 * 7. Pas plus de config.secret.maxOperators opérateurs dans le chemin ; le « - » initial est un signe
 *    et ne compte pas (avec 4 : « -1+2-3x4:5 » en a 4, autorisé). Les puissances ne comptent pas.
 */
export const maxOperators: NextRule = ({ chars, next, config }) => {
  if (!isOperator(next) || chars.length === 0) return true;
  const operators = chars.slice(1).filter(isOperator).length;
  return operators < config.secret.maxOperators;
};

/**
 * Règles de construction du chemin secret, toutes vérifiées par isAllowedNext.
 * Les règles 1 à 5 garantissent qu'un chemin de `length` cases donne toujours une expression valide ;
 * les règles 6 et 7 le rendent jouable (calcul mental).
 */
export const NEXT_RULES: readonly NextRule[] = [
  startsWithDigitOrSign,
  endsWithNumber,
  digitAfterOperator,
  powerAfterNumber,
  reasonablePowerBase,
  operatorAfterPower,
  noLeadingZero,
  noZeroAfterDivision,
  maxNumberDigits,
  maxOperators,
];

/**
 * Vrai si la case `next` peut être ajoutée à la fin de `path` sans enfreindre une des règles
 * de NEXT_RULES, sachant que le chemin complet doit faire `length` cases.
 * Ne vérifie que le contenu des cases : le voisinage est vérifié par canExtendPath.
 */
export function isAllowedNext(grid: Grid, path: Path, next: Position, length: number, config: GameConfig = DEFAULT_CONFIG): boolean {
  const ctx: NextContext = {
    chars: path.map((p) => cellAt(grid, p)),
    next: cellAt(grid, next),
    length,
    config,
  };
  return NEXT_RULES.every((rule) => rule(ctx));
}

/** Ce que voit une vérification du chemin secret complet. */
export interface SecretContext {
  grid: Grid;
  /** Symboles des cases du chemin, dans l'ordre. */
  chars: readonly Cell[];
  /** Valeur de l'expression (déjà vérifiée valide). */
  value: Fraction;
  config: GameConfig;
}

/** Vérification du chemin secret complet : vrai s'il convient. */
export type SecretCheck = (ctx: SecretContext) => boolean;

/** Au moins un opérateur, sans compter le « - » initial ni les puissances (« -12 » et « 4² » ne conviennent pas). */
export const hasOperator: SecretCheck = ({ chars }) => chars.slice(1).some(isOperator);

/** Sa valeur est une bonne cible : isAcceptableTarget (de './target'), avec config.target. */
export const isGoodTarget: SecretCheck = ({ grid, value, config }) =>
  isAcceptableTarget(grid, value, config.target);

/** Vérifications du chemin secret complet, toutes faites par isAcceptableSecret. */
export const SECRET_CHECKS: readonly SecretCheck[] = [hasOperator, isGoodTarget];

/**
 * Vrai si le chemin secret complet `path` convient :
 * son expression est valide (evaluate ne renvoie pas null) et toutes les vérifications
 * de SECRET_CHECKS sont satisfaites.
 * Ne vérifie ni le voisinage ni les règles de isAllowedNext.
 */
export function isAcceptableSecret(grid: Grid, path: Path, config: GameConfig = DEFAULT_CONFIG): boolean {
  const value = evaluate(pathToExpression(grid, path));
  if (value === null) return false;
  const ctx: SecretContext = { grid, chars: path.map((p) => cellAt(grid, p)), value, config };
  return SECRET_CHECKS.every((check) => check(ctx));
}
