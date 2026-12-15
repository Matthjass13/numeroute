import { isDigit, isOperator, isPower, POWER_EXPONENT, POWER_MAX_BASE_DIGITS, type Operator } from './types';
import { add, divide, equals, fromInteger, multiply, subtract, type Fraction } from './fraction';

/*
 * Évaluation des expressions, en deux temps :
 * 1. tokenize : découpe le texte en nombres et opérateurs (« 9x4+30 » → 9, x, 4, +, 30) ;
 * 2. evaluateTokens : calcule, en lisant priorité et calcul de chaque opérateur dans OPERATOR_TABLE.
 * Pour ajouter un opérateur binaire : l'ajouter à OPERATORS (types.ts) puis à OPERATOR_TABLE.
 * Les puissances (² et ³) sont calculées dès tokenize, sur le nombre qui les précède.
 * (Des parenthèses demanderaient un vrai analyseur : voir PLAN.md, Phase F.)
 */

/** Morceau d'expression : un nombre (déjà lu) ou un opérateur. */
export type Token = { kind: 'number'; value: number } | { kind: 'operator'; operator: Operator };

/** Description d'un opérateur binaire « gauche op droite ». */
export interface OperatorInfo {
  /** Priorité : plus elle est grande, plus l'opérateur est calculé tôt (x avant +). */
  precedence: number;
  /** Calcule `left op right` ; null si le calcul est impossible (division par zéro). */
  apply: (left: Fraction, right: Fraction) => Fraction | null;
}

/** Tous les opérateurs du jeu. À priorité égale, calcul de gauche à droite. */
export const OPERATOR_TABLE: Record<Operator, OperatorInfo> = {
  '+': { precedence: 1, apply: add },
  '-': { precedence: 1, apply: subtract },
  'x': { precedence: 2, apply: multiply },
  ':': { precedence: 2, apply: (left, right) => (equals(right, fromInteger(0)) ? null : divide(left, right)) },
};

/** Priorités existantes, de la plus faible à la plus forte : [1, 2]. */
const PRECEDENCE_LEVELS = [...new Set(Object.values(OPERATOR_TABLE).map((info) => info.precedence))].sort(
  (a, b) => a - b,
);

/**
 * Découpe `expression` en morceaux : chiffres consécutifs = un seul nombre, chaque opérateur à part.
 * « 9x4+30 » → [9, x, 4, +, 30] ; « » → [].
 * Une puissance (² ou ³) collée à droite d'un nombre est calculée tout de suite : « 4²+1 » → [16, +, 1].
 * Renvoie null pour un caractère inconnu, un nombre à plusieurs chiffres commençant par 0 (« 05 »),
 * une puissance qui ne suit pas un nombre (« ²4 », « 3+² »), un cube d'un nombre à plusieurs chiffres (« 12³ »),
 * ou un chiffre / une puissance juste après une puissance (« 4²3 », « 4²² »).
 * Ne vérifie pas l'ordre des morceaux (« 3++ » est découpé sans erreur) : c'est le rôle d'evaluate.
 */
export function tokenize(expression: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expression.length) {
    const c = expression[i];
    if (isOperator(c)) {
      tokens.push({ kind: 'operator', operator: c });
      i++;
    } else if (isDigit(c)) {
      let end = i;
      while (end < expression.length && isDigit(expression[end])) end++;
      const digits = expression.substring(i, end);
      if (digits.length > 1 && digits[0] === '0') return null;
      let value = Number(digits);
      // Puissance juste après le nombre : elle s'applique à lui seul, avant tout opérateur (et avant le signe initial)
      const power = expression[end];
      if (power !== undefined && isPower(power)) {
        if (digits.length > POWER_MAX_BASE_DIGITS[power]) return null; // « 12³ »
        const next = expression[end + 1];
        if (next !== undefined && (isDigit(next) || isPower(next))) return null; // « 4²3 », « 4²² »
        value = value ** POWER_EXPONENT[power];
        end++;
      }
      tokens.push({ kind: 'number', value });
      i = end;
    } else {
      return null;
    }
  }
  return tokens;
}

/**
 * Évalue une expression comme "9x4+30".
 *
 * Règles :
 * - chiffres consécutifs = un seul nombre ("30" vaut trente) ;
 * - priorités mathématiques : x et : avant + et -, puis de gauche à droite (OPERATOR_TABLE) ;
 * - résultat exact sous forme de fraction irréductible ("7:2" vaut 7/2, "9x4" vaut 36/1),
 *   calculé avec les fonctions de './fraction' (aucun nombre décimal) ;
 * - l'expression peut commencer par un signe '-' : "-3x2+1" vaut (-3)x2+1 = -5.
 *   Seulement au tout début : "3x-4" reste invalide.
 * - puissances ² et ³ sur le nombre qui les précède, calculées en premier : "2x3²" vaut 18,
 *   "-3²" vaut -9 (convention mathématique), "12²" vaut 144 ; "12³" est invalide (cube d'un seul chiffre).
 *
 * Renvoie null si l'expression est invalide :
 * vide, commence par un opérateur autre que '-', finit par un opérateur,
 * deux opérateurs consécutifs (donc aussi "--3"), division par zéro,
 * nombre à plusieurs chiffres commençant par 0 (ex. "05" ; mais "0" seul est valide).
 */
export function evaluate(expression: string): Fraction | null {
  const tokens = tokenize(expression);
  return tokens === null ? null : evaluateTokens(tokens);
}

/**
 * Méthode récursive : on coupe l'expression sur l'opérateur calculé en dernier
 * (priorité la plus faible, et le plus à droite à priorité égale), on évalue les deux côtés,
 * puis on applique l'opérateur.
 */
function evaluateTokens(tokens: Token[]): Fraction | null {
  for (const level of PRECEDENCE_LEVELS) {
    const splitIndex = findLastOperator(tokens, level);
    const token = tokens[splitIndex];
    if (token?.kind !== 'operator') continue; // splitIndex === -1 : pas d'opérateur de cette priorité
    const operator = token.operator;
    // Signe '-' initial : « -3x2 » se calcule comme 0 - 3x2.
    const isSign = splitIndex === 0 && operator === '-';
    const left = isSign ? fromInteger(0) : evaluateTokens(tokens.slice(0, splitIndex));
    const right = evaluateTokens(tokens.slice(splitIndex + 1));
    if (left === null || right === null) return null;
    return OPERATOR_TABLE[operator].apply(left, right);
  }

  // Plus d'opérateur : il doit rester exactement un nombre
  if (tokens.length !== 1 || tokens[0].kind !== 'number') return null;
  return fromInteger(tokens[0].value);
}

/** Index du dernier opérateur de priorité `precedence` dans `tokens`, ou -1. */
function findLastOperator(tokens: Token[], precedence: number): number {
  for (let i = tokens.length - 1; i >= 0; --i) {
    const token = tokens[i];
    if (token.kind === 'operator' && OPERATOR_TABLE[token.operator].precedence === precedence) return i;
  }
  return -1;
}

/**
 * Vrai si `value` n'est pas null et est égale à `target`.
 * Comparaison exacte avec equals (de './fraction') : plus besoin de tolérance.
 */
export function isTargetReached(value: Fraction | null, target: Fraction): boolean {
  if (value === null) return false;
  return equals(value, target);
}
