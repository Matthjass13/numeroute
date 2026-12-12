import type { Position } from './types';
import type { Puzzle } from './puzzle';
import { samePosition } from './path';

/*
 * Indices, donnés un par un dans l'ordre de la liste HINTS (bouton « Indice »).
 * Pour ajouter un indice : écrire un Hint et l'ajouter à HINTS (à la place voulue).
 * Pour en retirer un : l'enlever de HINTS. Le nombre d'indices disponibles suit tout seul.
 * Une nouvelle marque de case (CellMark) demande aussi son style : classe CSS « hint-<marque> » (style.css).
 */

/** Façon de mettre une case en évidence ; l'UI la dessine (classe CSS « hint-start »…). */
export type CellMark = 'start' | 'end';

export interface Hint {
  /** Texte affiché sous la grille quand l'indice est donné. */
  text: (puzzle: Puzzle) => string;
  /** Cases à mettre en évidence (facultatif), avec leur marque. */
  marks?: (puzzle: Puzzle) => { mark: CellMark; positions: Position[] };
}

/** Première case de la solution. */
export const startHint: Hint = {
  text: () => 'Départ : case orange',
  marks: (puzzle) => ({ mark: 'start', positions: [puzzle.secret[0]] }),
};

/** Dernière case de la solution. */
export const endHint: Hint = {
  text: () => 'Arrivée : case violette',
  marks: (puzzle) => ({ mark: 'end', positions: [puzzle.secret[puzzle.secret.length - 1]] }),
};

/** Longueur de la solution. */
export const lengthHint: Hint = {
  text: (puzzle) => `Longueur : ${puzzle.secret.length} cases`,
};

/** Indices disponibles, dans l'ordre où ils sont donnés. */
export const HINTS: readonly Hint[] = [startHint, endHint, lengthHint];

/** Textes des `count` premiers indices. */
export function hintTexts(puzzle: Puzzle, count: number, hints: readonly Hint[] = HINTS): string[] {
  return hints.slice(0, count).map((hint) => hint.text(puzzle));
}

/** Marques que les `count` premiers indices donnent à la case `pos` (souvent aucune). */
export function marksAt(puzzle: Puzzle, count: number, pos: Position, hints: readonly Hint[] = HINTS): CellMark[] {
  const marks: CellMark[] = [];
  for (const hint of hints.slice(0, count)) {
    const marked = hint.marks?.(puzzle);
    if (marked && marked.positions.some((p) => samePosition(p, pos))) marks.push(marked.mark);
  }
  return marks;
}
