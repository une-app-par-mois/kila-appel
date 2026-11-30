// Écran « Rapport PDF », cas limites (ticket 041, EX-32, corrections après revue) : groupe
// choisi hors de la période (jamais de rapport élargi en silence), groupe supprimé, relecture en
// échec, échec effacé par une relecture, dates gardées, libellé de « Période ». Vraie base
// node:sqlite et jeu fictif du 023 ; faux `useReport`. Horloge figée au vendredi 27/11/2026 10:00.
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { forceState, type StatsSeeded, statsSeed } from '@/__fixtures__/statsSeed';
import ReportScreen from '@/app/stats/rapport';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { seasonsRepo } from '@/data/seasonsRepo';
import type { StatsPeriod } from '@/domain/statsPeriod';
import { notifyDataChanged } from '@/hooks/dataChanged';
import type { ReportFailure } from '@/hooks/useReport';

let mockDb: Db | null = null;
let mockNextFailure: ReportFailure | null = null;
let mockOverviewFails = false;
/** Lecture de la synthèse retenue jusqu'à la levée de la barrière (relecture en cours). */
let mockGate: Promise<void> = Promise.resolve();
const mockGenerate = jest.fn<void, [StatsPeriod, number | null]>();
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
// Relecture des statistiques en échec à la demande.
jest.mock('@/data/statsRepo', () => {
  const actual = jest.requireActual('@/data/statsRepo');
  const statsRepo = (db: Db) => {
    const repo = actual.statsRepo(db);
    const overview = async (period: StatsPeriod) => {
      await mockGate;
      if (mockOverviewFails) throw new Error('lecture impossible');
      return repo.overview(period);
    };
    return { ...repo, overview };
  };
  return { ...actual, statsRepo };
});
// Faux 040b : même interface, l'issue du rapport est imposée par le test.
jest.mock('@/hooks/useReport', () => ({
  useReport: () => {
    const [failure, setFailure] = require('react').useState(null);
    const generate = async (period: StatsPeriod, groupId: number | null) => {
      mockGenerate(period, groupId);
      setFailure(mockNextFailure);
    };
    return { busy: false, failure, clearFailure: () => setFailure(null), generate };
  },
}));

const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };

const routes = { _layout: RootStack, ...tabRoutes, 'stats/rapport': ReportScreen };
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const t = labels.reportScreen;
const csv = labels.attendanceExport;
const p = labels.stats.periods;
const SEASON_NAME = 'Saison 2026-2027';
const createButton = () => screen.findByRole('button', { name: t.create });
const isDisabled = (el: { props: { accessibilityState?: { disabled?: boolean } } }) =>
  el.props.accessibilityState?.disabled === true;
const select = (label: string, shown: string) =>
  screen.findByRole('button', { name: `${label}, ${shown}` });
const choose = async (label: string, shown: string, option: string) => {
  await fireEvent.press(await select(label, shown));
  await fireEvent.press(await screen.findByRole('button', { name: option }));
};
const seasonShown = () => screen.findByText('01/09/2026 – 27/11/2026');
const openSeason = () => open('/stats/rapport?periode=saison').then(seasonShown);
const field = (name: string) => screen.findByLabelText(name);
/** « Dates… » depuis la saison, puis « Du » retapé (02/09, puis 01/09) : ticket 046. */
const retypeSeasonStart = async () => {
  await choose(t.period, SEASON_NAME, p.custom);
  await fireEvent.changeText(await field(csv.from), '02/09/2026');
  await screen.findByText('02/09/2026 – 27/11/2026');
  await fireEvent.changeText(await field(csv.from), '01/09/2026');
  await seasonShown();
};
/** Retient les prochaines lectures de la synthèse ; rend la fonction qui les libère. */
const hold = () => {
  let release: () => void = () => undefined;
  mockGate = new Promise((resolve) => (release = resolve));
  return release;
};
/** Relecture retenue : bouton désactivé, rien ne part ; puis la lecture est libérée (046). */
const disabledWhileHeld = async (release: () => void) => {
  const calls = mockGenerate.mock.calls.length;
  expect(isDisabled(await createButton())).toBe(true);
  await fireEvent.press(await createButton());
  expect(mockGenerate).toHaveBeenCalledTimes(calls);
  await act(async () => release());
};
const createReady = () => waitFor(async () => expect(isDisabled(await createButton())).toBe(false));
/** Le bouton prêt envoie les dates libres du 01/09 au 27/11 (046). */
const createsUntil27 = async (kind = 'custom', seasonId: number | null = null) => {
  await createReady();
  await fireEvent.press(await createButton());
  const period = { kind, from: '2026-09-01', to: '2026-11-27', seasonId };
  expect(mockGenerate).toHaveBeenLastCalledWith(period, null);
};

