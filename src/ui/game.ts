import { generateGrid } from '../logic/grid';
import { pickSecretLength, pickSecretPath } from '../logic/secret';
import { canExtendPath, pathToExpression } from '../logic/path';
import { evaluate, isTargetReached } from '../logic/expression';
import type { Fraction } from '../logic/fraction';
import type { Grid, Path, Position } from '../logic/types';

const GRID_SIZE = 5;
/** Proportion de chiffres dans la grille (le reste : opérateurs). */
const DIGIT_PROPORTION = 0.6;
const MAX_GRID_ATTEMPTS = 50;
/** Délai avant d'effacer un chemin raté, en millisecondes. */
const CLEAR_DELAY_MS = 700;
/** Part centrale d'une case qui « capte » le doigt : facilite les diagonales. */
const HITBOX_RATIO = 0.7;
/** Indices disponibles, dans l'ordre : case de départ, case d'arrivée, longueur de la solution. */
const MAX_HINTS = 3;
/** Délai entre deux cases de l'animation de la solution, en millisecondes. */
const REVEAL_STEP_MS = 350;

interface GameState {
  grid: Grid;
  target: Fraction;
  /** Chemin secret qui a servi à créer la cible (base des indices). */
  secret: Path;
  /** Nombre d'indices déjà affichés (0 à MAX_HINTS). */
  hintsShown: number;
  path: Path;
  dragging: boolean;
  won: boolean;
  /** Le joueur a abandonné et demandé la solution (la partie est finie, sans victoire). */
  revealed: boolean;
}

/** Crée une nouvelle partie : grille aléatoire + nombre cible issu d'un chemin secret. */
function createGame(): GameState {
  for (let attempt = 0; attempt < MAX_GRID_ATTEMPTS; attempt++) {
    const length = pickSecretLength(GRID_SIZE);
    // Un chemin de `length` cases contient au moins ⌈length / 2⌉ chiffres (bug n° 2).
    const grid = generateGrid(GRID_SIZE, Math.random, DIGIT_PROPORTION, Math.ceil(length / 2));
    const secret = pickSecretPath(grid, length);
    if (secret === null) continue;
    const target = evaluate(pathToExpression(grid, secret));
    if (target === null) continue;
    return { grid, target, secret, hintsShown: 0, path: [], dragging: false, won: false, revealed: false };
  }
  throw new Error('Impossible de générer une grille avec un chemin secret.');
}

