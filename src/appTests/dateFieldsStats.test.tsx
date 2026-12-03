// Champs de date des statistiques et du Nouvel appel (ticket 089, suite du 088) : pavé numérique et
// « / » ajoutés à la frappe dans la période des statistiques, le rapport PDF, l'export CSV et le
// Nouvel appel ; les dates reçues d'un écran précédent s'affichent telles quelles. Vraie base
// node:sqlite et jeu fictif du 023 (SEC-13). Le départ d'un membre : WithdrawDialog.test.tsx.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { statsSeed } from '@/__fixtures__/statsSeed';
import FreeRollCall from '@/app/appel-libre';
import ExportScreen from '@/app/stats/export';
import PeriodScreen from '@/app/stats/periode';
import ReportScreen from '@/app/stats/rapport';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
// Aucun rapport n'est produit ici : seule la saisie des dates compte.
jest.mock('@/hooks/useReport', () => ({
  useReport: () => ({ busy: false, failure: null, clearFailure: () => {}, generate: jest.fn() }),
}));

const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  'stats/periode': PeriodScreen,
  'stats/rapport': ReportScreen,
  'stats/export': ExportScreen,
  'appel-libre': FreeRollCall,
};
const p = labels.stats.periodScreen;
const csv = labels.attendanceExport;
const RECEIVED = 'du=2026-11-01&au=2026-11-27';

/** Vide le champ, puis tape les chiffres un à un, chaque saisie partant du texte affiché. */
const typeDigits = async (label: string, digits: string) => {
  await fireEvent.changeText(await screen.findByLabelText(label), '');
  for (const digit of digits) {
    const field = screen.getByLabelText(label);
    await fireEvent.changeText(field, `${field.props.value}${digit}`);
  }
};

describe('Champs de date des statistiques et du Nouvel appel (089)', () => {
  let db: Db;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    await statsSeed(db);
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 10, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  const cases: [string, string, string][] = [
    ['période, du', `/stats/periode?${RECEIVED}`, p.from],
    ['période, au', `/stats/periode?${RECEIVED}`, p.to],
    ['rapport PDF, du', `/stats/rapport?${RECEIVED}`, csv.from],
    ['rapport PDF, au', `/stats/rapport?${RECEIVED}`, csv.to],
    ['export CSV, du', `/stats/export?${RECEIVED}`, csv.from],
    ['export CSV, au', `/stats/export?${RECEIVED}`, csv.to],
    ['Nouvel appel, date', '/appel-libre', labels.freeRollCall.date],
  ];

  it.each(cases)(
    '089 RM-04 %s : pavé numérique, « 01092026 » affiche « 01/09/2026 »',
    async (_, url, label) => {
      await renderRouter(routes, { initialUrl: url });
      await typeDigits(label, '010');
      expect(screen.getByLabelText(label).props.value).toBe('01/0');
      await typeDigits(label, '01092026');
      const field = screen.getByLabelText(label);
      expect(field.props.value).toBe('01/09/2026');
      expect(field.props.keyboardType).toBe('number-pad');
    },
  );

  it.each([
    ['période', '/stats/periode', p.from, p.to],
    ['rapport PDF', '/stats/rapport', csv.from, csv.to],
    ['export CSV', '/stats/export', csv.from, csv.to],
  ])('089 RM-04 %s : dates reçues affichées telles quelles', async (_, path, from, to) => {
    await renderRouter(routes, { initialUrl: `${path}?${RECEIVED}` });
    expect((await screen.findByLabelText(from)).props.value).toBe('01/11/2026');
    expect(screen.getByLabelText(to).props.value).toBe('27/11/2026');
  });

  it('089 RM-04 EX-39 Nouvel appel : date préremplie à aujourd’hui, affichée telle quelle', async () => {
    await renderRouter(routes, { initialUrl: '/appel-libre' });
    expect((await screen.findByLabelText(labels.freeRollCall.date)).props.value).toBe('27/11/2026');
  });

  // Revue du 089 : une date reçue illisible, affichée brute (« 2026-02-30 »), était mélangée par le
  // masque à la première frappe (« 20/26/023 »). Elle passe par le même masque dès l'affichage ;
  // l'erreur reste sous le champ et rien ne part (EX-31, EX-32).
  it.each([
    ['rapport PDF', '/stats/rapport'],
    ['export CSV', '/stats/export'],
  ])('089 RM-04 %s : date reçue illisible déjà masquée, erreur sous le champ', async (_, path) => {
    await renderRouter(routes, { initialUrl: `${path}?du=2026-02-30&au=2026-11-27` });
    const from = await screen.findByLabelText(csv.from);
    expect(from.props.value).toBe('20/26/0230');
    expect(await screen.findByText(labels.errors.DATE_INVALID)).toBeTruthy();
    // Un chiffre effacé puis retapé reste dans le format, sans mélange.
    await fireEvent.changeText(from, '20/26/023');
    await fireEvent.changeText(screen.getByLabelText(csv.from), '20/26/0231');
    expect(screen.getByLabelText(csv.from).props.value).toBe('20/26/0231');
  });
});
