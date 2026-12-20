import type { Path } from './types';
import { createPuzzle, type Puzzle } from './puzzle';
import { hashSeed, seededRandom } from './random';
import { LEVELS, settingsToConfig, type LevelName, type Settings } from './settings';
import { newGame, type GameState, type GameStatus } from './game';
import { isInside } from './path';

/*
 * Défi du jour : la même énigme pour tout le monde, chaque jour (changement à minuit, heure locale du joueur).
 * L'énigme est tirée avec un générateur initialisé par la date (dailyPuzzle) ; ses réglages ne dépendent
 * pas des paramètres du joueur, seulement du jour : niveau selon le jour de la semaine (DAILY_LEVELS),
 * cases carrées ou hexagonales tirées au sort, aucun indice.
 * Le résultat du jour (DailyRecord) est enregistré par l'UI : on ne joue le défi qu'une fois.
 */

/** Premier jour du défi (défi n° 1) : le jour de sa mise en ligne. Mois de 1 à 12. */
export const DAILY_EPOCH = { year: 2026, month: 12, day: 21 } as const;

/** Niveau du défi selon le jour de la semaine (indice de Date.getDay() : 0 = dimanche). */
export const DAILY_LEVELS: readonly LevelName[] = [
  'avance', // dimanche
  'debutant', // lundi
  'debutant', // mardi
  'intermediaire', // mercredi
  'intermediaire', // jeudi
  'avance', // vendredi
  'avance', // samedi
];

/** Nombre de murs des grilles du défi (comme DEFAULT_CONFIG : la taille de la grille). */
export const DAILY_WALLS = 5;

/** Nombre de graines essayées si createPuzzle échoue (ne s'est jamais produit, mais le défi ne doit pas manquer). */
const MAX_SEEDS = 10;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Le défi d'un jour : son numéro, son niveau et son énigme. */
export interface DailyChallenge {
  /** Date locale « AAAA-MM-JJ », qui identifie le défi (enregistrement du résultat). */
  key: string;
  /** Numéro du défi (1 le jour DAILY_EPOCH). */
  number: number;
  level: LevelName;
  puzzle: Puzzle;
}

/** Date locale de `date` au format « AAAA-MM-JJ ». */
export function dateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Numéro du défi du jour de `date` (heure locale) : 1 le jour DAILY_EPOCH, puis +1 chaque jour. */
export function dayNumber(date: Date): number {
  // Jours calendaires comptés en UTC : pas de décalage dû aux changements d'heure
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const epoch = Date.UTC(DAILY_EPOCH.year, DAILY_EPOCH.month - 1, DAILY_EPOCH.day);
  return Math.round((day - epoch) / MS_PER_DAY) + 1;
}

/** Niveau du défi du jour de `date`. */
export function dailyLevel(date: Date): LevelName {
  return DAILY_LEVELS[date.getDay()];
}

/**
 * Défi du jour de `date` : même date (locale) → même énigme, pour tout le monde.
 * Tous les tirages (forme des cases, puis énigme) viennent d'un générateur initialisé par la date.
 */
export function dailyChallenge(date: Date): DailyChallenge {
  const key = dateKey(date);
  const level = dailyLevel(date);
  for (let attempt = 0; ; attempt++) {
    const random = seededRandom(hashSeed(attempt === 0 ? `numeroute-${key}` : `numeroute-${key}-${attempt}`));
    const settings: Settings = {
      ...LEVELS[level],
      startEndHint: false,
      zoneHint: false,
      walls: DAILY_WALLS,
      hexagons: random() < 0.5,
    };
    try {
      return { key, number: dayNumber(date), level, puzzle: createPuzzle(settingsToConfig(settings), random) };
    } catch (error) {
      if (attempt + 1 >= MAX_SEEDS) throw error;
    }
  }
}

/** Résultat (ou partie en cours) du défi d'un jour, enregistré pour ne le jouer qu'une fois. */
export interface DailyRecord {
  /** Date du défi (DailyChallenge.key). */
  key: string;
  /** Début de la partie (pour que le chronomètre continue après un rechargement de la page). */
  startedAt: number;
  status: GameStatus;
  /** Fin de la partie ; null si elle est en cours. */
  endedAt: number | null;
  /** Chemin gagnant du joueur (vide sinon). */
  path: Path;
}

/** Ce qu'il faut enregistrer de la partie `state` du défi `key`. */
export function recordOf(key: string, state: GameState): DailyRecord {
  return {
    key,
    startedAt: state.startedAt,
    status: state.status,
    endedAt: state.endedAt,
    path: state.status === 'won' ? state.path.map(({ row, col }) => ({ row, col })) : [],
  };
}

/**
 * Enregistrement lu depuis une valeur inconnue (JSON de localStorage) ;
 * null s'il est abîmé ou s'il concerne un autre jour que `key`.
 */
export function parseDailyRecord(value: unknown, key: string): DailyRecord | null {
  if (typeof value !== 'object' || value === null) return null;
  const data = value as Record<string, unknown>;
  if (data.key !== key || !Number.isFinite(data.startedAt)) return null;
  const status = data.status;
  if (status !== 'playing' && status !== 'won' && status !== 'revealed') return null;
  const endedAt = Number.isFinite(data.endedAt) ? (data.endedAt as number) : null;
  if ((status === 'playing') !== (endedAt === null)) return null;
  const path = Array.isArray(data.path) ? data.path : [];
  if (!path.every((p) => typeof p === 'object' && p !== null && Number.isInteger(p.row) && Number.isInteger(p.col))) {
    return null;
  }
  return {
    key,
    startedAt: data.startedAt as number,
    status,
    endedAt,
    path: path.map((p) => ({ row: p.row as number, col: p.col as number })),
  };
}

/**
 * Partie du défi `puzzle`, reprise depuis `record` : en cours (chronomètre parti de record.startedAt),
 * gagnée (chemin du joueur) ou abandonnée (solution entière).
 * Aucun indice dans le défi.
 */
export function dailyGame(puzzle: Puzzle, record: DailyRecord): GameState {
  const state = newGame(puzzle, [], record.startedAt);
  if (record.status === 'playing') return state;
  state.status = record.status;
  state.endedAt = record.endedAt;
  if (record.status === 'revealed') {
    state.path = [...puzzle.secret];
  } else {
    state.path = record.path.filter((pos) => isInside(puzzle.grid, pos));
  }
  return state;
}

/** Durée lisible : « 45 s », « 1 min 05 s », « 1 h 02 min ». */
export function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) return `${hours} h ${pad(minutes)} min`;
  if (minutes > 0) return `${minutes} min ${pad(seconds)} s`;
  return `${seconds} s`;
}

/**
 * Texte à partager à la fin du défi, façon Wordle :
 * « Numéroute #12 (Débutant) — trouvé en 1 min 20 s ».
 */
export function shareText(number: number, levelLabel: string, status: GameStatus, ms: number): string {
  const outcome = status === 'won' ? `trouvé en ${formatDuration(ms)}` : `solution demandée après ${formatDuration(ms)}`;
  return `Numéroute #${number} (${levelLabel}) — ${outcome}`;
}
