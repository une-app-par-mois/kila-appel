/**
 * @jest-environment node
 */
// Ticket 112, EX-44, RM-01, RM-03 : les taux de présence par membre et par groupe sont les mêmes
// avant la reprise (calcul témoin écrit ici, sur les lignes `presence` des séances qui deviennent
// enregistrées) et après (statistiques de Ki&La, `statsRepo`), sur le petit club et sur le volume
// (NF-08). Vrais fichiers (node:fs, node:sqlite), données fictives seulement (SEC-13).
import { legacyDir, nodeLegacyFiles, TODAY } from '@/__fixtures__/legacyFiles';
import { smallPresence } from '@/__fixtures__/presenceSmall';
import { volumePresence } from '@/__fixtures__/presenceVolume';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { statsRepo } from '@/data/statsRepo';
import { attendanceRate, type StatusCounts } from '@/domain/attendanceRate';
import { customPeriod } from '@/domain/statsPeriod';
import type { PresenceRows } from './presenceTypes';
import { upgradePresence } from './presenceUpgrade';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

/** Statuts de l'ancienne version, sous les noms de Ki&La. */
const STATUS: Record<string, keyof StatusCounts> = {
  present: 'present',
  retard: 'late',
  excuse: 'excused',
  absent: 'absent',
};
const zero = (): StatusCounts => ({ present: 0, late: 0, excused: 0, absent: 0 });

/**
 * Témoin, calculé sur les lignes de l'ancienne base : séances `validee` seulement ; une présence
 * compte pour un groupe de la séance si le membre y était inscrit à sa date (début compris, fin
 * exclue), ou si la séance n'a qu'un groupe (RM-03). Clés : `g<groupe>` et `g<groupe>m<membre>`.
 */
const witness = (rows: PresenceRows) => {
  const counts = new Map<string, StatusCounts>();
  const add = (key: string, status: keyof StatusCounts) => {
    const c = counts.get(key) ?? zero();
    c[status] += 1;
    counts.set(key, c);
  };
  const recorded = new Map(
    rows.sessions.filter((s) => s.status === 'validee').map((s) => [s.id, s]),
  );
  const groupsOf = new Map<number, number[]>();
  for (const sg of rows.sessionGroups) {
    groupsOf.set(sg.sessionId, [...(groupsOf.get(sg.sessionId) ?? []), sg.groupId]);
  }
  const enrolled = (memberId: number, groupId: number, date: string) =>
    rows.enrollments.some(
      (e) =>
        e.memberId === memberId &&
        e.groupId === groupId &&
        e.startDate <= date &&
        (e.endDate === null || e.endDate > date),
    );
  for (const a of rows.attendances) {
    const session = recorded.get(a.sessionId);
    const status = STATUS[a.status];
    if (!session || !status) continue;
    const groups = groupsOf.get(session.id) ?? [];
    for (const g of groups) {
      if (groups.length > 1 && !enrolled(a.memberId, g, session.date)) continue;
      add(`g${g}`, status);
      add(`g${g}m${a.memberId}`, status);
    }
  }
  return (key: string) => counts.get(key) ?? zero();
};

/** Toutes les séances de toutes les saisons. */
const ALL = customPeriod('2020-01-01', '2030-12-31');

/** Reprend `rows` dans un dossier temporaire, puis compare les taux, groupe par groupe. */
const compareRates = async (rows: PresenceRows) => {
  const env = legacyDir(rows);
  let db: Db | undefined;
  try {
    const result = await upgradePresence({
      files: nodeLegacyFiles(),
      openDb: async (path) => openNodeDb(path),
      dir: env.dir,
      settingsPath: env.settingsPath,
      today: TODAY,
    });
    expect(result.status).toBe('done');
    db = await prepareDatabase(openNodeDb(env.at('kila.db')));
    const repo = statsRepo(db);
    const before = witness(rows);
    const overview = await repo.overview(ALL);
    const shown = new Map(overview.groups.map((g) => [g.groupId, g.counts]));
    let members = 0;
    let attended = 0;
    for (const group of rows.groups) {
      const after = shown.get(group.id) ?? zero();
      expect([group.id, after]).toEqual([group.id, before(`g${group.id}`)]);
      expect(attendanceRate(after)).toEqual(attendanceRate(before(`g${group.id}`)));
      const detail = await repo.group(group.id, ALL);
      for (const m of detail?.members ?? []) {
        const key = `g${group.id}m${m.memberId}`;
        expect([key, m.counts]).toEqual([key, before(key)]);
        expect(attendanceRate(m.counts)).toEqual(attendanceRate(before(key)));
        members += 1;
        attended += m.counts.present + m.counts.late;
      }
    }
    return { members, attended, overview };
  } finally {
    await db?.close();
    env.remove();
  }
};

describe('EX-44 RM-01 taux identiques avant et après la reprise (ticket 112)', () => {
  it('RM-01 petit club : taux par groupe et par membre identiques au témoin', async () => {
    const { members, attended, overview } = await compareRates(smallPresence());
    // 20 membres, le 19 dans deux groupes, le 20 compté aux Poussins (secours de RM-03).
    expect(members).toBe(22);
    expect(attended).toBeGreaterThan(0);
    expect(overview.sessions).toBe(36);
  });

  it('RM-01 NF-08 volume : 500 membres, 3 saisons, taux identiques au témoin', async () => {
    const { members, overview } = await compareRates(volumePresence());
    // Chaque membre dans un groupe de chaque saison.
    expect(members).toBe(1500);
    expect(overview.groups).toHaveLength(30);
    // 1 200 séances, dont une sur 13 annulée (92) : hors des taux.
    expect(overview.sessions).toBe(1108);
  }, 60000);
});
