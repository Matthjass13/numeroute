import type { Position } from './types';
import type { Puzzle } from './puzzle';
import type { HintConfig } from './config';
import { boundingRectangle, openPositions, isInRectangle, samePosition } from './path';

/*
 * Indices, donnés un par un dans l'ordre de la liste HINTS (bouton « Indice »), selon les réglages (hintsFor).
 * La longueur de la solution n'est pas un indice : elle est toujours affichée.
 * Pour ajouter un indice : écrire un Hint, avec son réglage (setting, un champ de HintConfig), et l'ajouter à HINTS (à la place voulue).
 * Pour en retirer un : l'enlever de HINTS. Le nombre d'indices disponibles suit tout seul.
 * Une nouvelle marque de case (CellMark) demande aussi son style : classe CSS « hint-<marque> » (style.css).
 */

/** Façon de mettre une case en évidence ; l'UI la dessine (classe CSS « hint-start »…). */
export type CellMark = 'start' | 'end' | 'outside';

export interface Hint {
  /** Texte affiché sous la grille quand l'indice est donné. */
  text: (puzzle: Puzzle) => string;
  /** Réglage de HintConfig qui permet cet indice (hintsFor). */
  setting: keyof HintConfig;
  /** Cases à mettre en évidence (facultatif), avec leur marque. */
  marks?: (puzzle: Puzzle) => { mark: CellMark; positions: Position[] };
}

/** Première case de la solution. */
export const startHint: Hint = {
  setting: 'startEnd',
  text: () => 'Départ : case orange',
  marks: (puzzle) => ({ mark: 'start', positions: [puzzle.secret[0]] }),
};

/** Dernière case de la solution. */
export const endHint: Hint = {
  setting: 'startEnd',
  text: () => 'Arrivée : case violette',
  marks: (puzzle) => ({ mark: 'end', positions: [puzzle.secret[puzzle.secret.length - 1]] }),
};

/** Cases en dehors du plus petit rectangle qui contient la solution : barrées d'une croix rouge. */
export const rectangleHint: Hint = {
  setting: 'zone',
  text: (puzzle) =>
    outsideRectangle(puzzle).length === 0
      ? 'Zone : la solution s’étend sur toute la grille'
      : 'Zone : la solution évite les cases barrées',
  marks: (puzzle) => ({ mark: 'outside', positions: outsideRectangle(puzzle) }),
};

/** Cases de la grille (hors murs) en dehors du plus petit rectangle contenant le chemin secret. */
function outsideRectangle(puzzle: Puzzle): Position[] {
  const rect = boundingRectangle(puzzle.secret);
  return openPositions(puzzle.grid).filter((pos) => !isInRectangle(rect, pos));
}

/** Tous les indices, dans l'ordre où ils sont donnés. */
export const HINTS: readonly Hint[] = [rectangleHint, startHint, endHint];

/** Indices d'une partie selon les réglages : ceux de HINTS que `config` permet, dans le même ordre. */
export function hintsFor(config: HintConfig): Hint[] {
  return HINTS.filter((hint) => config[hint.setting]);
}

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
