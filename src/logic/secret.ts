import type { Cell, Grid, Path, Position, RandomFn } from './types';
import { CLOSE_PAREN, OPEN_PAREN, POWER_MAX_BASE_DIGITS, isDigit, isOperator, isParen, isPower } from './types';
import { evaluate } from './expression';
import { equals, type Fraction } from './fraction';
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
    : neighbours(grid, path[path.length - 1], config.grid.shape).filter(p => canExtendPath(path, p, config.grid.shape));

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

/** 1. Première case : un chiffre, le signe « - » (nombre négatif) ou « ( ». */
export const startsWithDigitOrSign: NextRule = ({ chars, next }) =>
  chars.length > 0 || isDigit(next) || next === '-' || next === OPEN_PAREN;

/** 2. Dernière case (quand `next` sera la case n° `length`) : un chiffre, une puissance (« 3+4² ») ou « ) ». */
export const endsWithNumber: NextRule = ({ chars, next, length }) =>
  chars.length + 1 !== length || isDigit(next) || isPower(next) || next === CLOSE_PAREN;

/**
 * 2 bis. Toutes les parenthèses peuvent encore être refermées : il reste au moins autant de cases
 *        que de parenthèses ouvertes (donc aucune ouverte à la dernière case).
 */
export const parensCanClose: NextRule = ({ chars, next, length }) =>
  openParens([...chars, next]) <= length - chars.length - 1;

/** 3. Après un opérateur (y compris un signe « - ») : un chiffre ou « ( ». */
export const digitAfterOperator: NextRule = ({ chars, next }) => {
  const last = chars.at(-1);
  return last === undefined || !isOperator(last) || isDigit(next) || next === OPEN_PAREN;
};

/**
 * 3 bis. Une puissance suit un chiffre, dont le nombre n'a pas trop de chiffres pour elle
 *        (POWER_MAX_BASE_DIGITS : « 12² » oui, « 12³ » non), ou une « ) » (« (2+3)² »).
 */
export const powerAfterNumber: NextRule = ({ chars, next }) =>
  !isPower(next) ||
  chars.at(-1) === CLOSE_PAREN ||
  (lastNumberDigits(chars) > 0 && lastNumberDigits(chars) <= POWER_MAX_BASE_DIGITS[next]);

/**
 * 3 quater. Base d'une puissance (nombre ou groupe entre parenthèses) jouable en calcul mental :
 *           un entier d'au moins config.secret.minPowerBase (2), au plus config.secret.maxSquareBase (20)
 *           pour un carré et config.secret.maxCubeBase (9) pour un cube.
 *           Ne vaut que pour le chemin secret : le joueur peut utiliser « 1² » ou « 25² ».
 */
export const reasonablePowerBase: NextRule = ({ chars, next, config }) => {
  if (!isPower(next)) return true;
  const base = powerBase(chars);
  if (base === null || base.den !== 1 || base.num < config.secret.minPowerBase) return false;
  return base.num <= (next === '²' ? config.secret.maxSquareBase : config.secret.maxCubeBase);
};

/** 3 ter. Après une puissance : un opérateur ou « ) » (« 4²3 » et « 4²² » sont invalides). */
export const operatorAfterPower: NextRule = ({ chars, next }) => {
  const last = chars.at(-1);
  return last === undefined || !isPower(last) || isOperator(next) || next === CLOSE_PAREN;
};

/**
 * 3 quinquies. « ( » au début ou après un opérateur (« 2x(3+4) », pas « 2(3+4) »), mais pas après un signe
 *              (« -(2+5) » est refusé : peu intéressant), sans dépasser config.secret.maxParenDepth niveaux
 *              (1 : pas de parenthèses imbriquées).
 */
export const openParenPlacement: NextRule = ({ chars, next, config }) => {
  if (next !== OPEN_PAREN) return true;
  const last = chars.at(-1);
  if (last !== undefined && (!isOperator(last) || isSign(chars, chars.length - 1))) return false;
  return openParens(chars) < config.secret.maxParenDepth;
};

