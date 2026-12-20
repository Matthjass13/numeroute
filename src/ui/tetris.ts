import { newTetris, nextRound, type TetrisState } from '../logic/tetris';
import { hintsFor } from '../logic/hints';
import { settingsToConfig } from '../logic/settings';
import { mountGameScreen, type GameMode } from './game';
import type { Screen } from './screens';
import { loadSettings } from './settings';

/*
 * Écran du mode Tetris (#tetris) : l'écran de jeu (ui/game.ts) avec plusieurs manches à la suite
 * (logic/tetris.ts). À chaque cible trouvée, les cases du chemin disparaissent et celles du dessus tombent ;
 * la partie se termine quand plus aucune cible n'est possible. Réglages du joueur, sans murs.
 */

/** « s » final quand `count` vaut au moins 2. */
const plural = (count: number, word: string) => `${count} ${word}${count >= 2 ? 's' : ''}`;

/** Score affiché au-dessus de la cible. */
function scoreText(tetris: TetrisState): string {
  return `Tetris — ${plural(tetris.targetsFound, 'cible')} · ${plural(tetris.cellsCleared, 'case')}`;
}

export const mountTetris: Screen = (root, navigate) => {
  let tetris: TetrisState | undefined;
  const mode: GameMode = {
    createGame() {
      const config = settingsToConfig(loadSettings());
      tetris = newTetris(config, Math.random, hintsFor(config.hints));
      return tetris.game;
    },
    title: () => (tetris ? scoreText(tetris) : ''),
    replay: true,
    timer: false,
    next() {
      if (!tetris) return null;
      const grid = nextRound(tetris);
      if (grid === null) return null;
      if (!tetris.over) return { game: tetris.game };
      return {
        over: true,
        grid,
        message: `Partie terminée : ${plural(tetris.targetsFound, 'cible')} trouvée${tetris.targetsFound >= 2 ? 's' : ''}, `
          + `${plural(tetris.cellsCleared, 'case')} effacée${tetris.cellsCleared >= 2 ? 's' : ''}.`,
      };
    },
  };
  return mountGameScreen(root, navigate, mode);
};
