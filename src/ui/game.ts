import { createPuzzle } from '../logic/puzzle';
import {
  clearPath,
  elapsedMs,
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
import { clearedPath } from '../logic/tetris';
import { isEmpty, isPower, isWall, POWER_EXPONENT, type Cell, type Grid, type GridShape, type Position } from '../logic/types';
import { createTrace, drawTrace } from './trace';
import { boardGeometry, hexPoints, type BoardGeometry } from './geometry';
import { formatClock, formatExpression, showValue } from './format';
import type { Navigate, Screen } from './screens';
import { loadSettings } from './settings';
import { settingsToConfig } from '../logic/settings';

/*
 * Écran de jeu : affichage, toucher / souris et minuteurs.
 * Les règles et l'état de la partie sont dans '../logic/game' : ici, on appelle ses fonctions
 * puis on redessine (updateDisplay pour le tracé et le résultat, updateHints pour le reste).
 * Le même écran sert à plusieurs modes de jeu (GameMode) : partie normale (mountGame), défi du jour (ui/daily.ts),
 * mode Tetris (ui/tetris.ts : plusieurs manches à la suite, voir GameMode.next).
 */

/** Suite d'une manche finie (GameMode.next) : la manche suivante, ou la fin de la partie avec la grille finale. */
export type NextRound = { game: GameState } | { over: true; grid: Grid; message: string };

/** Ce qui change d'un mode de jeu à l'autre sur l'écran de jeu. */
export interface GameMode {
  /** Crée la partie à afficher (peut lever une erreur, affichée à l'écran). */
  createGame(): GameState;
  /** Titre au-dessus de la cible (« Défi #12 — Débutant »), lu après createGame ; aucun si absent. */
  title?(): string;
  /** Bouton « Rejouer » (nouvelle partie). */
  replay: boolean;
  /** Chronomètre affiché. */
  timer: boolean;
  /** Appelé quand la partie se termine (victoire ou abandon), pour l'enregistrer. */
  onEnd?(state: GameState): void;
  /** Texte à partager une fois la partie finie : bouton « Partager » s'il est donné. */
  shareText?(state: GameState): string;
  /**
   * Plusieurs manches à la suite (mode Tetris) : appelé quand une manche est finie, une fois les cases
   * effacées (clearedPath) disparues en fondu. Renvoie la manche suivante, ou la fin de la partie ;
   * null : rien ne change. Absent : une seule manche.
   */
  next?(state: GameState): NextRound | null;
}

/** Partie normale : énigme selon les paramètres du joueur, « Rejouer » pour en avoir une autre. */
const NORMAL_MODE: GameMode = {
  createGame() {
    const config = settingsToConfig(loadSettings());
    return newGame(createPuzzle(config), hintsFor(config.hints));
  },
  replay: true,
  timer: false,
};

/** Délai avant d'effacer un chemin raté, en millisecondes. */
const CLEAR_DELAY_MS = 700;
/** Part centrale d'une case qui « capte » le doigt : facilite les diagonales. */
const HITBOX_RATIO = 0.7;
/**
 * Hexagones : distance maximale au centre de la case, en part de la demi-hauteur.
 * Pas de diagonales entre hexagones (toutes les voisines partagent un côté) : la zone peut être plus large.
 */
const HEX_HITBOX_RATIO = 0.85;
const SVG_NS = 'http://www.w3.org/2000/svg';
/** Délai entre deux cases de l'animation de la solution, en millisecondes. */
const REVEAL_STEP_MS = 350;
/** Délai entre deux mises à jour du chronomètre affiché, en millisecondes. */
const CLOCK_STEP_MS = 250;
/** Durée du message « Copié ! » sur le bouton « Partager », en millisecondes. */
const COPIED_MS = 2000;
/** Plusieurs manches (GameMode.next) : pause avant le fondu après une victoire, en millisecondes. */
const WIN_PAUSE_MS = 600;
/** Plusieurs manches : pause avant le fondu, une fois la solution entièrement dessinée, en millisecondes. */
const SOLUTION_PAUSE_MS = 1500;
/** Durée du fondu des cases effacées (comme la transition de .cell.vanishing dans style.css), en millisecondes. */
const FADE_MS = 400;

/** Classes CSS d'une case selon son contenu (hors marques des indices) : « cell », plus « wall », « empty » ou « power ». */
function cellClasses(symbol: Cell): string[] {
  if (isWall(symbol)) return ['cell', 'wall'];
  if (isEmpty(symbol)) return ['cell', 'empty'];
  if (isPower(symbol)) return ['cell', 'power'];
  return ['cell'];
}

export const mountGame: Screen = (root, navigate) => mountGameScreen(root, navigate, NORMAL_MODE);

/** Monte l'écran de jeu dans `root` pour le mode `mode` ; renvoie son nettoyage (comme un Screen). */
export function mountGameScreen(root: HTMLElement, navigate: Navigate, mode: GameMode): () => void {
  root.innerHTML = `
    <main class="game">
      <p class="mode-title" hidden></p>
      <div class="clock" aria-label="Temps de jeu" hidden></div>
      <div class="target" aria-label="Nombre à trouver"></div>
      <div class="length"></div>
      <div class="result" aria-live="polite">?</div>
      <div class="grid"></div>
      <ul class="hints" aria-live="polite"></ul>
      <div class="actions">
        <button class="hint" type="button">Indice</button>
        <button class="reveal" type="button">Solution</button>
        <button class="share" type="button" hidden>Partager</button>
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
  const shareBtn = root.querySelector<HTMLButtonElement>('.share')!;
  const titleEl = root.querySelector<HTMLParagraphElement>('.mode-title')!;
  const clockEl = root.querySelector<HTMLDivElement>('.clock')!;
  newGameBtn.hidden = !mode.replay;
  clockEl.hidden = !mode.timer;
  const trace = createTrace();
  /** Géométrie de la grille affichée (renderGrid) : centres des cases, pour le tracé et le doigt. */
  let geometry: BoardGeometry = boardGeometry(5, 'square');

  /** Partie en cours ; undefined si sa création a échoué (erreur affichée). */
  let state: GameState | undefined;
  /** Vrai pendant un tracé (doigt posé / bouton de souris enfoncé). */
  let dragging = false;
  let clearTimer: number | undefined;
  let revealTimer: number | undefined;
  let clockTimer: number | undefined;
  let copiedTimer: number | undefined;
  let nextTimer: number | undefined;

  function start(): void {
    window.clearTimeout(clearTimer);
    window.clearInterval(revealTimer);
    window.clearTimeout(nextTimer);
    dragging = false;
    try {
      state = mode.createGame();
    } catch (error) {
      state = undefined;
      showError(error);
      return;
    }
    show(state);
  }

  /** Affiche la partie (ou la manche) `game`. */
  function show(game: GameState): void {
    state = game;
    resultEl.classList.remove('error');
    updateTitle();
    showValue(targetEl, game.target);
    lengthEl.textContent = `Chemin de ${game.secret.length} cases`;
    renderGrid(game.grid, game.shape);
    updateDisplay(game);
    updateHints(game);
    updateClock();
  }

  /** Titre du mode (relu à chaque manche : score du mode Tetris). */
  function updateTitle(): void {
    const title = mode.title?.();
    titleEl.hidden = !title;
    titleEl.textContent = title ?? '';
  }

  /**
   * Plusieurs manches (GameMode.next) : après une pause de `pause` ms, les cases effacées disparaissent en fondu,
   * puis la manche suivante s'affiche (ou la fin de la partie).
   */
  function scheduleNext(game: GameState, pause: number): void {
    if (!mode.next) return;
    window.clearTimeout(nextTimer);
    nextTimer = window.setTimeout(() => {
      for (const pos of clearedPath(game) ?? []) {
        gridEl.querySelector(`.cell[data-row="${pos.row}"][data-col="${pos.col}"]`)?.classList.add('vanishing');
      }
      drawTrace(trace, [], geometry);
      nextTimer = window.setTimeout(() => {
        const next = mode.next?.(game);
        if (!next) return;
        if ('game' in next) show(next.game);
        else showOver(next.grid, game.shape, next.message);
      }, FADE_MS);
    }, pause);
  }

  /** Fin de la partie à plusieurs manches : grille finale, sans cible ; seul « Rejouer » reste utile. */
  function showOver(grid: Grid, shape: GridShape, message: string): void {
    state = undefined;
    updateTitle();
    targetEl.textContent = 'Fini';
    lengthEl.textContent = 'Plus aucune cible possible';
    resultEl.classList.remove('right', 'wrong');
    resultEl.textContent = '';
    renderGrid(grid, shape);
    trace.svg.classList.remove('right');
    drawTrace(trace, [], geometry);
    const item = document.createElement('li');
    item.textContent = message;
    hintsEl.replaceChildren(item);
    hintBtn.disabled = true;
    revealBtn.disabled = true;
  }

  /** Affiche le temps de jeu (mode avec chronomètre). */
  function updateClock(): void {
    if (mode.timer && state) clockEl.textContent = formatClock(elapsedMs(state));
  }

  /** Fin de la partie (victoire ou abandon) : chronomètre arrêté, enregistrement par le mode. */
  function onEnd(game: GameState): void {
    updateClock();
    mode.onEnd?.(game);
  }

  /** Partage du résultat : feuille de partage du téléphone, sinon copie dans le presse-papier. */
  async function share(): Promise<void> {
    if (!state || !mode.shareText) return;
    const text = `${mode.shareText(state)}\n${window.location.origin}${window.location.pathname}#defi`;
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return; // partage annulé
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      shareBtn.textContent = 'Copié !';
      window.clearTimeout(copiedTimer);
      copiedTimer = window.setTimeout(() => (shareBtn.textContent = 'Partager'), COPIED_MS);
    } catch {
      // Ni partage ni presse-papier : le texte est écrit sous la grille, à copier à la main
      const item = document.createElement('li');
      item.textContent = text;
      hintsEl.append(item);
    }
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
    shareBtn.hidden = !mode.shareText || !isOver(game);
  }

  /** Abandon : efface le tracé du joueur puis dessine le chemin secret case par case. */
  function revealSolution(): void {
    if (!state || !giveUp(state)) return;
    const game = state;
    onEnd(game);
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
        scheduleNext(game, SOLUTION_PAUSE_MS);
      }
    }, REVEAL_STEP_MS);
  }

  function renderGrid(grid: Grid, shape: GridShape): void {
    gridEl.innerHTML = '';
    gridEl.style.setProperty('--size', String(grid.length));
    geometry = boardGeometry(grid.length, shape);
    const hex = shape === 'hex';
    gridEl.classList.toggle('hex', hex);
    // Hexagones : grille aux proportions du plateau, cases placées une à une (en % de la grille)
    gridEl.style.aspectRatio = hex ? `${geometry.width} / ${geometry.height}` : '';
    const outlines = hex ? document.createElementNS(SVG_NS, 'svg') : null;
    outlines?.classList.add('outlines');
    outlines?.setAttribute('viewBox', `0 0 ${geometry.width} ${geometry.height}`);
    outlines?.setAttribute('aria-hidden', 'true');
    grid.forEach((row, r) => {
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
        } else if (!isWall(symbol) && !isEmpty(symbol)) {
          cell.textContent = symbol; // mur : case noire, sans texte ; case vide : rien
        }
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        if (outlines && !isEmpty(symbol)) {
          const { x, y } = geometry.center({ row: r, col: c });
          cell.style.left = `${((x - geometry.cellWidth / 2) / geometry.width) * 100}%`;
          cell.style.top = `${((y - geometry.cellHeight / 2) / geometry.height) * 100}%`;
          cell.style.width = `${(geometry.cellWidth / geometry.width) * 100}%`;
          cell.style.height = `${(geometry.cellHeight / geometry.height) * 100}%`;
          // Contour : un clip-path couperait la bordure CSS, on le dessine en SVG par-dessus
          const outline = document.createElementNS(SVG_NS, 'polygon');
          outline.setAttribute('points', hexPoints({ x, y }));
          outlines.append(outline);
        }
        gridEl.append(cell);
      });
    });
    if (outlines) gridEl.append(outlines);
    gridEl.append(trace.svg);
  }

  /** Redessine le tracé et le résultat du chemin. */
  function updateDisplay(game: GameState): void {
    const value = pathValue(game);
    const reached = isOnTarget(game);
    drawTrace(trace, game.path, geometry);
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
    if (geometry.shape === 'hex') return hexCellUnder(x, y);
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

  /** Hexagones : case dont le centre est le plus proche du point, s'il en est assez près (HEX_HITBOX_RATIO). */
  function hexCellUnder(x: number, y: number): Position | null {
    if (!state) return null;
    const rect = gridEl.getBoundingClientRect();
    const point = {
      x: ((x - rect.left) / rect.width) * geometry.width,
      y: ((y - rect.top) / rect.height) * geometry.height,
    };
    let best: Position | null = null;
    let bestDistance = Infinity;
    state.grid.forEach((row, r) => row.forEach((_, c) => {
      const center = geometry.center({ row: r, col: c });
      const distance = Math.hypot(center.x - point.x, center.y - point.y);
      if (distance < bestDistance) [best, bestDistance] = [{ row: r, col: c }, distance];
    }));
    return bestDistance <= (HEX_HITBOX_RATIO * geometry.cellHeight) / 2 ? best : null;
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
      onEnd(game);
      updateHints(game);
      scheduleNext(game, WIN_PAUSE_MS);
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
  shareBtn.addEventListener('click', () => void share());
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
    shareBtn.hidden = true;
    clockEl.hidden = true;
    console.error(error);
  }

  start();
  if (mode.timer) clockTimer = window.setInterval(updateClock, CLOCK_STEP_MS);

  // En quittant l'écran : arrêt des minuteurs (tracé raté, animation de la solution, chronomètre)
  return () => {
    window.clearTimeout(clearTimer);
    window.clearInterval(revealTimer);
    window.clearInterval(clockTimer);
    window.clearTimeout(copiedTimer);
    window.clearTimeout(nextTimer);
  };
}
