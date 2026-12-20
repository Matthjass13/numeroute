import { describe, expect, it } from 'vitest';
import {
  dailyChallenge,
  dailyGame,
  dailyLevel,
  dateKey,
  dayNumber,
  formatDuration,
  parseDailyRecord,
  recordOf,
  shareText,
  type DailyRecord,
} from '../src/logic/daily';
import { finishPath, giveUp, isOnTarget, startPath, visitCell } from '../src/logic/game';
import { pathToExpression } from '../src/logic/path';

/** Dates locales (mois de 1 à 12), à midi : loin de minuit. */
const day = (year: number, month: number, d: number, hour = 12) => new Date(year, month - 1, d, hour);

describe('dateKey et dayNumber', () => {
  it('date locale au format AAAA-MM-JJ', () => {
    expect(dateKey(day(2027, 3, 5))).toBe('2027-03-05');
  });

  it('défi n° 1 le premier jour, puis un de plus chaque jour', () => {
    expect(dayNumber(day(2026, 12, 21))).toBe(1);
    expect(dayNumber(day(2026, 12, 22))).toBe(2);
    expect(dayNumber(day(2027, 1, 1))).toBe(12);
    expect(dayNumber(day(2027, 12, 21))).toBe(366);
  });

  it("le numéro change à minuit, heure locale, et pas pendant la journée", () => {
    expect(dayNumber(day(2026, 12, 22, 0))).toBe(dayNumber(day(2026, 12, 22, 23)));
    expect(dayNumber(new Date(2026, 11, 22, 23, 59))).toBe(dayNumber(new Date(2026, 11, 23, 0, 0)) - 1);
  });

  it('pas de décalage aux changements d’heure', () => {
    expect(dayNumber(day(2027, 3, 29)) - dayNumber(day(2027, 3, 27))).toBe(2);
    expect(dayNumber(day(2027, 11, 1)) - dayNumber(day(2027, 10, 30))).toBe(2);
  });
});

describe('dailyLevel', () => {
  it('débutant lundi et mardi, intermédiaire mercredi et jeudi, avancé du vendredi au dimanche', () => {
    // 21/12/2026 est un lundi
    const levels = Array.from({ length: 7 }, (_, i) => dailyLevel(day(2026, 12, 21 + i)));
    expect(levels).toEqual(['debutant', 'debutant', 'intermediaire', 'intermediaire', 'avance', 'avance', 'avance']);
  });
});

describe('dailyChallenge', () => {
  it('même jour → même énigme, quelle que soit l’heure', () => {
    expect(dailyChallenge(day(2027, 2, 14, 0))).toEqual(dailyChallenge(day(2027, 2, 14, 23)));
  });

  it('un autre jour → une autre énigme', () => {
    const a = dailyChallenge(day(2027, 2, 14));
    const b = dailyChallenge(day(2027, 2, 15));
    expect(a.puzzle.grid).not.toEqual(b.puzzle.grid);
  });

  it('réglages du niveau du jour : murs, aucune puissance ni parenthèse en débutant', () => {
    const c = dailyChallenge(day(2026, 12, 21)); // lundi : débutant
    expect(c.level).toBe('debutant');
    const cells = c.puzzle.grid.flat();
    expect(cells.filter((cell) => cell === '#')).toHaveLength(5);
    expect(cells.some((cell) => ['x', ':', '²', '³', '(', ')'].includes(cell))).toBe(false);
    expect(c.puzzle.secret.length).toBeGreaterThanOrEqual(3);
    expect(c.puzzle.secret.length).toBeLessThanOrEqual(5);
  });

  it('cases carrées ou hexagonales tirées au sort : les deux formes sur un mois', () => {
    const shapes = new Set(Array.from({ length: 30 }, (_, i) => dailyChallenge(day(2027, 1, 1 + i)).puzzle.shape));
    expect(shapes).toEqual(new Set(['square', 'hex']));
  });

  /*
   * Empreinte des premiers défis : si ce test échoue, une modification de la génération (grid.ts, secret.ts,
   * réglages des niveaux…) a changé les défis. C'est permis, mais les joueurs n'ayant pas encore rechargé
   * la page verront, ce jour-là, une autre grille. Mettre alors l'empreinte à jour.
   */
  it('empreinte des premiers défis', () => {
    const fingerprint = [21, 22, 23].map((d) => {
      const { key, number, level, puzzle } = dailyChallenge(day(2026, 12, d));
      return `${key} #${number} ${level} ${puzzle.shape} ${pathToExpression(puzzle.grid, puzzle.secret)}`;
    });
    expect(fingerprint).toEqual([
      '2026-12-21 #1 debutant square 3+1',
      '2026-12-22 #2 debutant square 9-3',
      '2026-12-23 #3 intermediaire square 3-4x9',
    ]);
  });
});

