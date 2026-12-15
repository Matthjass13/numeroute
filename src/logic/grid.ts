import type { Grid, RandomFn, Cell} from './types';
import {CLOSE_PAREN, DIGITS, OPEN_PAREN, POWERS, WALL} from './types';
import { DEFAULT_CONFIG, wallCount, type GridConfig } from './config';

/** Options de generateGrid : les réglages de GridConfig (par défaut ceux de DEFAULT_CONFIG), et plus. */
export interface GridOptions extends Partial<GridConfig> {
  /** Générateur aléatoire (Math.random par défaut). */
  random?: RandomFn;
  /** Nombre minimal de chiffres dans la grille (0 par défaut). */
  minDigits?: number;
}

/**
 * Crée une grille carrée size × size remplie aléatoirement de chiffres (DIGITS) et d'opérateurs
 * (`operators`, tous ceux de OPERATORS par défaut), avec environ `digitProportion` de chiffres
 * parmi les cases qui ne sont pas des murs.
 * Ex. : generateGrid({ size: 3, digitProportion: 0.5 }).
 *
 * Murs : `walls` cases noires (WALL) placées au hasard, par défaut `size` (voir wallCount) ;
 * leur nombre est réduit s'il ne laisse pas la place aux `minDigits` chiffres.
 * Puissances : `powers` cases ² ou ³ (au hasard), à la place d'autant de chiffres,
 * sans descendre sous `minDigits` chiffres (moins de puissances sinon).
 * Parenthèses : `parentheses` paires « ( » / « ) » placées au hasard, à la place d'opérateurs
 * (moins s'il resterait moins de MIN_OPERATORS opérateurs).
 *
 * La grille contient toujours au moins `minDigits` chiffres (bug n° 2, correction B) :
 * un chemin secret de `length` cases contient au moins ⌈length / 2⌉ chiffres,
 * l'appelant passe donc Math.ceil(length / 2).
 *
 * Utilise `random` (et pas Math.random directement) : les tests peuvent ainsi
 * fournir un générateur prévisible.
 */
/** Nombre d'opérateurs que les parenthèses laissent toujours dans la grille. */
export const MIN_OPERATORS = 2;

export function generateGrid(options: GridOptions = {}): Grid {
  const { size, digitProportion, operators, powers, parentheses } = { ...DEFAULT_CONFIG.grid, ...options };
  const { random = Math.random, minDigits = 0 } = options;

  const cells: Cell[] = [];

  // Murs : `walls` (par défaut `size`), sans jamais empêcher de placer les minDigits chiffres
  const walls = Math.max(0, Math.min(wallCount({ size, walls: options.walls }), size * size - minDigits));
  for (let i = 0; i < walls; ++i) cells.push(WALL);

  // Cases ouvertes (hors murs) : la proportion de chiffres s'applique à elles
  const openCells = size * size - walls;

  // Part des chiffres : numberOfNumbers cases (au moins minDigits, pour qu'un chemin secret
  // de la longueur voulue puisse exister), dont numberOfPowers puissances à la place de chiffres
  const numberOfNumbers = Math.max(minDigits, Math.floor(digitProportion*openCells));
  const numberOfPowers = Math.max(0, Math.min(powers, numberOfNumbers - minDigits));

  for(let i=0; i<numberOfNumbers-numberOfPowers; ++i) {
    const index = Math.floor(random()*DIGITS.length);
    cells.push(DIGITS[index]);
  }

  // Puissances (² ou ³ au hasard)
  for (let i = 0; i < numberOfPowers; ++i) {
    cells.push(POWERS[Math.floor(random() * POWERS.length)]);
  }

  // Parenthèses : autant de « ( » que de « ) », sur la place restante pour les opérateurs,
  // en laissant toujours au moins MIN_OPERATORS opérateurs (sinon, en 3 × 3, plus de chemin possible)
  const pairs = Math.max(0, Math.min(parentheses, Math.floor((size * size - walls - numberOfNumbers - MIN_OPERATORS) / 2)));
  for (let i = 0; i < pairs; ++i) cells.push(OPEN_PAREN, CLOSE_PAREN);

  // Compléte avec des opérateurs jusqu'à size*size cases
  for(let i=walls+numberOfNumbers+2*pairs; i<size*size; ++i) {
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