/** 3 sexies. Après « ( » : un chiffre ou le signe « - » (« (-3+5) »). */
export const afterOpenParen: NextRule = ({ chars, next }) =>
  chars.at(-1) !== OPEN_PAREN || isDigit(next) || next === '-';

/**
 * 3 septies. « ) » referme une parenthèse ouverte, après un chiffre ou une puissance,
 *            et le groupe contient un vrai opérateur (pas de « (5) » ni de « (-3) »).
 */
export const closeParenPlacement: NextRule = ({ chars, next }) => {
  if (next !== CLOSE_PAREN) return true;
  const last = chars.at(-1);
  if (openParens(chars) === 0 || last === undefined || !(isDigit(last) || isPower(last))) return false;
  const start = chars.lastIndexOf(OPEN_PAREN);
  return chars.some((c, k) => k > start && isOperator(c) && !isSign(chars, k));
};

/** 3 octies. Après « ) » : un opérateur ou une puissance (« (1+2)3 » est invalide). */
export const afterCloseParen: NextRule = ({ chars, next }) =>
  chars.at(-1) !== CLOSE_PAREN || isOperator(next) || isPower(next);

/** Nombre de chiffres consécutifs à la fin de `chars` (0 si la dernière case n'est pas un chiffre). */
function lastNumberDigits(chars: readonly Cell[]): number {
  let count = 0;
  for (let k = chars.length - 1; k >= 0 && isDigit(chars[k]); --k) ++count;
  return count;
}

/** Nombre de parenthèses ouvertes et pas encore refermées dans `chars`. */
function openParens(chars: readonly Cell[]): number {
  let open = 0;
  for (const c of chars) {
    if (c === OPEN_PAREN) open++;
    else if (c === CLOSE_PAREN) open--;
  }
  return open;
}

/** Vrai si `chars[k]` est un signe « - » (au début, ou juste après « ( ») et pas une soustraction. */
function isSign(chars: readonly Cell[], k: number): boolean {
  return chars[k] === '-' && (k === 0 || chars[k - 1] === OPEN_PAREN);
}

/**
 * Valeur à laquelle s'appliquerait une puissance ajoutée après `chars` :
 * le nombre qui termine `chars`, ou le groupe entre parenthèses qui le termine. null si invalide.
 */
function powerBase(chars: readonly Cell[]): Fraction | null {
  if (chars.at(-1) !== CLOSE_PAREN) return evaluate(chars.slice(chars.length - lastNumberDigits(chars)).join(''));
  let depth = 0;
  for (let k = chars.length - 1; k >= 0; --k) {
    if (chars[k] === CLOSE_PAREN) depth++;
    else if (chars[k] === OPEN_PAREN && --depth === 0) return evaluate(chars.slice(k).join(''));
  }
  return null;
}

/**
 * 4. Après un « 0 » qui commence un nombre (en première position, ou juste après un opérateur ou « ( ») :
 *    pas de chiffre, car « 05 » est interdit. Un « 0 » en 2e chiffre (« 10 ») est accepté.
 */
export const noLeadingZero: NextRule = ({ chars, next }) => {
  if (chars.at(-1) !== '0' || !isDigit(next)) return true;
  const beforeLast = chars.at(-2);
  return beforeLast !== undefined && isDigit(beforeLast);
};

/**
 * 5. Après « : » : pas de « 0 » (« :0 » donne soit une division par zéro, soit « :05 »).
 *    Une division par un groupe nul (« 5:(3-3) ») est rejetée plus tard, par isAcceptableSecret.
 */
export const noZeroAfterDivision: NextRule = ({ chars, next }) =>
  !(chars.at(-1) === ':' && next === '0');

/**
 * 5 bis. Pas de nombre 0 dans la solution : « 7+0 », « 5-0 », « 3x0 », « 0+8 »… rendent un calcul factice.
 *        Un « 0 » n'est permis que comme 2e chiffre d'un nombre (« 10 », « 20 »).
 */
export const noZeroNumber: NextRule = ({ chars, next }) => {
  if (next !== '0') return true;
  const last = chars.at(-1);
  return last !== undefined && isDigit(last);
};

