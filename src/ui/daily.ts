import { dailyChallenge, dailyGame, dateKey, parseDailyRecord, recordOf, shareText, type DailyChallenge, type DailyRecord } from '../logic/daily';
import { elapsedMs } from '../logic/game';
import { mountGameScreen, type GameMode } from './game';
import type { Screen } from './screens';
import { LEVEL_LABELS } from './settings';

/*
 * Écran du défi du jour : l'écran de jeu (ui/game.ts) avec l'énigme du jour (logic/daily.ts),
 * un chronomètre, pas de « Rejouer » ni d'indice, et un bouton « Partager » en fin de partie.
 * La partie du jour est enregistrée dans localStorage dès son début : recharger la page garde le chronomètre,
 * et une fois finie, elle s'affiche telle quelle (on ne joue le défi qu'une fois).
 */

const STORAGE_KEY = 'numeroute.daily';

/** Partie du défi `key` enregistrée ; null s'il n'y en a pas (ou plus : autre jour, stockage indisponible). */
function loadRecord(key: string): DailyRecord | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === null ? null : parseDailyRecord(JSON.parse(saved), key);
  } catch {
    return null;
  }
}

function saveRecord(record: DailyRecord): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Stockage indisponible (navigation privée…) : le défi pourra être rejoué
  }
}

/** Vrai si le défi du jour de `date` est déjà terminé (gagné ou abandonné). */
export function isDailyDone(date: Date = new Date()): boolean {
  return (loadRecord(dateKey(date))?.status ?? 'playing') !== 'playing';
}

export const mountDaily: Screen = (root, navigate) => {
  let challenge: DailyChallenge | undefined;
  const mode: GameMode = {
    createGame() {
      challenge = dailyChallenge(new Date());
      const record = loadRecord(challenge.key) ?? {
        key: challenge.key,
        startedAt: Date.now(),
        status: 'playing',
        endedAt: null,
        path: [],
      };
      saveRecord(record);
      return dailyGame(challenge.puzzle, record);
    },
    title: () => (challenge ? `Défi #${challenge.number} — ${LEVEL_LABELS[challenge.level]}` : ''),
    replay: false,
    timer: true,
    onEnd(state) {
      if (challenge) saveRecord(recordOf(challenge.key, state));
    },
    shareText(state) {
      return challenge ? shareText(challenge.number, LEVEL_LABELS[challenge.level], state.status, elapsedMs(state)) : '';
    },
  };
  return mountGameScreen(root, navigate, mode);
};
