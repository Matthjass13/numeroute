import type { Grid, RandomFn, Cell} from './types';
import {DIGITS} from './types';
import { DEFAULT_CONFIG, type GridConfig } from './config';

/** Options de generateGrid : les réglages de GridConfig (par défaut ceux de DEFAULT_CONFIG), et plus. */
export interface GridOptions extends Partial<GridConfig> {
  /** Générateur aléatoire (Math.random par défaut). */
  random?: RandomFn;
  /** Nombre minimal de chiffres dans la grille (0 par défaut). */
  minDigits?: number;
}

/**
 * Crée une grille carrée size × size remplie aléatoirement de chiffres (DIGITS) et d'opérateurs
 * (`operators`, tous ceux de OPERATORS par défaut), avec environ `digitProportion` de chiffres.
 * Ex. : generateGrid({ size: 3, digitProportion: 0.5 }).
 *
 * La grille contient toujours au moins `minDigits` chiffres (bug n° 2, correction B) :
 * un chemin secret de `length` cases contient au moins ⌈length / 2⌉ chiffres,
 * l'appelant passe donc Math.ceil(length / 2).
 *
 * Utilise `random` (et pas Math.random directement) : les tests peuvent ainsi
 * fournir un générateur prévisible.
 */
export function generateGrid(options: GridOptions = {}): Grid {
  const { size, digitProportion, operators } = { ...DEFAULT_CONFIG.grid, ...options };
  const { random = Math.random, minDigits = 0 } = options;

  const cells: Cell[] = [];

  //Ajoute numberOfNumbers chiffres tirés au hasard
  // (au moins minDigits, pour qu'un chemin secret de la longueur voulue puisse exister)
  const numberOfNumbers = Math.max(minDigits, Math.floor(digitProportion*size*size));

  for(let i=0; i<numberOfNumbers; ++i) {
    const index = Math.floor(random()*DIGITS.length);
    cells.push(DIGITS[index]);
  }

  // Compléte avec des opérateurs jusqu'à size*size cases
  for(let i=numberOfNumbers; i<size*size; ++i) {
    const index = Math.floor(random()*operators.length);
    cells.push(operators[index]);
  }

  shuffleFisherYates(cells, random);

  // Découper la liste en lignes
  const grid: Grid = [];
  for (let r = 0; r < size; ++r) grid.push(cells.slice(r * size, (r + 1) * size));

  return grid;
}

/**
 * Mélange cells sur place.
 * Générique (<T>) : fonctionne pour une liste de cases (Cell[]) comme de positions (Position[]).
 */
export function shuffleFisherYates<T>(cells: T[], random:RandomFn) :void{
  for(let i=cells.length-1; i>0; i--) {
    const j = Math.floor(random()*(i+1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
}