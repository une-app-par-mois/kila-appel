// Rangées un tiers / deux tiers des écrans (ticket 091b, NF-05, NF-06), règle du porteur du
// 2026-12-03 (089) codée dans `DuoRow` : un tiers et deux tiers tant que les mots tiennent, sinon
// deux moitiés, sinon l'un sous l'autre, le bouton secondaire d'abord. Un contrôle statique : plus
// aucune rangée `flex={2}` hors de `DuoRow` (la carte de l'accueil, `RollCallEntry`, garde sa règle
// du 074 et n'en a pas). Puis chaque écran, vraie base node:sqlite et jeu fictif (SEC-13), fenêtre
// simulée. Horloge figée au vendredi 27/11/2026 10:00.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';
import { type Seeded, seed } from '@/__fixtures__/seed';
import { TEST_FILE, walkSources } from '@/__fixtures__/sourceFiles';
import GroupDetail from '@/app/groupes/[id]/index';
import Enroll from '@/app/groupes/[id]/inscrire';
import Members from '@/app/membres/index';
import SessionDetail from '@/app/seances/[id]';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
let mockWindow = { width: 411, height: 914, scale: 1, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

const routes = {
  _layout: RootStack,
  ...tabRoutes,
  'seances/[id]': SessionDetail,
  'groupes/[id]/index': GroupDetail,
  'groupes/[id]/inscrire': Enroll,
  'membres/index': Members,
};

/** Direction de la rangée, puis libellé et part de chaque bouton, dans l'ordre de lecture. */
const layout = async (testID: string) => {
  const row = await screen.findByTestId(testID);
  const buttons = within(row).getAllByRole('button');
  return {
    direction: StyleSheet.flatten(row.props.style).flexDirection,
    labels: buttons.map((b) => within(b).getByText(/.+/).props.children),
    flex: buttons.map((b) => StyleSheet.flatten(b.props.style).flex),
  };
};
const thirds = (a: string, b: string) => ({ direction: 'row', labels: [a, b], flex: [1, 2] });
const halves = (a: string, b: string) => ({ direction: 'row', labels: [a, b], flex: [1, 1] });
const stacked = (a: string, b: string) => ({
  direction: 'column',
  labels: [a, b],
  flex: [undefined, undefined],
});

/**
 * Une part de 2 : `flex={2}`, `flex: 2` dans un style, ou une valeur conditionnelle
 * (`flex={a ? 1 : 2}`) ; jusqu'à la fin de l'expression (virgule, accolade, point-virgule).
 */
const TWO_THIRDS = /\bflex\s*(?:=\s*\{|:)[^,;{}\n]*(?<![\d.])\b2\b(?!\.\d)/;
/** Seules rangées un tiers / deux tiers permises : le composant commun et la carte de l'accueil (074). */
const ALLOWED = ['ui/DuoRow.tsx', 'ui/RollCallEntry.tsx'];

describe('091b NF-06 contrôle statique', () => {
  it.each([
    ['flex={2}', true],
    ['flex={ 2 }', true],
    ['flex: 2,', true],
    ['{ flex: 2 }', true],
    ['flex={stacked ? undefined : halves ? 1 : 2}', true],
    ['flex: wide ? 2 : 1,', true],
    ['flex={1}', false],
    ['flex: 1.2,', false],
    ['flex: 20,', false],
    ['flexGrow: 2,', false],
    ['flexBasis: 2,', false],
  ])('091b NF-06 motif : « %s » → %s', (source, matched) => {
    expect(TWO_THIRDS.test(source)).toBe(matched);
  });

  it('091b NF-06 aucune part de 2 hors de DuoRow et de RollCallEntry', () => {
    const src = join(__dirname, '..');
    const found = walkSources(src)
      .filter((path) => !TEST_FILE.test(path))
      .map((path) => path.slice(src.length + 1))
      .filter((path) => !ALLOWED.includes(path))
      .filter((path) => TWO_THIRDS.test(readFileSync(join(src, path), 'utf8')));
    expect(found).toEqual([]);
  });

  it('091b NF-06 les exceptions ont bien une part de 2 (sinon la liste est à revoir)', () => {
    const src = join(__dirname, '..');
    for (const path of ALLOWED)
      expect(TWO_THIRDS.test(readFileSync(join(src, path), 'utf8'))).toBe(true);
  });
});

describe('091b écrans qui adoptent DuoRow (NF-05, NF-06)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    mockWindow = { width: 411, height: 914, scale: 1, fontScale: 1 };
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 10, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });
  const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
  const session = labels.session;
  const group = labels.group;
  const enroll = labels.enrollment;

  it('091b NF-06 détail d’une séance : tiers en 1,0, l’un sous l’autre en 2,0, « Supprimer » d’abord', async () => {
    await open(`/seances/${s.sessionId}`);
    expect(await layout('session-actions')).toEqual(thirds(session.delete, session.save));
    await screen.unmount();
    mockWindow = { ...mockWindow, fontScale: 2 };
    await open(`/seances/${s.sessionId}`);
    expect(await layout('session-actions')).toEqual(stacked(session.delete, session.save));
  });

  it('091b NF-06 détail d’une séance, 320 dp, 1,0 : « Supprimer » ne tient pas au tiers, moitiés', async () => {
    mockWindow = { ...mockWindow, width: 320 };
    await open(`/seances/${s.sessionId}`);
    expect(await layout('session-actions')).toEqual(halves(session.delete, session.save));
  });

  it('091b NF-06 fiche d’un groupe : tiers en 1,0, moitiés en 1,6, l’un sous l’autre en 2,0', async () => {
    for (const [fontScale, form] of [
      [1, thirds],
      [1.6, halves],
      [2, stacked],
    ] as const) {
      mockWindow = { ...mockWindow, fontScale };
      await open(`/groupes/${s.groupId}`);
      expect(await layout('group-actions')).toEqual(form(group.archive, group.addMembers));
      await screen.unmount();
    }
  });

  it('091b NF-06 inscrire des membres, 2,0 : même forme pendant toute la sélection (mesure sur « membres »)', async () => {
    await db.execute("INSERT INTO members (first_name, last_name) VALUES ('Noah', 'Girard')");
    await db.execute("INSERT INTO members (first_name, last_name) VALUES ('Jade', 'Laurent')");
    await open(`/groupes/${s.groupId}/inscrire`);
    expect(await layout('enroll-actions')).toEqual(thirds(enroll.newMember, enroll.submit(0)));
    await screen.unmount();
    mockWindow = { ...mockWindow, fontScale: 2 };
    await open(`/groupes/${s.groupId}/inscrire`);
    expect(await layout('enroll-actions')).toEqual(stacked(enroll.newMember, enroll.submit(0)));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Noah Girard' }));
    expect(await layout('enroll-actions')).toEqual(stacked(enroll.newMember, enroll.submit(1)));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Jade Laurent' }));
    expect(await layout('enroll-actions')).toEqual(stacked(enroll.newMember, enroll.submit(2)));
  });

  it('091b NF-06 membres : tiers en 1,3 sous la liste, l’un sous l’autre en 2,0', async () => {
    mockWindow = { ...mockWindow, fontScale: 1.3 };
    await open('/membres');
    const csv = labels.memberImport.open;
    expect(await layout('members-actions')).toEqual(thirds(csv, labels.members.create));
    await screen.unmount();
    mockWindow = { ...mockWindow, fontScale: 2 };
    await open('/membres');
    expect(await layout('members-actions')).toEqual(stacked(csv, labels.members.create));
  });

  it('091b NF-06 membres, aucun membre : la carte compte, moitiés en 1,3 dans la carte', async () => {
    await db.execute('DELETE FROM members');
    mockWindow = { ...mockWindow, fontScale: 1.3 };
    await open('/membres');
    expect(await layout('members-actions')).toEqual(
      halves(labels.memberImport.open, labels.members.create),
    );
  });

  it('091b NF-06 statistiques : tiers en 1,0, deux moitiés en 2,0 (les deux mots y tiennent)', async () => {
    const csv = labels.attendanceExport.open;
    const pdf = labels.reportScreen.open;
    await open('/stats');
    expect(await layout('stats-exports')).toEqual(thirds(csv, pdf));
    await screen.unmount();
    mockWindow = { ...mockWindow, fontScale: 2 };
    await open('/stats');
    expect(await layout('stats-exports')).toEqual(halves(csv, pdf));
  });
});