export function mountGame(root: HTMLElement): void {
  root.innerHTML = `
    <main class="game">
      <div class="target" aria-label="Nombre à trouver"></div>
      <div class="result" aria-live="polite">?</div>
      <div class="grid"></div>
      <ul class="hints" aria-live="polite"></ul>
      <div class="actions">
        <button class="hint" type="button">Indice</button>
        <button class="reveal" type="button">Solution</button>
        <button class="new-game" type="button">Rejouer</button>
      </div>
    </main>
  `;
  const targetEl = root.querySelector<HTMLDivElement>('.target')!;
  const resultEl = root.querySelector<HTMLDivElement>('.result')!;
  const gridEl = root.querySelector<HTMLDivElement>('.grid')!;
  const hintsEl = root.querySelector<HTMLUListElement>('.hints')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('.hint')!;
  const revealBtn = root.querySelector<HTMLButtonElement>('.reveal')!;
  const newGameBtn = root.querySelector<HTMLButtonElement>('.new-game')!;
  const trace = createTrace();

  let state: GameState;
  let clearTimer: number | undefined;
  let revealTimer: number | undefined;

  /** Partie terminée : gagnée, ou solution demandée. On ne peut plus tracer. */
  function isOver(): boolean {
    return state.won || state.revealed;
  }

  function start(): void {
    window.clearTimeout(clearTimer);
    window.clearInterval(revealTimer);
    try {
      state = createGame();
    } catch (error) {
      showError(error);
      return;
    }
    resultEl.classList.remove('error');
    showValue(targetEl, state.target);
    renderGrid();
    updateDisplay();
    updateHints();
  }

  /** Affiche les indices déjà demandés : cases colorées, textes, état du bouton. */
  function updateHints(): void {
    const { secret, hintsShown } = state;
    const start = secret[0];
    const end = secret[secret.length - 1];
    for (const cell of gridEl.querySelectorAll<HTMLDivElement>('.cell')) {
      const pos = { row: Number(cell.dataset.row), col: Number(cell.dataset.col) };
      cell.classList.toggle('hint-start', hintsShown >= 1 && samePosition(start, pos));
      cell.classList.toggle('hint-end', hintsShown >= 2 && samePosition(end, pos));
    }

    const texts = [
      'Départ : case orange',
      'Arrivée : case violette',
      `Longueur : ${secret.length} cases`,
    ].slice(0, hintsShown);
    // Fin de l'animation de la solution : l'expression complète, en toutes lettres
    if (state.revealed && state.path.length === secret.length) {
      texts.push(`Solution : ${formatExpression(pathToExpression(state.grid, secret))}`);
    }
    hintsEl.replaceChildren(
      ...texts.map((text) => {
        const item = document.createElement('li');
        item.textContent = text;
        return item;
      }),
    );

    const remaining = MAX_HINTS - hintsShown;
    hintBtn.disabled = remaining === 0 || isOver();
    hintBtn.textContent = remaining === 0 ? 'Plus d’indice' : `Indice (${remaining})`;
    revealBtn.disabled = isOver();
  }

  function showNextHint(): void {
    if (!state || isOver() || state.hintsShown >= MAX_HINTS) return;
    state.hintsShown++;
    updateHints();
  }

  /** Abandon : efface le tracé du joueur puis dessine le chemin secret case par case. */
  function revealSolution(): void {
    if (!state || isOver()) return;
    window.clearTimeout(clearTimer);
    state.revealed = true;
    state.dragging = false;
    state.path = [];
    updateDisplay();
    updateHints();
    revealTimer = window.setInterval(() => {
      state.path.push(state.secret[state.path.length]);
      updateDisplay();
      if (state.path.length === state.secret.length) {
        window.clearInterval(revealTimer);
        updateHints();
      }
    }, REVEAL_STEP_MS);
  }

  function renderGrid(): void {
    gridEl.innerHTML = '';
    gridEl.style.setProperty('--size', String(state.grid.length));
    state.grid.forEach((row, r) => {
      row.forEach((symbol, c) => {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.textContent = symbol;
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        gridEl.append(cell);
      });
    });
    gridEl.append(trace.svg);
  }

  function updateDisplay(): void {
    const value = state.path.length === 0 ? null : evaluate(pathToExpression(state.grid, state.path));
    const reached = isTargetReached(value, state.target);
    drawTrace(trace, state.path, state.grid.length);
    trace.svg.classList.toggle('right', reached);

    resultEl.classList.remove('right', 'wrong');
    if (state.path.length === 0) {
      resultEl.textContent = '?';
      return;
    }
    if (value === null) resultEl.textContent = '…';
    else showValue(resultEl, value);
    if (value !== null) {
      resultEl.classList.add(reached ? 'right' : 'wrong');
    }
  }

  /** Case sous le doigt / la souris, seulement si on est près de son centre. */
  function cellAt(x: number, y: number): Position | null {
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

  function samePosition(a: Position | undefined, b: Position): boolean {
    return a !== undefined && a.row === b.row && a.col === b.col;
  }

  /** Ajoute la case au chemin, ou revient en arrière si c'est l'avant-dernière case. */
  function visit(pos: Position): void {
    const path = state.path;
    if (samePosition(path.at(-1), pos)) return;
    if (samePosition(path.at(-2), pos)) {
      path.pop();
    } else if (canExtendPath(path, pos)) {
      path.push(pos);
    } else {
      return;
    }
    updateDisplay();
  }

  function finishPath(): void {
    state.dragging = false;
    const value = evaluate(pathToExpression(state.grid, state.path));
    if (isTargetReached(value, state.target)) {
      state.won = true;
      updateHints();
      return;
    }
    clearTimer = window.setTimeout(() => {
      state.path = [];
      updateDisplay();
    }, CLEAR_DELAY_MS);
  }

  gridEl.addEventListener('pointerdown', (event) => {
    if (!state || isOver()) return;
    const pos = cellAt(event.clientX, event.clientY);
    if (!pos) return;
    window.clearTimeout(clearTimer);
    gridEl.setPointerCapture(event.pointerId);
    state.dragging = true;
    state.path = [];
    visit(pos);
  });

  gridEl.addEventListener('pointermove', (event) => {
    if (!state?.dragging) return;
    const pos = cellAt(event.clientX, event.clientY);
    if (pos) visit(pos);
  });

  const stopDrag = () => {
    if (state?.dragging) finishPath();
  };
  gridEl.addEventListener('pointerup', stopDrag);
  gridEl.addEventListener('pointercancel', stopDrag);

  hintBtn.addEventListener('click', showNextHint);
  revealBtn.addEventListener('click', revealSolution);
  newGameBtn.addEventListener('click', start);

  function showError(error: unknown): void {
    const message = error instanceof Error ? error.message : String(error);
    targetEl.textContent = '!';
    resultEl.textContent = `Logique du jeu : ${message}`;
    resultEl.classList.add('error');
    gridEl.innerHTML = '';
    hintsEl.replaceChildren();
    hintBtn.disabled = true;
    revealBtn.disabled = true;
    console.error(error);
  }

  start();
}

/** Ajoute des espaces autour des opérateurs : « 4X9-2 » → « 4 X 9 - 2 » (le signe initial reste collé). */
function formatExpression(expression: string): string {
  return expression.replace(/(?<=[0-9])([-+X:])/g, ' $1 ');
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Tracé du chemin : un calque SVG posé sur la grille (ligne brisée + point de départ). */
interface Trace {
  svg: SVGSVGElement;
  line: SVGPolylineElement;
  dot: SVGCircleElement;
}

function createTrace(): Trace {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.classList.add('trace');
  svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(SVG_NS, 'polyline');
  const dot = document.createElementNS(SVG_NS, 'circle');
  dot.setAttribute('r', '0.2'); // rayon en cases, comme le reste du repère
  svg.append(line, dot);
  return { svg, line, dot };
}

/**
 * Dessine `path` en reliant les centres des cases par des segments droits.
 * Le repère du SVG compte en cases : le centre de la case (r, c) est au point (c + 0,5 ; r + 0,5).
 */
function drawTrace(trace: Trace, path: Path, size: number): void {
  trace.svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  trace.line.setAttribute('points', path.map((p) => `${p.col + 0.5},${p.row + 0.5}`).join(' '));
  const start = path[0];
  trace.dot.style.display = start ? '' : 'none';
  if (start) {
    trace.dot.setAttribute('cx', String(start.col + 0.5));
    trace.dot.setAttribute('cy', String(start.row + 0.5));
  }
}

/**
 * Affiche une valeur exacte dans `el` : un entier tel quel (« -7 »),
 * sinon une fraction superposée (numérateur, barre, dénominateur), le signe devant (« - 1/3 »).
 */
function showValue(el: HTMLElement, value: Fraction): void {
  el.replaceChildren();
  if (value.den === 1) {
    el.textContent = String(value.num);
    return;
  }
  const wrapper = document.createElement('span');
  wrapper.className = 'value';
  wrapper.setAttribute('aria-label', `${value.num} sur ${value.den}`);
  if (value.num < 0) {
    const sign = document.createElement('span');
    sign.textContent = '-';
    wrapper.append(sign);
  }
  const fraction = document.createElement('span');
  fraction.className = 'fraction';
  const num = document.createElement('span');
  num.textContent = String(Math.abs(value.num));
  const den = document.createElement('span');
  den.className = 'den';
  den.textContent = String(value.den);
  fraction.append(num, den);
  wrapper.append(fraction);
  el.append(wrapper);
}
