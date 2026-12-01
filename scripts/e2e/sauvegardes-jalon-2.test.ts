/**
 * @jest-environment node
 */
// Ticket 030 : sauvegardes fictives de la campagne du jalon 2, une par parcours, écrites par
// `scripts/e2e.sh` à chaque lancement (SEC-13 : aucun .db dans le dépôt ; données fictives).
// Chacune doit passer verifyBackup (EX-20, SEC-10), avec le résumé et les chiffres que les
// parcours Maestro vérifient à l'écran : série de l'alerte (EX-25), taux du 023 (EX-27, RM-01),
// volume de NF-08.
import { readdirSync } from 'node:fs';
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import {
  ALERTS_BACKUP,
  E2E_FILES,
  STATS_DAYS,
  writeAlertsBackup,
  writeE2eBackups,
  writeStatsBackup,
  writeVolumeBackup,
} from '@/__fixtures__/e2eBackup';
import { alertsRepo } from '@/data/alertsRepo';
import { verifyBackup } from '@/data/backupCheck';
import { openNodeDb } from '@/data/nodeDb';
import { ALERT_THRESHOLD_DEFAULT } from '@/data/settingsRepo';
import { statsRepo } from '@/data/statsRepo';
import { attendanceRate, formatRate, NBSP } from '@/domain/attendanceRate';
import { seasonPeriod } from '@/domain/statsPeriod';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

const pct = (n: number) => `${n}${NBSP}%`;

/**
 * RM-03 (ticket 043c) : séances enregistrées qui ont des groupes sans nombre figé (`group_count`
 * NULL) ; une séance non enregistrée n'en a jamais (ticket 059).
 */
const unfrozen = async (db: ReturnType<typeof openNodeDb>) =>
  (
    await db.query<{ n: number }>(
      `SELECT count(*) AS n FROM sessions s WHERE s.state = 'recorded' AND s.group_count IS NULL
         AND EXISTS (SELECT 1 FROM session_groups sg WHERE sg.session_id = s.id)`,
    )
  )[0]?.n;

