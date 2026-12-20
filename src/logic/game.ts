import type { Path, Position } from './types';
import type { Fraction } from './fraction';
import type { Puzzle } from './puzzle';
import { evaluate, isTargetReached } from './expression';
import { canExtendPath, isOpen, pathToExpression, samePosition } from './path';
import { HINTS, type Hint } from './hints';

/*
 * État d'une partie et ce que le joueur peut en faire, sans DOM ni minuteur :
 * l'UI appelle ces fonctions puis redessine. Elles modifient `state` sur place
 * et renvoient en général vrai si quelque chose a changé.
 */

/** En cours, gagnée, ou abandonnée (solution demandée). */
export type GameStatus = 'playing' | 'won' | 'revealed';

/** Partie en cours : l'énigme (grille, cible, chemin secret) et ce que le joueur en a fait. */
export interface GameState extends Puzzle {
  /** Chemin tracé par le joueur ; après abandon, partie déjà dessinée de la solution. */
  path: Path;
  /** Indices que le joueur peut demander, dans l'ordre (hintsFor selon les réglages). */
  hints: readonly Hint[];
  /** Nombre d'indices déjà donnés (0 à hints.length). */
  hintsShown: number;
  status: GameStatus;
  /** Début de la partie (chronomètre), en millisecondes (comme Date.now()). */
  startedAt: number;
  /** Fin de la partie (victoire ou abandon) ; null tant qu'elle est en cours. */
  endedAt: number | null;
}

/**
 * Nouvelle partie sur l'énigme `puzzle`, pas encore jouée, avec les indices `hints` (tous par défaut), aucun encore donné.
 * Le chronomètre part de `now` (maintenant par défaut).
 */
export function newGame(puzzle: Puzzle, hints: readonly Hint[] = HINTS, now: number = Date.now()): GameState {
  return { ...puzzle, hints, path: [], hintsShown: 0, status: 'playing', startedAt: now, endedAt: null };
}

/** Temps de jeu en millisecondes : jusqu'à la fin de la partie, ou jusqu'à `now` si elle est en cours. */
export function elapsedMs(state: GameState, now: number = Date.now()): number {
  return Math.max(0, (state.endedAt ?? now) - state.startedAt);
}

/** Partie terminée (gagnée ou abandonnée) : on ne peut plus tracer ni demander d'indice. */
export function isOver(state: GameState): boolean {
  return state.status !== 'playing';
}

/** Valeur du chemin tracé ; null s'il est vide ou si son expression est invalide. */
export function pathValue(state: GameState): Fraction | null {
  if (state.path.length === 0) return null;
  return evaluate(pathToExpression(state.grid, state.path));
}

/** Vrai si le chemin tracé vaut la cible. */
export function isOnTarget(state: GameState): boolean {
  return isTargetReached(pathValue(state), state.target);
}

/** Commence un nouveau tracé sur la case `pos` (l'ancien est effacé). Faux si la partie est finie ou si `pos` est un mur. */
export function startPath(state: GameState, pos: Position): boolean {
  if (isOver(state) || !isOpen(state.grid, pos)) return false;
  state.path = [pos];
  return true;
}

/**
 * Le doigt passe sur la case `pos` pendant le tracé :
 * - avant-dernière case du chemin → retour en arrière (la dernière case est retirée) ;
 * - case voisine libre (pas déjà dans le chemin, pas un mur) → ajoutée au chemin ;
 * - sinon rien ne change.
 * Vrai si le chemin a changé.
 */
export function visitCell(state: GameState, pos: Position): boolean {
  if (isOver(state)) return false;
  const path = state.path;
  const last = path.at(-1);
  const beforeLast = path.at(-2);
  if (last && samePosition(last, pos)) return false;
  if (beforeLast && samePosition(beforeLast, pos)) {
    path.pop();
    return true;
  }
  if (!isOpen(state.grid, pos) || !canExtendPath(path, pos, state.shape)) return false;
  path.push(pos);
  return true;
}

/**
 * Le joueur lève le doigt. Si le chemin vaut la cible, la partie est gagnée (chronomètre arrêté à `now`) : renvoie vrai.
 * Sinon renvoie faux ; le chemin reste affiché jusqu'à clearPath.
 */
export function finishPath(state: GameState, now: number = Date.now()): boolean {
  if (isOver(state) || !isOnTarget(state)) return false;
  state.status = 'won';
  state.endedAt = now;
  return true;
}

/** Efface le chemin tracé (après un essai raté). */
export function clearPath(state: GameState): void {
  if (!isOver(state)) state.path = [];
}

/** Nombre d'indices qu'on peut encore demander. */
export function hintsLeft(state: GameState): number {
  return state.hints.length - state.hintsShown;
}

/** Donne l'indice suivant. Faux s'il n'en reste plus ou si la partie est finie. */
export function showNextHint(state: GameState): boolean {
  if (isOver(state) || hintsLeft(state) <= 0) return false;
  state.hintsShown++;
  return true;
}

/** Abandon : la partie est finie sans victoire (chronomètre arrêté à `now`), le tracé est effacé (la solution va être dessinée). */
export function giveUp(state: GameState, now: number = Date.now()): boolean {
  if (isOver(state)) return false;
  state.status = 'revealed';
  state.endedAt = now;
  state.path = [];
  return true;
}

/**
 * Après abandon : ajoute la case suivante de la solution au chemin dessiné.
 * Faux s'il n'y a rien à ajouter (pas d'abandon, ou solution déjà entièrement dessinée).
 */
export function revealNextCell(state: GameState): boolean {
  if (state.status !== 'revealed' || isSolutionShown(state)) return false;
  state.path.push(state.secret[state.path.length]);
  return true;
}

/** Vrai quand la solution est entièrement dessinée, après abandon. */
export function isSolutionShown(state: GameState): boolean {
  return state.status === 'revealed' && state.path.length === state.secret.length;
}
