import type { Grid } from '../src/logic/types';

/** Grille des mockups (mockups/GameScreen.png). */
export const MOCKUP_GRID: Grid = [
  ['4', '2', 'x', '1', '4'],
  ['2', '9', '-', '4', ':'],
  ['-', '1', '3', '+', '7'],
  ['-', '5', '0', 'x', '4'],
  ['4', '2', '3', '4', '6'],
];

/** Générateur pseudo-aléatoire prévisible : déplacé dans la logique du jeu (défi du jour). */
export { seededRandom } from '../src/logic/random';
