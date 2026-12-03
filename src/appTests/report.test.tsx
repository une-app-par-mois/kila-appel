// Écran « Rapport PDF » (ticket 041, EX-32, SEC-09, NF-06), ouvert depuis l'onglet Statistiques,
// sur une vraie base node:sqlite et le jeu fictif du 023 (`statsSeed.ts`). La production du PDF
// (040b) est remplacée par un faux `useReport` qui note l'appel et rend l'issue demandée.
// Horloge figée au vendredi 27/11/2026 10:00.
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { type StatsSeeded, statsSeed } from '@/__fixtures__/statsSeed';
import ReportScreen from '@/app/stats/rapport';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { statsRepo } from '@/data/statsRepo';
import { customPeriod, monthPeriod, type StatsPeriod } from '@/domain/statsPeriod';
import { fileLock } from '@/hooks/fileLock';
import type { ReportFailure } from '@/hooks/useReport';
import { barLabel } from '@/ui/AttendanceBar';

let mockDb: Db | null = null;
let mockBusy = false;
let mockNextFailure: ReportFailure | null = null;
const mockGenerate = jest.fn<void, [StatsPeriod, number | null]>();
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
// Faux 040b : même interface, l'issue du rapport est imposée par le test.
jest.mock('@/hooks/useReport', () => {
  const { useState } = require('react');
  return {
    useReport: () => {
      const [failure, setFailure] = useState(null);
      return {
        busy: mockBusy,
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
const open = (initialUrl = '/stats') => renderRouter(routes, { initialUrl });
const t = labels.reportScreen;
const TODAY = '2026-11-27';
const SEASON = { kind: 'season', from: '2026-09-01', to: TODAY } as const;
/** Choix « Saison » : nom de la saison active (maquette « Rapport PDF »). */
const SEASON_NAME = 'Saison 2026-2027';
// SEC-09 : le texte fixé par le porteur, au caractère près, identique à celui du CSV.
const WARNING =
  'Le fichier contient les noms des membres et leurs présences, en clair. Partagez-le ' +
  'seulement avec qui doit le recevoir.';
const field = (name: string) => screen.findByLabelText(name);
const createButton = () => screen.findByRole('button', { name: t.create });
const isDisabled = (el: { props: { accessibilityState?: { disabled?: boolean } } }) =>
  el.props.accessibilityState?.disabled === true;
const choose = async (select: string, shown: string, option: string) => {
  await fireEvent.press(await screen.findByRole('button', { name: `${select}, ${shown}` }));
  await fireEvent.press(await screen.findByRole('button', { name: option }));
};
const preview = async () => within(await screen.findByTestId('report-preview'));
/** SEC-09 : bandeau entier, quel que soit l'état de l'écran. */
const expectWarning = () =>
  expect(within(screen.getByTestId('report-warning')).getByText(WARNING)).toBeTruthy();

describe('Rapport PDF : écran (ticket 041, EX-32)', () => {
  let db: Db;
  let s: StatsSeeded;
  beforeEach(async () => {
    mockGenerate.mockReset();
    mockBusy = false;
    mockNextFailure = null;
    db = await prepareDatabase(openNodeDb());
    s = await statsSeed(db);
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 10, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    fileLock.release('restore');
    mockDb = null;
    await db.close();
  });

  it('EX-32 depuis Stats sur « Ce mois » : période reçue, aperçu réel, le bouton lance le 040', async () => {
    const router = await open();
    await fireEvent.press(await screen.findByRole('button', { name: labels.stats.periods.month }));
    await fireEvent.press(await screen.findByRole('button', { name: t.open }));
    expect(router.getPathname()).toBe('/stats/rapport');
    expect(router.getSearchParams()).toEqual({ periode: 'mois' });
    expect(await screen.findByRole('header', { name: t.title })).toBeTruthy();
    const month = monthPeriod(TODAY);
    const overview = await statsRepo(db).overview(month);
    const card = await preview();
    expect(card.getByText(labels.report.title)).toBeTruthy();
    expect(await card.findByText('01/11/2026 – 27/11/2026')).toBeTruthy();
    expect(card.getByText(t.contents)).toBeTruthy();
    expect(card.getByTestId('attendance-bar').props.accessibilityLabel).toBe(
      barLabel(overview.counts),
    );
    // Ni la ligne « Benjamins · Archivé », ni la légende, ni la grille de la maquette.
    expect(screen.queryByText(labels.report.legend)).toBeNull();
    expect(screen.queryByText(labels.report.gridLegend)).toBeNull();
    expect(screen.getByRole('button', { name: `${t.period}, ${labels.stats.periods.month}` }));
    expect(
      screen.getByRole('button', { name: `${t.groups}, ${labels.attendanceExport.allGroups}` }),
    );
    await fireEvent.press(await createButton());
    expect(mockGenerate).toHaveBeenCalledWith(month, null);
  });

  it('EX-32 sans paramètre : « Saison » par défaut, période de la saison', async () => {
    await open('/stats/rapport');
    expect(await (await preview()).findByText('01/09/2026 – 27/11/2026')).toBeTruthy();
    expect(screen.getByRole('button', { name: `${t.period}, ${SEASON_NAME}` }));
    await fireEvent.press(await createButton());
    expect(mockGenerate).toHaveBeenCalledWith(expect.objectContaining(SEASON), null);
  });

  it('EX-32 « Dates… » : Du et Au pré-remplis, erreurs sous les champs, bouton désactivé', async () => {
    await open('/stats/rapport?periode=saison');
    await (await preview()).findByText('01/09/2026 – 27/11/2026');
    const p = labels.stats.periods;
    await choose(t.period, SEASON_NAME, p.custom);
    expect((await field(labels.attendanceExport.from)).props.value).toBe('01/09/2026');
    expect((await field(labels.attendanceExport.to)).props.value).toBe('27/11/2026');
    await fireEvent.changeText(await field(labels.attendanceExport.from), '28/11/2026');
    expect(await screen.findByText(labels.errors.END_BEFORE_START)).toBeTruthy();
    expect(isDisabled(await createButton())).toBe(true);
    await fireEvent.changeText(await field(labels.attendanceExport.from), '01/11/2026');
    expect(await (await preview()).findByText('01/11/2026 – 27/11/2026')).toBeTruthy();
    expect(screen.queryByText(labels.errors.END_BEFORE_START)).toBeNull();
    await fireEvent.press(await createButton());
    expect(mockGenerate).toHaveBeenCalledWith(customPeriod('2026-11-01', TODAY), null);
  });

  it('EX-32 dates reçues invalides : reprises dans les champs, erreur dessous, rien ne part', async () => {
    await open('/stats/rapport?du=2026-13-01&au=2026-11-27');
    // Reprise par le masque du champ (089, RM-04) : chiffres gardés, « / » à leur place.
    expect((await field(labels.attendanceExport.from)).props.value).toBe('20/26/1301');
    expect(await screen.findByText(labels.errors.DATE_INVALID)).toBeTruthy();
    expect(isDisabled(await createButton())).toBe(true);
  });

  it('EX-32 groupe choisi : aperçu du groupe, groupe archivé marqué, groupe passé au 040', async () => {
    await open('/stats/rapport?periode=saison');
    await (await preview()).findByText('01/09/2026 – 27/11/2026');
    await fireEvent.press(
      await screen.findByRole('button', {
        name: `${t.groups}, ${labels.attendanceExport.allGroups}`,
      }),
    );
    expect(
      await screen.findByRole('button', {
        name: labels.attendanceExport.archivedGroup('Vétérans'),
      }),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Poussins' }));
    const overview = await statsRepo(db).overview(customPeriod('2026-09-01', TODAY));
    const poussins = overview.groups.find((g) => g.groupId === s.groups.poussins);
    expect((await preview()).getByTestId('attendance-bar').props.accessibilityLabel).toBe(
      barLabel(poussins?.counts ?? { present: 0, late: 0, excused: 0, absent: 0 }),
    );
    await fireEvent.press(await createButton());
    expect(mockGenerate).toHaveBeenCalledWith(expect.objectContaining(SEASON), s.groups.poussins);
  });

  it('SEC-09 le bandeau est entier et avant le bouton', async () => {
    await open('/stats/rapport?periode=mois');
    await createButton();
    const warning = within(screen.getByTestId('report-warning'));
    expect(warning.getByText(WARNING)).toBeTruthy();
    expect(warning.getByText(t.warningStrong)).toBeTruthy();
    const tree = JSON.stringify(screen.toJSON());
    expect(tree.indexOf(t.warningAfter)).toBeGreaterThan(0);
    expect(tree.indexOf(t.warningAfter)).toBeLessThan(tree.indexOf(t.create));
  });

  it('EX-32 période sans séance : état vide, bouton désactivé, bandeau entier', async () => {
    await open('/stats/rapport?du=2026-01-01&au=2026-01-31');
    expect(await screen.findByText(t.empty)).toBeTruthy();
    expect(isDisabled(await createButton())).toBe(true);
    expect(within(screen.getByTestId('report-warning')).getByText(WARNING)).toBeTruthy();
  });

  it('EX-32 groupe sans séance sur la période : état vide, bouton désactivé', async () => {
    await open('/stats/rapport?periode=saison');
    await (await preview()).findByText('01/09/2026 – 27/11/2026');
    await choose(t.groups, labels.attendanceExport.allGroups, 'Adultes');
    expect(await screen.findByText(t.empty)).toBeTruthy();
    expect(isDisabled(await createButton())).toBe(true);
  });

  it('EX-32 verrou : désactivé pendant une autre opération sur les fichiers', async () => {
    await open('/stats/rapport?periode=mois');
    expect(isDisabled(await createButton())).toBe(false);
    await act(async () => {
      fileLock.acquire('restore');
    });
    expect(isDisabled(await createButton())).toBe(true);
    await act(async () => fileLock.release('restore'));
    expect(isDisabled(await createButton())).toBe(false);
  });

  it('NF-06 pendant le rendu : « Création du PDF… », bouton désactivé', async () => {
    mockBusy = true;
    await open('/stats/rapport?periode=mois');
    await (await preview()).findByText('01/11/2026 – 27/11/2026');
    expect(isDisabled(await screen.findByRole('button', { name: t.creating }))).toBe(true);
  });

  it('EX-32 échec du rendu ou du partage : texte affiché, nouvel essai possible', async () => {
    mockNextFailure = 'failed';
    await open('/stats/rapport?periode=mois');
    await fireEvent.press(await createButton());
    expect(await screen.findByText(t.failed)).toBeTruthy();
    expectWarning();
    expect(isDisabled(await createButton())).toBe(false);
  });

  it('EX-32 rapport trop long (040b) : refus affiché, bouton désactivé jusqu’à un changement', async () => {
    mockNextFailure = 'tooLarge';
    await open('/stats/rapport?periode=saison');
    await (await preview()).findByText('01/09/2026 – 27/11/2026');
    await fireEvent.press(await createButton());
    expect(await screen.findByText(t.tooLarge)).toBeTruthy();
    expectWarning();
    expect(isDisabled(await createButton())).toBe(true);
    await choose(t.groups, labels.attendanceExport.allGroups, 'Poussins');
    expect(screen.queryByText(t.tooLarge)).toBeNull();
    expect(isDisabled(await createButton())).toBe(false);
  });

  it('EX-32 aucune séance au moment du rendu (040b) : texte d’état vide affiché', async () => {
    mockNextFailure = 'empty';
    await open('/stats/rapport?periode=mois');
    await fireEvent.press(await createButton());
    expect(await screen.findByText(t.empty)).toBeTruthy();
    expect(isDisabled(await createButton())).toBe(true);
  });
});