describe('030 sauvegardes fictives de la campagne du jalon 2', () => {
  let dir: ReturnType<typeof tempDir>;
  beforeEach(() => {
    dir = tempDir();
  });
  afterEach(() => dir.remove());

  const verify = (path: string, today: string) =>
    verifyBackup(path, dir.path('verif.db'), { files: nodeFiles, open: openNode, today });

  describe('EX-25 alerte : un membre à 3 absences de suite', () => {
    it('passe verifyBackup, avec un groupe, deux membres et trois séances', async () => {
      const path = dir.path('alertes.db');
      await writeAlertsBackup(path, '2026-11-27');
      const result = await verify(path, '2026-11-27');
      expect(result.ok && result.backup.summary).toEqual({
        members: 2,
        groups: 1,
        recordedSessions: 3,
        backupDate: '2026-11-27',
      });
    });

    it('EX-25 au seuil par défaut, le membre a une alerte de 3 absences, et lui seul', async () => {
      const path = dir.path('alertes.db');
      await writeAlertsBackup(path, '2026-11-27');
      const db = openNodeDb(path);
      const alerts = await alertsRepo(db).list('2026-11-27', ALERT_THRESHOLD_DEFAULT);
      const dates = await db.query<{ date: string }>('SELECT date FROM sessions ORDER BY date');
      await db.close();
      expect(ALERT_THRESHOLD_DEFAULT).toBe(3);
      expect(alerts.map((a) => [a.firstName, a.lastName, a.groupName, a.streak])).toEqual([
        ['Rémi', 'Exemple', ALERTS_BACKUP.groups[0]?.name, 3],
      ]);
      // J-14, J-10, J-7 par rapport au jour de l'appareil.
      expect(dates.map((d) => d.date)).toEqual(['2026-11-13', '2026-11-17', '2026-11-20']);
    });
  });

  describe('EX-27 RM-01 statistiques : le jeu du 023 tel quel', () => {
    it.each([STATS_DAYS.first, '2026-11-27', STATS_DAYS.last])(
      'le %s, taux de la saison 87 %%, Poussins 88 %%, Benjamins 78 %%, Hugo Moreau 64 %%',
      async (today) => {
        const path = dir.path('stats.db');
        await writeStatsBackup(path, today);
        const result = await verify(path, today);
        expect(result.ok && result.backup.summary).toEqual({
          members: 8,
          groups: 5,
          recordedSessions: 22,
          backupDate: today,
        });
        const db = openNodeDb(path);
        const [season] = await db.query<{ id: number; startDate: string; endDate: string }>(
          'SELECT id, start_date AS startDate, end_date AS endDate FROM seasons WHERE is_active = 1',
        );
        if (!season) throw new Error('saison active absente');
        const period = seasonPeriod(season, today);
        const overview = await statsRepo(db).overview(period);
        const rate = (name: string) => {
          const found = overview.groups.find((g) => g.name === name);
          return found ? formatRate(attendanceRate(found.counts)) : null;
        };
        const poussins = overview.groups.find((g) => g.name === 'Poussins');
        const group = await statsRepo(db).group(poussins?.groupId ?? 0, period);
        const hugo = group?.members.find((m) => m.firstName === 'Hugo');
        const nulls = await unfrozen(db);
        await db.close();
        expect(nulls).toBe(0);
        expect(formatRate(attendanceRate(overview.counts))).toBe(pct(87));
        expect(rate('Poussins')).toBe(pct(88));
        expect(rate('Benjamins')).toBe(pct(78));
        expect(hugo && [hugo.lastName, formatRate(attendanceRate(hugo.counts))]).toEqual([
          'Moreau',
          pct(64),
        ]);
      },
    );

    it.each(['2026-11-24', '2027-08-01'])(
      'le %s, hors du jeu du 023 : refus clair, aucun fichier',
      async (today) => {
        const path = dir.path('stats.db');
        await expect(writeStatsBackup(path, today)).rejects.toThrow(
          `Jour de l'appareil ${today} hors du jeu des statistiques (du 2026-11-25 au 2027-07-31)`,
        );
        expect(readdirSync(dir.path('.'))).toEqual([]);
      },
    );
  });

  // Saison active (2026-09-01) : 40 semaines prévues, arrêtées au jour de l'appareil. Le
  // 2026-11-27 : 13 séances par groupe (dernière le 2026-11-24), soit 130, plus les 800 des deux
  // saisons passées.
  it('NF-08 volume : 500 membres, 30 groupes, aucune séance après le jour, group_count rempli', async () => {
    const path = dir.path('volume.db');
    await writeVolumeBackup(path, '2026-11-27');
    const result = await verify(path, '2026-11-27');
    expect(result.ok && result.backup.summary).toEqual({
      members: 500,
      groups: 30,
      recordedSessions: 930,
      backupDate: '2026-11-27',
    });
    const db = openNodeDb(path);
    const [last] = await db.query<{ date: string }>('SELECT max(date) AS date FROM sessions');
    const [orphans] = await db.query<{ n: number }>(
      `SELECT (SELECT count(*) FROM attendances WHERE session_id NOT IN (SELECT id FROM sessions))
        + (SELECT count(*) FROM session_groups WHERE session_id NOT IN (SELECT id FROM sessions))
        AS n`,
    );
    const nulls = await unfrozen(db);
    await db.close();
    expect(nulls).toBe(0);
    expect(last?.date).toBe('2026-11-24');
    expect(orphans?.n).toBe(0);
  });

  it('écrit les cinq sauvegardes de la campagne, jalon 1 et calendrier compris (061)', async () => {
    expect(await writeE2eBackups(dir.path('.'), '2026-11-27')).toEqual(Object.values(E2E_FILES));
    expect(readdirSync(dir.path('.')).sort()).toEqual(Object.values(E2E_FILES).sort());
    expect(E2E_FILES.milestone1).toBe('kila-e2e-sauvegarde-fictive.db');
  });

  // Hors du jeu du 023, seule la sauvegarde des statistiques manque : le reste de la campagne,
  // jalon 1 compris, tourne à n'importe quelle date (le calendrier hors de sa fenêtre, 061).
  it.each(['2026-11-20', '2027-08-15'])(
    'le %s, les sauvegardes sont écrites et passent, sauf celle des statistiques',
    async (today) => {
      const written = await writeE2eBackups(dir.path('.'), today);
      const expected = [
        E2E_FILES.milestone1,
        E2E_FILES.alerts,
        E2E_FILES.volume,
        E2E_FILES.calendar,
      ];
      expect(written).toEqual(expected);
      expect(readdirSync(dir.path('.')).sort()).toEqual([...expected].sort());
      for (const name of expected) {
        const result = await verify(dir.path(name), today);
        expect(result.ok).toBe(true);
      }
    },
  );
});
