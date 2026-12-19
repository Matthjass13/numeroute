import type { Screen } from './screens';

/*
 * Menu principal : titre et boutons vers les autres écrans.
 * Les futurs modes (Tetris, défi du jour) et les paramètres ajouteront leur bouton dans `.menu-buttons`.
 */
export const mountMenu: Screen = (root, navigate) => {
  root.innerHTML = `
    <main class="menu">
      <h1>Numéroute</h1>
      <div class="menu-buttons">
        <button class="play" type="button">Jouer</button>
      </div>
    </main>
  `;
  root.querySelector<HTMLButtonElement>('.play')!.addEventListener('click', () => navigate('jeu'));
  return () => {};
};
