import type { Grid, RandomFn } from './types';
import { todo } from './todo';

/**
 * Crée une grille carrée size × size remplie aléatoirement de chiffres et d'opérateurs
 * (voir DIGITS et OPERATORS dans types.ts). La proportion chiffres / opérateurs est à toi de la choisir.
 *
 * Utilise `random` (et pas Math.random directement) : les tests peuvent ainsi
 * fournir un générateur prévisible.
 */
export function generateGrid(size: number, random: RandomFn = Math.random): Grid {
  return todo(size, random);
}
