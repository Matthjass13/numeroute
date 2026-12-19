import { createPuzzle } from '../logic/puzzle';
import {
  clearPath,
  finishPath,
  giveUp,
  hintsLeft,
  isOnTarget,
  isOver,
  isSolutionShown,
  newGame,
  pathValue,
  revealNextCell,
  showNextHint,
  startPath,
  visitCell,
  type GameState,
} from '../logic/game';
import { hintsFor, hintTexts, marksAt } from '../logic/hints';
import { cellAt, pathToExpression } from '../logic/path';
import { isPower, isWall, POWER_EXPONENT, type Cell, type Position } from '../logic/types';
import { createTrace, drawTrace } from './trace';
import { formatExpression, showValue } from './format';
import type { Screen } from './screens';
import { loadSettings } from './settings';
import { settingsToConfig } from '../logic/settings';

/*
 * Écran de jeu : affichage, toucher / souris et minuteurs.
 * Les règles et l'état de la partie sont dans '../logic/game' : ici, on appelle ses fonctions
 * puis on redessine (updateDisplay pour le tracé et le résultat, updateHints pour le reste).
 */

/** Délai avant d'effacer un chemin raté, en millisecondes. */
const CLEAR_DELAY_MS = 700;
/** Part centrale d'une case qui « capte » le doigt : facilite les diagonales. */
const HITBOX_RATIO = 0.7;
/** Délai entre deux cases de l'animation de la solution, en millisecondes. */
const REVEAL_STEP_MS = 350;

/** Classes CSS d'une case selon son contenu (hors marques des indices) : « cell », plus « wall » ou « power ». */
function cellClasses(symbol: Cell): string[] {
  if (isWall(symbol)) return ['cell', 'wall'];
  if (isPower(symbol)) return ['cell', 'power'];
  return ['cell'];
}

