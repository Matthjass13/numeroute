/*
 * Navigation entre les écrans, sans framework.
 * Chaque écran est une fonction qui remplit `root` et renvoie sa fonction de nettoyage
 * (arrêt des minuteurs…). Les écouteurs posés sur les éléments de l'écran disparaissent
 * avec eux quand `root` est vidé.
 * L'écran affiché est noté dans l'adresse (#jeu…) : le bouton « retour » du téléphone
 * ramène à l'écran précédent, et un rechargement de la page garde l'écran courant.
 */

/** Noms des écrans, utilisés aussi dans l'adresse (#menu, #jeu, #defi, #tetris, #parametres). */
export type ScreenName = 'menu' | 'jeu' | 'defi' | 'tetris' | 'parametres';

/** Change d'écran (ajoute une entrée dans l'historique du navigateur). */
export type Navigate = (screen: ScreenName) => void;

/** Monte un écran dans `root` ; renvoie la fonction qui le nettoie avant de le quitter. */
export type Screen = (root: HTMLElement, navigate: Navigate) => () => void;

const DEFAULT_SCREEN: ScreenName = 'menu';

export function startScreens(root: HTMLElement, screens: Record<ScreenName, Screen>): void {
  let cleanup: (() => void) | undefined;

  /** Écran demandé par l'adresse ; le menu si elle n'en désigne aucun. */
  function currentScreen(): ScreenName {
    const name = window.location.hash.slice(1);
    return name in screens ? (name as ScreenName) : DEFAULT_SCREEN;
  }

  function show(): void {
    cleanup?.();
    root.replaceChildren();
    cleanup = screens[currentScreen()](root, navigate);
  }

  function navigate(screen: ScreenName): void {
    // Le changement d'adresse déclenche « hashchange », qui affiche l'écran
    window.location.hash = screen;
  }

  window.addEventListener('hashchange', show);
  show();
}
