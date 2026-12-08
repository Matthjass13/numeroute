import type { Operator } from './types';
import { add, divide, equals, fromInteger, multiply, subtract, type Fraction } from './fraction';

/**
 * Évalue une expression comme "9X4+30".
 *
 * Règles :
 * - chiffres consécutifs = un seul nombre ("30" vaut trente) ;
 * - priorités mathématiques : X et : avant + et -, puis de gauche à droite ;
 * - résultat exact sous forme de fraction irréductible ("7:2" vaut 7/2, "9X4" vaut 36/1),
 *   calculé avec les fonctions de './fraction' (aucun nombre décimal) ;
 * - l'expression peut commencer par un signe '-' : "-3X2+1" vaut (-3)X2+1 = -5.
 *   Seulement au tout début : "3X-4" reste invalide.
 *
 * Renvoie null si l'expression est invalide :
 * vide, commence par un opérateur autre que '-', finit par un opérateur,
 * deux opérateurs consécutifs (donc aussi "--3"), division par zéro,
 * nombre à plusieurs chiffres commençant par 0 (ex. "05" ; mais "0" seul est valide).
 * 
 * Méthode récursive
 */
export function evaluate(expression: string): Fraction | null {
  // D'abord + et - (appliqués en dernier), puis X et :
  const priorityLevels: Operator[][] = [['+', '-'], ['X', ':']];

  for (const operators of priorityLevels) {
    const splitIndex = findLastOperator(expression, operators);
    if (splitIndex !== -1) {
      let left = evaluate(expression.substring(0, splitIndex));
      const right = evaluate(expression.substring(splitIndex + 1));
      if(splitIndex===0 && expression.charAt(splitIndex)=='-') {
        left = fromInteger(0);
      }
      if (left === null || right === null) return null;
      return applyOperator(left, expression.charAt(splitIndex) as Operator, right);
    }
  }

  // Plus d'opérateur : ce qui reste doit être un nombre
  if (!/^[0-9]+$/.test(expression)) return null;
  if (expression.length > 1 && expression[0] === '0') return null;
  return fromInteger(Number(expression));
}

/** Index du dernier caractère de `expression` appartenant à `operators`, ou -1. */
function findLastOperator(expression: string, operators: Operator[]): number {
  for (let i = expression.length - 1; i >= 0; --i) {
    if (operators.includes(expression.charAt(i) as Operator)) return i;
  }
  return -1;
}

/** Calcule `left operator right`. Renvoie null pour une division par zéro. */
function applyOperator(left: Fraction, operator: Operator, right: Fraction): Fraction | null {
  switch (operator) {
    case '+': return add(left, right);
    case '-': return subtract(left, right);
    case 'X': return multiply(left, right);
    case ':': return equals(right, fromInteger(0)) ? null : divide(left, right);
  }
}



/**
 * Vrai si `value` n'est pas null et est égale à `target`.
 * Comparaison exacte avec equals (de './fraction') : plus besoin de tolérance.
 */
export function isTargetReached(value: Fraction | null, target: Fraction): boolean {
  if(value===null) return false;
  return equals(value, target);
}
