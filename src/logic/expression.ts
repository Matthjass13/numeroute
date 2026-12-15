import {
  CLOSE_PAREN,
  OPEN_PAREN,
  POWER_EXPONENT,
  POWER_MAX_BASE_DIGITS,
  isDigit,
  isOperator,
  isPower,
  type Operator,
  type Power,
} from './types';
import { add, divide, equals, fromInteger, multiply, subtract, type Fraction } from './fraction';

/*
 * Évaluation des expressions, en deux temps :
 * 1. tokenize : découpe le texte en morceaux (« (2+3)²x4 » → (, 2, +, 3, ), ², x, 4) ;
 * 2. un analyseur (parseExpression…) calcule le résultat en suivant la grammaire :
 *
 *      expression := [-] niveau₁ (op₁ niveau₁)*      ← signe « - » permis au début (et juste après « ( »)
 *      niveauₖ    := niveauₖ₊₁ (opₖ niveauₖ₊₁)*      ← un niveau par priorité de OPERATOR_TABLE (+ - puis x :)
 *      facteur    := (nombre | « ( » expression « ) ») [puissance]
 *
 * Pour ajouter un opérateur binaire : l'ajouter à OPERATORS (types.ts) puis à OPERATOR_TABLE.
 */

/** Morceau d'expression. */
export type Token =
  | { kind: 'number'; value: number }
  | { kind: 'operator'; operator: Operator }
  | { kind: 'power'; power: Power }
  | { kind: 'open' }
  | { kind: 'close' };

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
 * Découpe `expression` en morceaux : chiffres consécutifs = un seul nombre ; opérateurs, puissances
 * et parenthèses à part. « 9x4+30 » → [9, x, 4, +, 30] ; « 4²+1 » → [4, ², +, 1] ; « » → [].
 * Renvoie null pour un caractère inconnu, un nombre à plusieurs chiffres commençant par 0 (« 05 »),
 * ou un cube d'un nombre à plusieurs chiffres (« 12³ » ; le cube d'un groupe « (2+3)³ » est permis).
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
    } else if (isPower(c)) {
      tokens.push({ kind: 'power', power: c });
      i++;
    } else if (c === OPEN_PAREN || c === CLOSE_PAREN) {
      tokens.push({ kind: c === OPEN_PAREN ? 'open' : 'close' });
      i++;
    } else if (isDigit(c)) {
      let end = i;
      while (end < expression.length && isDigit(expression[end])) end++;
      const digits = expression.substring(i, end);
      if (digits.length > 1 && digits[0] === '0') return null;
      const power = expression[end];
      if (power !== undefined && isPower(power) && digits.length > POWER_MAX_BASE_DIGITS[power]) return null; // « 12³ »
      tokens.push({ kind: 'number', value: Number(digits) });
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
 * - priorités mathématiques : parenthèses, puis puissances, puis x et :, puis + et -,
 *   et de gauche à droite à priorité égale (OPERATOR_TABLE) ;
 * - résultat exact sous forme de fraction irréductible ("7:2" vaut 7/2, "9x4" vaut 36/1),
 *   calculé avec les fonctions de './fraction' (aucun nombre décimal) ;
 * - signe '-' permis au tout début ou juste après « ( » : "-3x2+1" vaut -5, "2x(-3+5)" vaut 4 ;
 *   ailleurs il est invalide ("3x-4") ;
 * - puissances ² et ³ sur le nombre ou le groupe qui les précède, calculées avant les opérateurs
 *   et avant le signe : "2x3²" vaut 18, "-3²" vaut -9, "(-3)²" vaut 9, "(2+3)²" vaut 25 ;
 *   "12³" est invalide (cube d'un nombre d'un seul chiffre) ;
 * - parenthèses imbriquées permises : "((1+2)x3-1)x2" vaut 16.
 *
 * Renvoie null si l'expression est invalide :
 * vide, commence par un opérateur autre que '-', finit par un opérateur, deux opérateurs consécutifs
 * (donc aussi "--3"), division par zéro, nombre à plusieurs chiffres commençant par 0 (ex. "05"),
 * puissance mal placée ("²4", "4²²", "4²3"), parenthèses mal formées ("(2+3", "2+3)", "()"),
 * multiplication sous-entendue ("2(3+4)", "(1+2)(3+4)").
 */
export function evaluate(expression: string): Fraction | null {
  const tokens = tokenize(expression);
  if (tokens === null) return null;
  const parser = new Parser(tokens);
  const value = parser.parseExpression();
  return parser.isDone() ? value : null; // morceaux restants : « 2(3+4) », « 2+3) »…
}

/** Analyseur récursif : lit les morceaux de gauche à droite et calcule au fur et à mesure. */
class Parser {
  private index = 0;

  constructor(private readonly tokens: Token[]) {}

  /** Vrai si tous les morceaux ont été lus. */
  isDone(): boolean {
    return this.index === this.tokens.length;
  }

  /** Expression complète (ou contenu d'une parenthèse), avec un éventuel signe « - » au début. */
  parseExpression(): Fraction | null {
    const first = this.peek();
    if (first?.kind === 'operator' && first.operator === '-') {
      // Signe : « -3x2+1 » = -(3x2)+1 ; il s'applique au premier terme, après puissances et x / :.
      this.index++;
      const term = this.parseLevel(1);
      return term === null ? null : this.continueLevel(0, subtract(fromInteger(0), term));
    }
    return this.parseLevel(0);
  }

  /** Suite d'éléments du niveau suivant reliés par les opérateurs de priorité PRECEDENCE_LEVELS[level]. */
  private parseLevel(level: number): Fraction | null {
    if (level >= PRECEDENCE_LEVELS.length) return this.parseFactor();
    const left = this.parseLevel(level + 1);
    return left === null ? null : this.continueLevel(level, left);
  }

  /** Après `left`, applique de gauche à droite les opérateurs du niveau `level` qui suivent. */
  private continueLevel(level: number, left: Fraction): Fraction | null {
    let result = left;
    for (;;) {
      const token = this.peek();
      if (token?.kind !== 'operator' || OPERATOR_TABLE[token.operator].precedence !== PRECEDENCE_LEVELS[level]) {
        return result;
      }
      this.index++;
      const right = this.parseLevel(level + 1);
      if (right === null) return null;
      const value = OPERATOR_TABLE[token.operator].apply(result, right);
      if (value === null) return null;
      result = value;
    }
  }

  /** Nombre ou groupe entre parenthèses, suivi d'une éventuelle puissance. */
  private parseFactor(): Fraction | null {
    const token = this.peek();
    let value: Fraction | null;
    if (token?.kind === 'number') {
      this.index++;
      value = fromInteger(token.value);
    } else if (token?.kind === 'open') {
      this.index++;
      value = this.parseExpression();
      if (this.peek()?.kind !== 'close') return null;
      this.index++;
    } else {
      return null;
    }
    const power = this.peek();
    if (value !== null && power?.kind === 'power') {
      this.index++;
      value = raise(value, POWER_EXPONENT[power.power]);
    }
    return value;
  }

  private peek(): Token | undefined {
    return this.tokens[this.index];
  }
}

/** `base` à la puissance `exponent` (entier ≥ 1). */
function raise(base: Fraction, exponent: number): Fraction {
  let result = base;
  for (let i = 1; i < exponent; i++) result = multiply(result, base);
  return result;
}

/**
 * Vrai si `value` n'est pas null et est égale à `target`.
 * Comparaison exacte avec equals (de './fraction') : plus besoin de tolérance.
 */
export function isTargetReached(value: Fraction | null, target: Fraction): boolean {
  if (value === null) return false;
  return equals(value, target);
}
