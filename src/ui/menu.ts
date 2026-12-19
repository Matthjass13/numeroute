import type { Screen } from './screens';
import { levelLabel, loadSettings } from './settings';

/*
 * Menu principal : titre et boutons vers les autres écrans.
 * Les futurs modes (Tetris, défi du jour) ajouteront leur bouton dans `.menu-buttons`.
 */
export const mountMenu: Screen = (root, navigate) => {
  root.innerHTML = `
    <main class="menu">
      <h1>Numéroute</h1>
      <div class="menu-buttons">
        <button class="play" type="button">Jouer</button>
        <button class="settings-btn" type="button">Paramètres</button>
      </div>
      <p class="current-level"></p>
    </main>
  `;
  root.querySelector<HTMLParagraphElement>('.current-level')!.textContent = `Niveau : ${levelLabel(loadSettings())}`;
  root.querySelector<HTMLButtonElement>('.play')!.addEventListener('click', () => navigate('jeu'));
  root.querySelector<HTMLButtonElement>('.settings-btn')!.addEventListener('click', () => navigate('parametres'));
  return () => {};
};
