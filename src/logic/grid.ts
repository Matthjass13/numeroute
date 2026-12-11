import type { Grid, RandomFn, Cell} from './types';
import {DIGITS, OPERATORS} from './types';

/**
 * Crée une grille carrée size × size remplie aléatoirement de chiffres et d'opérateurs
 * (voir DIGITS et OPERATORS dans types.ts), avec environ `numberProportion` de chiffres.
 *
 * La grille contient toujours au moins `minDigits` chiffres (bug n° 2, correction B) :
 * un chemin secret de `length` cases contient au moins ⌈length / 2⌉ chiffres,
 * l'appelant passe donc Math.ceil(length / 2).
 *
 * Utilise `random` (et pas Math.random directement) : les tests peuvent ainsi
 * fournir un générateur prévisible.
 */
export function generateGrid(size: number, random: RandomFn = Math.random, numberProportion=0.6, minDigits = 0): Grid {

  const cells: Cell[] = [];

  //Ajoute numberOfNumbers chiffres tirés au hasard
  // (au moins minDigits, pour qu'un chemin secret de la longueur voulue puisse exister)
  const numberOfNumbers = Math.max(minDigits, Math.floor(numberProportion*size*size));

  for(let i=0; i<numberOfNumbers; ++i) {
    const index = Math.floor(random()*DIGITS.length);
    cells.push(DIGITS[index]);
  }

  // Compléte avec des opérateurs jusqu'à size*size cases
  for(let i=numberOfNumbers; i<size*size; ++i) {
    const index = Math.floor(random()*OPERATORS.length);
    cells.push(OPERATORS[index]);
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