describe('Rapport PDF : cas limites de l’écran (ticket 041, EX-32)', () => {
  let db: Db;
  let s: StatsSeeded;
  beforeEach(async () => {
    mockGenerate.mockReset();
    mockNextFailure = null;
    mockOverviewFails = false;
    mockGate = Promise.resolve();
    log.mockClear();
    db = await prepareDatabase(openNodeDb());
    s = await statsSeed(db);
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 10, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  it('EX-32 groupe archivé hors de la période : gardé, état vide, jamais tous les groupes', async () => {
    await openSeason();
    await choose(t.groups, csv.allGroups, csv.archivedGroup('Vétérans'));
    await choose(t.period, SEASON_NAME, p.month);
    expect(await screen.findByText(t.empty)).toBeTruthy();
    expect(await select(t.groups, csv.archivedGroup('Vétérans'))).toBeTruthy();
    expect(isDisabled(await createButton())).toBe(true);
    await fireEvent.press(await createButton());
    expect(mockGenerate).not.toHaveBeenCalled();
  });

  it('EX-32 groupe supprimé : retour à « Tous les groupes »', async () => {
    await openSeason();
    await choose(t.groups, csv.allGroups, 'Adultes');
    expect(await screen.findByText(t.empty)).toBeTruthy();
    await act(async () => {
      await db.execute('DELETE FROM groups WHERE id = ?', [s.groups.adultes]);
      notifyDataChanged();
    });
    expect(await select(t.groups, csv.allGroups)).toBeTruthy();
    expect(screen.queryByText(t.empty)).toBeNull();
    await fireEvent.press(await createButton());
    expect(mockGenerate).toHaveBeenCalledWith(expect.objectContaining({ kind: 'season' }), null);
  });

  it('EX-32 relecture en échec après un changement de période : ni ancien aperçu ni envoi', async () => {
    await openSeason();
    mockOverviewFails = true;
    await choose(t.period, SEASON_NAME, p.month);
    expect(await screen.findByText(labels.common.loadFailed)).toBeTruthy();
    expect(screen.queryByTestId('report-preview')).toBeNull();
    expect(isDisabled(await createButton())).toBe(true);
  });

  it('EX-32 refus effacé quand une relecture change le nombre de séances', async () => {
    mockNextFailure = 'tooLarge';
    await open('/stats/rapport?periode=mois');
    await screen.findByText('01/11/2026 – 27/11/2026');
    await fireEvent.press(await createButton());
    expect(await screen.findByText(t.tooLarge)).toBeTruthy();
    await act(async () => {
      await forceState(
        db,
        `UPDATE sessions SET state = 'cancelled' WHERE id = (SELECT MIN(id) FROM sessions
         WHERE state = 'recorded' AND date >= '2026-11-01')`,
      );
      notifyDataChanged();
    });
    expect(await screen.findByText(t.create)).toBeTruthy();
    await act(async () => {});
    expect(screen.queryByText(t.tooLarge)).toBeNull();
    expect(isDisabled(await createButton())).toBe(false);
  });

  it('EX-32 retour à « Dates… » : les dates saisies sont gardées', async () => {
    await openSeason();
    await choose(t.period, SEASON_NAME, p.custom);
    await fireEvent.changeText(await screen.findByLabelText(csv.from), '01/10/2026');
    await choose(t.period, p.custom, p.month);
    await choose(t.period, p.month, p.custom);
    expect((await screen.findByLabelText(csv.from)).props.value).toBe('01/10/2026');
    expect((await screen.findByLabelText(csv.to)).props.value).toBe('27/11/2026');
  });

  it('EX-32 « Période » : nom de la saison active ; rien avant la lecture', async () => {
    mockDb = null;
    await open('/stats/rapport');
    expect(await select(t.period, t.periodPending)).toBeTruthy();
    expect(screen.queryByText(p.season)).toBeNull();
    expect(screen.queryByText(SEASON_NAME)).toBeNull();
  });

  it('EX-32 046 dates égales à la saison du jour : lues « Saison », bouton prêt', async () => {
    await openSeason();
    await choose(t.period, SEASON_NAME, p.custom);
    await createsUntil27('season', s.seasonId);
  });

  it('EX-32 046 dates changées pendant la relecture : l’ancienne saison ne part pas', async () => {
    await openSeason();
    await choose(t.period, SEASON_NAME, p.custom);
    await createReady();
    const release = hold();
    await fireEvent.changeText(await field(csv.to), '20/11/2026');
    await disabledWhileHeld(release);
    expect(await screen.findByText('01/09/2026 – 20/11/2026')).toBeTruthy();
  });

  it('EX-32 046 dates retapées égales à la saison puis minuit : période libre jusqu’au 27/11', async () => {
    jest.setSystemTime(new Date(2026, 10, 27, 23, 59, 30));
    await openSeason();
    await retypeSeasonStart();
    await createReady();
    const release = hold();
    // L'horloge partagée (ticket 012) relit l'heure toutes les 15 s.
    await act(async () => void jest.advanceTimersByTime(45_000));
    await disabledWhileHeld(release);
    expect((await field(csv.to)).props.value).toBe('27/11/2026');
    await createsUntil27();
  });

  it('EX-32 046 saison active modifiée après la saisie : les dates saisies restent libres', async () => {
    await openSeason();
    await retypeSeasonStart();
    await createReady();
    const release = hold();
    await act(async () => {
      const dates = { startDate: '2026-08-25', endDate: '2027-07-31' };
      await seasonsRepo(db).update(s.seasonId, { name: SEASON_NAME, ...dates });
      notifyDataChanged();
    });
    expect(screen.getByTestId('report-preview')).toBeTruthy();
    await disabledWhileHeld(release);
    await createsUntil27();
  });

  it('EX-32 046 dates de l’onglet égales à la saison : dates libres, comme l’onglet', async () => {
    // Ancienne saison prolongée sur la saison active, sa séance déplacée au 14/10 (046).
    const old = [s.oldSeasonId];
    await db.execute("UPDATE seasons SET end_date = '2026-12-31' WHERE id = ?", old);
    await db.execute("UPDATE sessions SET date = '2026-10-14' WHERE season_id = ?", old);
    await open('/stats/rapport?du=2026-09-01&au=2026-11-27');
    await createsUntil27();
    // Lecture « Saison » gardée, retour à « Dates… » (champs reçus, non retapés) : rien ne part.
    await choose(t.period, p.custom, SEASON_NAME);
    await createReady();
    let release = hold();
    await choose(t.period, SEASON_NAME, p.custom);
    await disabledWhileHeld(release);
    await createsUntil27();
    // « Du » retapé de travers puis juste : lu « Saison », jamais sur l'ancienne lecture libre.
    release = hold();
    await fireEvent.changeText(await field(csv.from), '0/09/2026');
    await fireEvent.changeText(await field(csv.from), '01/09/2026');
    await disabledWhileHeld(release);
    await createsUntil27('season', s.seasonId);
  });

  it('EX-32 046 date reçue retapée à l’identique : lue « Saison », jamais l’ancienne lecture', async () => {
    await open('/stats/rapport?du=2026-09-01&au=2026-11-27');
    await createsUntil27();
    const release = hold();
    await fireEvent.changeText(await field(csv.from), '01/09/2026');
    await disabledWhileHeld(release);
    await createsUntil27('season', s.seasonId);
  });

  it.each([
    [false, '01/11/2026'],
    [true, ''],
  ])('EX-32 046 « Dates… » pendant une relecture (échec : %s)', async (fails, from) => {
    await openSeason();
    const release = hold();
    mockOverviewFails = fails;
    await choose(t.period, SEASON_NAME, p.month);
    await choose(t.period, p.month, p.custom);
    await act(async () => release());
    await waitFor(() => expect(!!screen.queryByText(labels.common.loadFailed)).toBe(fails));
    // Attente levée après l'échec : une lecture réussie ensuite ne remplit plus les champs.
    mockOverviewFails = false;
    await act(async () => notifyDataChanged());
    await act(async () => {});
    expect((await field(csv.from)).props.value).toBe(from);
  });

  it('EX-32 SEC-06 « du » en double dans l’adresse : champ vide, erreur, rien ne part', async () => {
    await open('/stats/rapport?du=2026-09-01&du=2026-10-01&au=2026-11-01');
    // « Dates… » choisi : les champs ne s'affichent que pour lui (« Période » attend la lecture).
    expect((await field(csv.from)).props.value).toBe('');
    expect((await field(csv.to)).props.value).toBe('01/11/2026');
    expect(await screen.findByText(labels.errors.DATE_INVALID)).toBeTruthy();
    expect(isDisabled(await createButton())).toBe(true);
    await fireEvent.press(await createButton());
    expect(mockGenerate).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });
});
