/**
 * @jest-environment node
 */
// Ticket 016 : la sauvegarde fictive que `scripts/e2e.sh` dépose dans Téléchargements doit être
// acceptée par l'appli (EX-20, SEC-10) et résumée comme le parcours Maestro l'attend. Produite à
// l'exécution (SEC-13 : aucun .db dans le dépôt), données fictives seulement.
import { existsSync } from 'node:fs';
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import {
  E2E_BACKUP,
  E2E_FILES,
  isCalendarDay,
  writeCalendarBackup,
  writeE2eBackup,
  writeE2eBackups,
} from '@/__fixtures__/e2eBackup';
import { verifyBackup } from '@/data/backupCheck';
import { openNodeDb } from '@/data/nodeDb';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

describe('016 EX-20 sauvegarde fictive des parcours de bout en bout', () => {
  let dir: ReturnType<typeof tempDir>;
  beforeEach(() => {
    dir = tempDir();
  });
  afterEach(() => dir.remove());

  const verify = async (today: string) => {
    const path = dir.path('fictive.db');
    await writeE2eBackup(path, today);
    return verifyBackup(path, dir.path('verif.db'), { files: nodeFiles, open: openNode, today });
  };

  it('passe verifyBackup, avec le résumé attendu par le parcours', async () => {
    const result = await verify('2026-11-27');
    expect(result.ok && result.backup.summary).toEqual({
      members: 5,
      groups: 2,
      recordedSessions: E2E_BACKUP.sessions.length,
      backupDate: '2026-11-27',
    });
  });

  it('en début de saison, les séances restent dans la saison et passent encore', async () => {
    const result = await verify('2026-09-02');
    expect(result.ok && result.backup.summary.recordedSessions).toBe(3);
  });

  // En juillet et en août, la saison de Bienvenue commence en septembre : la sauvegarde doit rester
  // valable (saison qui contient aujourd'hui, séances jamais à venir).
  it.each(['2026-07-15', '2026-08-31'])('le %s, la sauvegarde s’écrit et passe', async (today) => {
    const result = await verify(today);
    expect(result.ok && result.backup.summary.recordedSessions).toBe(3);
  });

  it('les séances tombent dans les 30 derniers jours, sans aucune à venir', async () => {
    const path = dir.path('fictive.db');
    await writeE2eBackup(path, '2026-11-27');
    const db = openNodeDb(path);
    const rows = await db.query<{ date: string }>('SELECT date FROM sessions ORDER BY date');
    await db.close();
    expect(rows.map((r) => r.date)).toEqual(['2026-11-13', '2026-11-17', '2026-11-20']);
  });

  it('refuse d’écrire sur un fichier qui existe déjà', async () => {
    const path = dir.path('fictive.db');
    await writeE2eBackup(path, '2026-11-27');
    await expect(writeE2eBackup(path, '2026-11-27')).rejects.toThrow();
  });
});

// Ticket 061 : jeu du calendrier du jalon 4 (`kila-e2e-calendrier.db`), accepté par la vérification
// de la sauvegarde (SEC-10) : deux groupes, un stage des deux groupes à J-1, J+2 et J+3, deux
// créneaux du jour (00:00 pour 1439 min, 23:59 pour 1 min), une séance préparée du jour. Les dates
// suivent le jour de l'appareil ; hors de la fenêtre (isCalendarDay), rien n'est écrit.
describe('061 EX-33 EX-36 sauvegarde fictive du calendrier', () => {
  let dir: ReturnType<typeof tempDir>;
  beforeEach(() => {
    dir = tempDir();
  });
  afterEach(() => dir.remove());

  const write = async (today: string) => {
    const path = dir.path('calendrier.db');
    await writeCalendarBackup(path, today);
    return path;
  };
  const verify = async (today: string) =>
    verifyBackup(await write(today), dir.path('verif.db'), {
      files: nodeFiles,
      open: openNode,
      today,
    });

  it('passe verifyBackup : 5 membres, 2 groupes, aucune séance enregistrée', async () => {
    const result = await verify('2026-12-01');
    expect(result.ok && result.backup.summary).toEqual({
      members: 5,
      groups: 2,
      recordedSessions: 0,
      backupDate: '2026-12-01',
    });
  });

  it('stage des deux groupes à J-1, J+2, J+3 ; créneaux du jour à 00:00 et 23:59', async () => {
    const db = openNodeDb(await write('2026-12-01'));
    const slots = await db.query<{ weekday: number | null; time: string; min: number; n: number }>(
      `SELECT s.weekday, s.start_time AS time, s.duration_min AS min,
         (SELECT count(*) FROM slot_groups g WHERE g.slot_id = s.id) AS n
       FROM slots s ORDER BY s.id`,
    );
    const dates = await db.query<{ date: string }>('SELECT date FROM slot_dates ORDER BY date');
    await db.close();
    // Le 2026-12-01 est un mardi (2).
    expect(slots).toEqual([
      { weekday: null, time: '10:00', min: 90, n: 2 },
      { weekday: 2, time: '00:00', min: 1439, n: 1 },
      { weekday: 2, time: '23:59', min: 1, n: 1 },
    ]);
    expect(dates.map((d) => d.date)).toEqual(['2026-11-30', '2026-12-03', '2026-12-04']);
  });

  it('une seule séance : préparée, du jour, à 00:00, Sam Fictif excusé', async () => {
    const db = openNodeDb(await write('2026-12-01'));
    const rows = await db.query<{ state: string; date: string; time: string; status: string }>(
      `SELECT s.state, s.date, s.start_time AS time, a.status FROM sessions s
       JOIN attendances a ON a.session_id = s.id JOIN members m ON m.id = a.member_id
       WHERE m.first_name = 'Sam'`,
    );
    const [count] = await db.query<{ n: number }>('SELECT count(*) AS n FROM sessions');
    await db.close();
    expect(rows).toEqual([
      { state: 'prepared', date: '2026-12-01', time: '00:00', status: 'excused' },
    ]);
    expect(count?.n).toBe(1);
  });

  // Fenêtre : J-1 et J+3 dans la saison du jour ; du 29/08 au 01/09, non (e2e.sh exclut le tag).
  it.each([
    ['2026-08-28', true],
    ['2026-08-29', false],
    ['2026-08-31', false],
    ['2026-09-01', false],
    ['2026-09-02', true],
    ['2027-01-01', true],
  ])('le %s, isCalendarDay vaut %s', (today, expected) => {
    expect(isCalendarDay(today)).toBe(expected);
  });

  it.each(['2026-08-28', '2026-09-02', '2027-01-01'])('le %s, le jeu passe', async (today) => {
    expect((await verify(today)).ok).toBe(true);
  });

  it('hors de la fenêtre, writeCalendarBackup refuse sans rien écrire', async () => {
    // Promesse rejetée (fonction async), jamais une exception levée à l'appel.
    await expect(writeCalendarBackup(dir.path('calendrier.db'), '2026-08-29')).rejects.toThrow();
    expect(existsSync(dir.path('calendrier.db'))).toBe(false);
  });

  it('writeE2eBackups l’écrit dans la fenêtre, pas le 2026-09-01', async () => {
    expect(await writeE2eBackups(dir.path(''), '2026-12-01')).toContain(E2E_FILES.calendar);
    const other = tempDir();
    try {
      expect(await writeE2eBackups(other.path(''), '2026-09-01')).not.toContain(E2E_FILES.calendar);
    } finally {
      other.remove();
    }
  });
});
