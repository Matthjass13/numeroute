import { generateGrid } from '../logic/grid';
import { pickSecretPath } from '../logic/secret';
import { canExtendPath, pathToExpression } from '../logic/path';
import { evaluate, isTargetReached } from '../logic/expression';
import type { Grid, Path, Position } from '../logic/types';

const GRID_SIZE = 5;
const SECRET_LENGTH = 5;
const MAX_GRID_ATTEMPTS = 50;
/** Délai avant d'effacer un chemin raté, en millisecondes. */
const CLEAR_DELAY_MS = 700;
/** Part centrale d'une case qui « capte » le doigt : facilite les diagonales. */
const HITBOX_RATIO = 0.7;

interface GameState {
  grid: Grid;
  target: number;
  path: Path;
  dragging: boolean;
  won: boolean;
}

/** Crée une nouvelle partie : grille aléatoire + nombre cible issu d'un chemin secret. */
function createGame(): GameState {
  for (let attempt = 0; attempt < MAX_GRID_ATTEMPTS; attempt++) {
    const grid = generateGrid(GRID_SIZE);
    const secret = pickSecretPath(grid, SECRET_LENGTH);
    if (secret === null) continue;
    const target = evaluate(pathToExpression(grid, secret));
    if (target === null) continue;
    return { grid, target, path: [], dragging: false, won: false };
  }
  throw new Error('Impossible de générer une grille avec un chemin secret.');
}

export function mountGame(root: HTMLElement): void {
  root.innerHTML = `
    <main class="game">
      <div class="target" aria-label="Nombre à trouver"></div>
      <div class="result" aria-live="polite">?</div>
      <div class="grid"></div>
      <button class="new-game" type="button">Rejouer</button>
    </main>
  `;
  const targetEl = root.querySelector<HTMLDivElement>('.target')!;
  const resultEl = root.querySelector<HTMLDivElement>('.result')!;
  const gridEl = root.querySelector<HTMLDivElement>('.grid')!;
  const newGameBtn = root.querySelector<HTMLButtonElement>('.new-game')!;

  let state: GameState;
  let clearTimer: number | undefined;

  function start(): void {
    window.clearTimeout(clearTimer);
    try {
      state = createGame();
    } catch (error) {
      showError(error);
      return;
    }
    targetEl.textContent = formatNumber(state.target);
    renderGrid();
    updateDisplay();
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
  }

  function updateDisplay(): void {
    const selected = new Set(state.path.map((p) => `${p.row},${p.col}`));
    for (const cell of gridEl.querySelectorAll<HTMLDivElement>('.cell')) {
      cell.classList.toggle('selected', selected.has(`${cell.dataset.row},${cell.dataset.col}`));
    }

    resultEl.classList.remove('right', 'wrong');
    if (state.path.length === 0) {
      resultEl.textContent = '?';
      return;
    }
    const value = evaluate(pathToExpression(state.grid, state.path));
    resultEl.textContent = value === null ? '…' : formatNumber(value);
    if (value !== null) {
      resultEl.classList.add(isTargetReached(value, state.target) ? 'right' : 'wrong');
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
      return;
    }
    clearTimer = window.setTimeout(() => {
      state.path = [];
      updateDisplay();
    }, CLEAR_DELAY_MS);
  }

  gridEl.addEventListener('pointerdown', (event) => {
    if (!state || state.won) return;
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

  newGameBtn.addEventListener('click', start);

  function showError(error: unknown): void {
    const message = error instanceof Error ? error.message : String(error);
    targetEl.textContent = '!';
    resultEl.textContent = `Logique du jeu : ${message}`;
    resultEl.classList.add('error');
    gridEl.innerHTML = '';
    console.error(error);
  }

  start();
}

/** Affiche au plus 2 décimales (ex. 3.5 → « 3,5 ») ; jamais de « -0 » (ex. -0, ou -0,001 arrondi). */
function formatNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  // -0 === 0 est vrai : on remplace -0 par 0 pour ne pas afficher « -0 ».
  return (rounded === 0 ? 0 : rounded).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
}