describe('enregistrement du résultat', () => {
  const challenge = dailyChallenge(day(2027, 2, 14));
  const { key, puzzle } = challenge;
  const playing: DailyRecord = { key, startedAt: 1000, status: 'playing', endedAt: null, path: [] };

  it('partie en cours reprise avec son chronomètre, sans indice', () => {
    const state = dailyGame(puzzle, playing);
    expect(state.status).toBe('playing');
    expect(state.startedAt).toBe(1000);
    expect(state.hints).toEqual([]);
  });

  it('partie gagnée : enregistrée puis reprise avec le chemin du joueur', () => {
    const state = dailyGame(puzzle, playing);
    startPath(state, puzzle.secret[0]);
    for (const pos of puzzle.secret.slice(1)) visitCell(state, pos);
    finishPath(state, 61_000);
    const record = parseDailyRecord(JSON.parse(JSON.stringify(recordOf(key, state))), key);
    expect(record).toEqual({ key, startedAt: 1000, status: 'won', endedAt: 61_000, path: puzzle.secret });
    const again = dailyGame(puzzle, record!);
    expect(again.status).toBe('won');
    expect(isOnTarget(again)).toBe(true);
  });

  it('partie abandonnée : reprise avec la solution entière', () => {
    const state = dailyGame(puzzle, playing);
    giveUp(state, 5000);
    const again = dailyGame(puzzle, parseDailyRecord(recordOf(key, state), key)!);
    expect(again.status).toBe('revealed');
    expect(again.path).toEqual(puzzle.secret);
    expect(again.endedAt).toBe(5000);
  });

  it("refuse l'enregistrement d'un autre jour ou abîmé", () => {
    expect(parseDailyRecord(playing, '2027-02-15')).toBeNull();
    expect(parseDailyRecord(null, key)).toBeNull();
    expect(parseDailyRecord('texte', key)).toBeNull();
    expect(parseDailyRecord({ ...playing, status: 'gagné' }, key)).toBeNull();
    expect(parseDailyRecord({ ...playing, status: 'won' }, key)).toBeNull(); // fini sans heure de fin
    expect(parseDailyRecord({ ...playing, path: [{ row: 'a' }] }, key)).toBeNull();
    expect(parseDailyRecord(playing, key)).toEqual(playing);
  });
});

describe('formatDuration et shareText', () => {
  it('durées lisibles', () => {
    expect(formatDuration(0)).toBe('0 s');
    expect(formatDuration(45_900)).toBe('45 s');
    expect(formatDuration(80_000)).toBe('1 min 20 s');
    expect(formatDuration(65_000)).toBe('1 min 05 s');
    expect(formatDuration(3_720_000)).toBe('1 h 02 min');
  });

  it('texte partagé, façon Wordle', () => {
    expect(shareText(12, 'Débutant', 'won', 80_000)).toBe('Numéroute #12 (Débutant) — trouvé en 1 min 20 s');
    expect(shareText(3, 'Avancé', 'revealed', 185_000)).toBe('Numéroute #3 (Avancé) — solution demandée après 3 min 05 s');
  });
});
