import type { Operator } from './types';

/**
 * Évalue une expression comme "9X4+30".
 *
 * Règles :
 * - chiffres consécutifs = un seul nombre ("30" vaut trente) ;
 * - priorités mathématiques : X et : avant + et -, puis de gauche à droite ;
 * - résultats décimaux autorisés ("7:2" vaut 3.5) ;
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
export function evaluate(expression: string): number | null {
  // D'abord + et - (appliqués en dernier), puis X et :
  const priorityLevels: Operator[][] = [['+', '-'], ['X', ':']];

  for (const operators of priorityLevels) {
    const splitIndex = findLastOperator(expression, operators);
    if (splitIndex !== -1) {
      let left = evaluate(expression.substring(0, splitIndex));
      const right = evaluate(expression.substring(splitIndex + 1));
      if(splitIndex===0 && expression.charAt(splitIndex)=='-') {
        left = 0;
      }
      if (left === null || right === null) return null;
      return applyOperator(left, expression.charAt(splitIndex) as Operator, right);
    }
  }

  // Plus d'opérateur : ce qui reste doit être un nombre
  if (!/^[0-9]+$/.test(expression)) return null;
  if (expression.length > 1 && expression[0] === '0') return null;
  return Number(expression);
}

/** Index du dernier caractère de `expression` appartenant à `operators`, ou -1. */
function findLastOperator(expression: string, operators: Operator[]): number {
  for (let i = expression.length - 1; i >= 0; --i) {
    if (operators.includes(expression.charAt(i) as Operator)) return i;
  }
  return -1;
}

/** Calcule `left operator right`. Renvoie null pour une division par zéro. */
function applyOperator(left: number, operator: Operator, right: number): number | null {
  switch (operator) {
    case '+': return left + right;
    case '-': return left - right;
    case 'X': return left * right;
    case ':': return right === 0 ? null : left / right;
  }
}



/**
 * Vrai si `value` n'est pas null et est égale à `target`.
 * Tolérance de 1e-9 pour absorber les erreurs d'arrondi des nombres décimaux.
 */
export function isTargetReached(value: number | null, target: number): boolean {
  if(value === null) return false;
  return (Math.abs(value-target)<=1e-9);
}
