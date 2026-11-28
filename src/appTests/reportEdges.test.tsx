// Écran « Rapport PDF », cas limites (ticket 041, EX-32, corrections après revue) : groupe
// choisi hors de la période (jamais de rapport élargi en silence), groupe supprimé, relecture en
// échec, échec effacé par une relecture, dates gardées, libellé de « Période ». Vraie base
// node:sqlite et jeu fictif du 023 ; faux `useReport`. Horloge figée au vendredi 27/11/2026 10:00.
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { type StatsSeeded, statsSeed } from '@/__fixtures__/statsSeed';
import ReportScreen from '@/app/stats/rapport';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import type { StatsPeriod } from '@/domain/statsPeriod';
import { notifyDataChanged } from '@/hooks/dataChanged';
import type { ReportFailure } from '@/hooks/useReport';

let mockDb: Db | null = null;
let mockNextFailure: ReportFailure | null = null;
let mockOverviewFails = false;
const mockGenerate = jest.fn<void, [StatsPeriod, number | null]>();
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
// Relecture des statistiques en échec à la demande.
jest.mock('@/data/statsRepo', () => {
  const actual = jest.requireActual('@/data/statsRepo');
  return {
    ...actual,
    statsRepo: (db: Db) => {
      const repo = actual.statsRepo(db);
      return {
        ...repo,
        overview: async (period: StatsPeriod) => {
          if (mockOverviewFails) throw new Error('lecture impossible');
          return repo.overview(period);
        },
      };
    },
  };
});
// Faux 040b : même interface, l'issue du rapport est imposée par le test.
jest.mock('@/hooks/useReport', () => {
  const { useState } = require('react');
  return {
    useReport: () => {
      const [failure, setFailure] = useState(null);
      return {
        busy: false,
        failure,
        clearFailure: () => setFailure(null),
        generate: async (period: StatsPeriod, groupId: number | null) => {
          mockGenerate(period, groupId);
          setFailure(mockNextFailure);
        },
      };
    },
  };
});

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

describe('Rapport PDF : cas limites de l’écran (ticket 041, EX-32)', () => {
  let db: Db;
  let s: StatsSeeded;
  beforeEach(async () => {
    mockGenerate.mockReset();
    mockNextFailure = null;
    mockOverviewFails = false;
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
    await open('/stats/rapport?periode=saison');
    await seasonShown();
    await choose(t.groups, csv.allGroups, csv.archivedGroup('Vétérans'));
    await choose(t.period, SEASON_NAME, p.month);
    expect(await screen.findByText(t.empty)).toBeTruthy();
    expect(await select(t.groups, csv.archivedGroup('Vétérans'))).toBeTruthy();
    expect(isDisabled(await createButton())).toBe(true);
    await fireEvent.press(await createButton());
    expect(mockGenerate).not.toHaveBeenCalled();
  });

  it('EX-32 groupe supprimé : retour à « Tous les groupes »', async () => {
    await open('/stats/rapport?periode=saison');
    await seasonShown();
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
    await open('/stats/rapport?periode=saison');
    await seasonShown();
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
      await db.execute(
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
    await open('/stats/rapport?periode=saison');
    await seasonShown();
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
});
