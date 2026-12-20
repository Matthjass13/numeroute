import './ui/style.css';
import { mountDaily } from './ui/daily';
import { mountGame } from './ui/game';
import { mountMenu } from './ui/menu';
import { mountSettings } from './ui/settings';
import { mountTetris } from './ui/tetris';
import { startScreens } from './ui/screens';

startScreens(document.querySelector<HTMLDivElement>('#app')!, {
  menu: mountMenu,
  jeu: mountGame,
  defi: mountDaily,
  tetris: mountTetris,
  parametres: mountSettings,
});
