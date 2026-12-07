import type { Grid, RandomFn } from '../src/logic/types';

/** Grille des mockups (mockups/GameScreen.png). */
export const MOCKUP_GRID: Grid = [
  ['4', '2', 'X', '1', '4'],
  ['2', '9', '-', '4', ':'],
  ['-', '1', '3', '+', '7'],
  ['-', '5', '0', 'X', '4'],
  ['4', '2', '3', '4', '6'],
];

/** Générateur pseudo-aléatoire prévisible : même graine → même suite de nombres. */
export function seededRandom(seed: number): RandomFn {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}