/** 6. Pas plus de config.secret.maxNumberDigits chiffres consécutifs (par défaut 2 : « 12 » oui, « 123 » non). */
export const maxNumberDigits: NextRule = ({ chars, next, config }) => {
  return !isDigit(next) || lastNumberDigits(chars) < config.secret.maxNumberDigits;
};

/**
 * 7. Pas plus de config.secret.maxOperators opérateurs dans le chemin ; un signe « - » (au début ou après « ( »)
 *    ne compte pas (avec 4 : « -1+2-3x4:5 » en a 4, autorisé). Les puissances et parenthèses ne comptent pas.
 */
export const maxOperators: NextRule = ({ chars, next, config }) => {
  const all = [...chars, next];
  if (!isOperator(next) || isSign(all, chars.length)) return true;
  const operators = chars.filter((c, k) => isOperator(c) && !isSign(chars, k)).length;
  return operators < config.secret.maxOperators;
};

/**
 * 8. Si config.secret.requireParentheses : tant qu'aucune « ( » n'est placée, il doit rester assez de cases
 *    pour un groupe « (a+b) » (5 cases). Évite d'explorer en vain les chemins qui ne pourront plus en contenir.
 */
export const parenthesesStillPossible: NextRule = ({ chars, next, length, config }) => {
  if (!config.secret.requireParentheses || next === OPEN_PAREN || chars.includes(OPEN_PAREN)) return true;
  return length - chars.length - 1 >= PAREN_GROUP_MIN_LENGTH;
};

/** Plus petit groupe entre parenthèses accepté dans le chemin secret : « (a+b) ». */
const PAREN_GROUP_MIN_LENGTH = 5;

/**
 * Règles de construction du chemin secret, toutes vérifiées par isAllowedNext.
 * Les règles 1 à 5 garantissent qu'un chemin de `length` cases donne une expression valide
 * (sauf division par un groupe nul, vérifiée à la fin) ; les règles 6 et 7 le rendent jouable (calcul mental).
 */
export const NEXT_RULES: readonly NextRule[] = [
  startsWithDigitOrSign,
  endsWithNumber,
  parensCanClose,
  digitAfterOperator,
  powerAfterNumber,
  reasonablePowerBase,
  operatorAfterPower,
  openParenPlacement,
  afterOpenParen,
  closeParenPlacement,
  afterCloseParen,
  noLeadingZero,
  noZeroAfterDivision,
  noZeroNumber,
  maxNumberDigits,
  maxOperators,
  parenthesesStillPossible,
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

/** Au moins un opérateur, sans compter les signes « - » ni les puissances (« -12 » et « 4² » ne conviennent pas). */
export const hasOperator: SecretCheck = ({ chars }) => chars.some((c, k) => isOperator(c) && !isSign(chars, k));

/**
 * Parenthèses utiles : sans elles, l'expression est invalide ou n'a pas la même valeur
 * (« (2+3)x4 » oui ; « (2x3)+1 » non). Ne vaut que pour le chemin secret.
 */
export const usefulParentheses: SecretCheck = ({ chars, value }) => {
  if (!chars.some(isParen)) return true;
  const without = evaluate(chars.filter((c) => !isParen(c)).join(''));
  return without === null || !equals(without, value);
};

/** Sa valeur est une bonne cible : isAcceptableTarget (de './target'), avec config.target. */
export const isGoodTarget: SecretCheck = ({ grid, value, config }) =>
  isAcceptableTarget(grid, value, config.target, config.grid.shape);

/** Vérifications du chemin secret complet, toutes faites par isAcceptableSecret. */
/** Si config.secret.requireParentheses : le chemin contient des parenthèses. */
export const hasRequiredParentheses: SecretCheck = ({ chars, config }) =>
  !config.secret.requireParentheses || chars.includes(OPEN_PAREN);

export const SECRET_CHECKS: readonly SecretCheck[] = [hasOperator, usefulParentheses, hasRequiredParentheses, isGoodTarget];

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
