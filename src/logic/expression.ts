import { todo } from './todo';

/**
 * Évalue une expression comme "9X4+30".
 *
 * Règles :
 * - chiffres consécutifs = un seul nombre ("30" vaut trente) ;
 * - priorités mathématiques : X et : avant + et -, puis de gauche à droite ;
 * - résultats décimaux autorisés ("7:2" vaut 3.5).
 *
 * Renvoie null si l'expression est invalide :
 * vide, commence ou finit par un opérateur, deux opérateurs consécutifs, division par zéro.
 */
export function evaluate(expression: string): number | null {
  return todo(expression);
}

/**
 * Vrai si `value` n'est pas null et est égale à `target`.
 * Tolérance de 1e-9 pour absorber les erreurs d'arrondi des nombres décimaux.
 */
export function isTargetReached(value: number | null, target: number): boolean {
  return todo(value, target);
}