export const mountGame: Screen = (root, navigate) => {
  root.innerHTML = `
    <main class="game">
      <div class="target" aria-label="Nombre à trouver"></div>
      <div class="length"></div>
      <div class="result" aria-live="polite">?</div>
      <div class="grid"></div>
      <ul class="hints" aria-live="polite"></ul>
      <div class="actions">
        <button class="hint" type="button">Indice</button>
        <button class="reveal" type="button">Solution</button>
        <button class="new-game" type="button">Rejouer</button>
        <button class="back" type="button">Menu</button>
      </div>
    </main>
  `;
  const targetEl = root.querySelector<HTMLDivElement>('.target')!;
  const lengthEl = root.querySelector<HTMLDivElement>('.length')!;
  const resultEl = root.querySelector<HTMLDivElement>('.result')!;
  const gridEl = root.querySelector<HTMLDivElement>('.grid')!;
  const hintsEl = root.querySelector<HTMLUListElement>('.hints')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('.hint')!;
  const revealBtn = root.querySelector<HTMLButtonElement>('.reveal')!;
  const newGameBtn = root.querySelector<HTMLButtonElement>('.new-game')!;
  const trace = createTrace();

  /** Partie en cours ; undefined si sa création a échoué (erreur affichée). */
  let state: GameState | undefined;
  /** Vrai pendant un tracé (doigt posé / bouton de souris enfoncé). */
  let dragging = false;
  let clearTimer: number | undefined;
  let revealTimer: number | undefined;

  function start(): void {
    window.clearTimeout(clearTimer);
    window.clearInterval(revealTimer);
    dragging = false;
    try {
      const config = settingsToConfig(loadSettings());
      state = newGame(createPuzzle(config), hintsFor(config.hints));
    } catch (error) {
      state = undefined;
      showError(error);
      return;
    }
    resultEl.classList.remove('error');
    showValue(targetEl, state.target);
    lengthEl.textContent = `Chemin de ${state.secret.length} cases`;
    renderGrid(state);
    updateDisplay(state);
    updateHints(state);
  }

  /** Affiche les indices déjà donnés (cases marquées, textes) et l'état des boutons. */
  function updateHints(game: GameState): void {
    for (const cell of gridEl.querySelectorAll<HTMLDivElement>('.cell')) {
      const pos = { row: Number(cell.dataset.row), col: Number(cell.dataset.col) };
      const marks = marksAt(game, game.hintsShown, pos, game.hints);
      cell.className = [...cellClasses(cellAt(game.grid, pos)), ...marks.map((mark) => `hint-${mark}`)].join(' ');
    }

    const texts = hintTexts(game, game.hintsShown, game.hints);
    // Fin de l'animation de la solution : l'expression complète, en toutes lettres
    if (isSolutionShown(game)) {
      texts.push(`Solution : ${formatExpression(pathToExpression(game.grid, game.secret))}`);
    }
    hintsEl.replaceChildren(
      ...texts.map((text) => {
        const item = document.createElement('li');
        item.textContent = text;
        return item;
      }),
    );

    const remaining = hintsLeft(game);
    // Aucun indice proposé par les réglages : pas de bouton
    hintBtn.hidden = game.hints.length === 0;
    hintBtn.disabled = remaining === 0 || isOver(game);
    hintBtn.textContent = remaining === 0 ? 'Plus d’indice' : `Indice (${remaining})`;
    revealBtn.disabled = isOver(game);
  }

  /** Abandon : efface le tracé du joueur puis dessine le chemin secret case par case. */
  function revealSolution(): void {
    if (!state || !giveUp(state)) return;
    const game = state;
    window.clearTimeout(clearTimer);
    dragging = false;
    updateDisplay(game);
    updateHints(game);
    revealTimer = window.setInterval(() => {
      revealNextCell(game);
      updateDisplay(game);
      if (isSolutionShown(game)) {
        window.clearInterval(revealTimer);
        updateHints(game);
      }
    }, REVEAL_STEP_MS);
  }

  function renderGrid(game: GameState): void {
    gridEl.innerHTML = '';
    gridEl.style.setProperty('--size', String(game.grid.length));
    game.grid.forEach((row, r) => {
      row.forEach((symbol, c) => {
        const cell = document.createElement('div');
        // Mur : case noire, sans texte
        cell.className = cellClasses(symbol).join(' ');
        if (isPower(symbol)) {
          // Puissance : petit exposant (2 ou 3) en haut à droite de la case
          const exponent = document.createElement('span');
          exponent.className = 'exponent';
          exponent.textContent = String(POWER_EXPONENT[symbol]);
          cell.setAttribute('aria-label', symbol === '²' ? 'au carré' : 'au cube');
          cell.append(exponent);
        } else if (!isWall(symbol)) {
          cell.textContent = symbol; // mur : case noire, sans texte
        }
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        gridEl.append(cell);
      });
    });
    gridEl.append(trace.svg);
  }

  /** Redessine le tracé et le résultat du chemin. */
  function updateDisplay(game: GameState): void {
    const value = pathValue(game);
    const reached = isOnTarget(game);
    drawTrace(trace, game.path, game.grid.length);
    trace.svg.classList.toggle('right', reached);

    resultEl.classList.remove('right', 'wrong');
    if (game.path.length === 0) {
      resultEl.textContent = '?';
      return;
    }
    if (value === null) {
      resultEl.textContent = '…';
      return;
    }
    showValue(resultEl, value);
    resultEl.classList.add(reached ? 'right' : 'wrong');
  }

  /** Case sous le doigt / la souris, seulement si on est près de son centre. */
  function cellUnder(x: number, y: number): Position | null {
    const cell = document.elementFromPoint(x, y)?.closest<HTMLDivElement>('.cell');
    if (!cell || !gridEl.contains(cell)) return null;
    const rect = cell.getBoundingClientRect();
    const marginX = (rect.width * (1 - HITBOX_RATIO)) / 2;
    const marginY = (rect.height * (1 - HITBOX_RATIO)) / 2;
    const inside =
      x >= rect.left + marginX && x <= rect.right - marginX && y >= rect.top + marginY && y <= rect.bottom - marginY;
    if (!inside) return null;
    return { row: Number(cell.dataset.row), col: Number(cell.dataset.col) };
  }

  gridEl.addEventListener('pointerdown', (event) => {
    if (!state || isOver(state)) return;
    const pos = cellUnder(event.clientX, event.clientY);
    if (!pos) return;
    window.clearTimeout(clearTimer);
    gridEl.setPointerCapture(event.pointerId);
    dragging = true;
    startPath(state, pos);
    updateDisplay(state);
  });

  gridEl.addEventListener('pointermove', (event) => {
    if (!state || !dragging) return;
    const pos = cellUnder(event.clientX, event.clientY);
    if (pos && visitCell(state, pos)) updateDisplay(state);
  });

  /** Fin du tracé : victoire, ou chemin effacé après CLEAR_DELAY_MS. */
  const stopDrag = () => {
    if (!state || !dragging) return;
    const game = state;
    dragging = false;
    if (finishPath(game)) {
      updateHints(game);
      return;
    }
    clearTimer = window.setTimeout(() => {
      clearPath(game);
      updateDisplay(game);
    }, CLEAR_DELAY_MS);
  };
  gridEl.addEventListener('pointerup', stopDrag);
  gridEl.addEventListener('pointercancel', stopDrag);

  hintBtn.addEventListener('click', () => {
    if (state && showNextHint(state)) updateHints(state);
  });
  revealBtn.addEventListener('click', revealSolution);
  newGameBtn.addEventListener('click', start);
  root.querySelector<HTMLButtonElement>('.back')!.addEventListener('click', () => navigate('menu'));

  function showError(error: unknown): void {
    const message = error instanceof Error ? error.message : String(error);
    targetEl.textContent = '!';
    lengthEl.textContent = '';
    resultEl.textContent = `Logique du jeu : ${message}`;
    resultEl.classList.add('error');
    gridEl.innerHTML = '';
    hintsEl.replaceChildren();
    hintBtn.disabled = true;
    revealBtn.disabled = true;
    console.error(error);
  }

  start();

  // En quittant l'écran : arrêt des minuteurs (tracé raté, animation de la solution)
  return () => {
    window.clearTimeout(clearTimer);
    window.clearInterval(revealTimer);
  };
};
