/**
 * @jest-environment node
 */
// Ticket 112, NF-08, EX-44 : reprise d'une ancienne base de 500 membres et 3 saisons sur de vrais
// fichiers (node:fs, node:sqlite) ; durée mesurée (notée dans la fiche) et bornée, plus largement
// en CI (machines lentes, règle du ticket 068). Rien n'est perdu : mêmes comptes, table par table.
// Données fictives seulement (SEC-13).
import { dumpKila, legacyDir, nodeLegacyFiles, TODAY } from '@/__fixtures__/legacyFiles';
import { VOLUME, volumePresence } from '@/__fixtures__/presenceVolume';
import { openNodeDb } from '@/data/nodeDb';
import { upgradePresence } from './presenceUpgrade';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

/**
 * NF-08 : seuil de la reprise du jeu de volume, fixé d'après la mesure (1,0 à 1,3 s sur le poste de
 * développement chargé, fiche du 112) ; trois fois plus en CI, comme au 068.
 */
const nf08UpgradeLimitMs = (ci: string | undefined) => (ci ? 9000 : 3000);

describe('NF-08 reprise du jeu de volume (ticket 112)', () => {
  let env: ReturnType<typeof legacyDir>;
  const rows = volumePresence();
  beforeAll(() => {
    env = legacyDir(rows);
  });
  afterAll(() => env.remove());

  it('NF-08 seuil plus large en CI (068) : 3 s en local, 9 s en CI', () => {
    expect(nf08UpgradeLimitMs(undefined)).toBe(3000);
    expect(nf08UpgradeLimitMs('')).toBe(3000);
    expect(nf08UpgradeLimitMs('true')).toBe(9000);
  });

  it('NF-08 EX-44 500 membres, 3 saisons : reprise sous le seuil, mêmes comptes', async () => {
    expect(rows.members).toHaveLength(VOLUME.members);
    expect(rows.seasons).toHaveLength(VOLUME.seasons);
    const start = performance.now();
    const result = await upgradePresence({
      files: nodeLegacyFiles(),
      openDb: async (path) => openNodeDb(path),
      dir: env.dir,
      settingsPath: env.settingsPath,
      today: TODAY,
    });
    const elapsed = performance.now() - start;
    expect(result).toMatchObject({
      status: 'done',
      summary: {
        counts: {
          seasons: 3,
          members: 500,
          groups: 30,
          enrollments: 1500,
          slots: 30,
          sessions: 1200,
          attendances: rows.attendances.length,
          emergency_contacts: 500,
          alert_acks: 10,
        },
        corrections: { date: 0, fin: 0, invisible: 0 },
      },
    });
    // Comptes relus dans le fichier repris, indépendamment du résumé.
    const kila = await dumpKila(env.at('kila.db'));
    expect(kila.attendances).toHaveLength(rows.attendances.length);
    expect(kila.session_groups).toHaveLength(rows.sessionGroups.length);
    expect(elapsed).toBeLessThan(nf08UpgradeLimitMs(process.env.CI));
  }, 60000);
});
