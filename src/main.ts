import './ui/style.css';
import { mountDaily } from './ui/daily';
import { mountGame } from './ui/game';
import { mountMenu } from './ui/menu';
import { mountSettings } from './ui/settings';
import { startScreens } from './ui/screens';

startScreens(document.querySelector<HTMLDivElement>('#app')!, {
  menu: mountMenu,
  jeu: mountGame,
  defi: mountDaily,
  parametres: mountSettings,
});
