import type { Screen } from './screens';
import { levelLabel, loadSettings } from './settings';
import { isDailyDone } from './daily';

/*
 * Menu principal : titre et boutons vers les autres écrans.
 * Chaque mode de jeu a son bouton dans `.menu-buttons`.
 */
export const mountMenu: Screen = (root, navigate) => {
  root.innerHTML = `
    <main class="menu">
      <h1>Numéroute</h1>
      <div class="menu-buttons">
        <button class="play" type="button">Jouer</button>
        <button class="daily" type="button">Défi du jour</button>
        <button class="tetris" type="button">Mode Tetris</button>
        <button class="settings-btn" type="button">Paramètres</button>
      </div>
      <p class="current-level"></p>
    </main>
  `;
  root.querySelector<HTMLParagraphElement>('.current-level')!.textContent = `Niveau : ${levelLabel(loadSettings())}`;
  root.querySelector<HTMLButtonElement>('.play')!.addEventListener('click', () => navigate('jeu'));
  const dailyBtn = root.querySelector<HTMLButtonElement>('.daily')!;
  // Défi déjà fait aujourd'hui : coché (on peut quand même revoir sa partie et la partager)
  if (isDailyDone()) dailyBtn.textContent = 'Défi du jour ✓';
  dailyBtn.addEventListener('click', () => navigate('defi'));
  root.querySelector<HTMLButtonElement>('.tetris')!.addEventListener('click', () => navigate('tetris'));
  root.querySelector<HTMLButtonElement>('.settings-btn')!.addEventListener('click', () => navigate('parametres'));
  return () => {};
};
