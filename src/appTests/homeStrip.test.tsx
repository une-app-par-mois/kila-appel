// Frise de l'accueil (ticket 060, F-12, EX-35, NF-06), sur une vraie base node:sqlite et le jeu
// fictif : Poussins le mercredi 17:30 (90 min), séance du 25/11 enregistrée. Horloge figée au
// mercredi 18/11/2026 18:00, pendant la séance.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';
import { type Seeded, seed } from '@/__fixtures__/seed';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { Db } from '@/data/db';
import { log } from '@/data/log';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { missingLabel } from '@/ui/MissingCalls';
import { SessionStrip } from '@/ui/SessionStrip';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  ...tabRoutes,
  appel: () => null,
  'seances/[id]': () => null,
  'creneaux/nouveau': () => null,
};
const open = () => renderRouter(routes, { initialUrl: '/' });
const st = labels.strip.states;
/** Libellé d'une pastille du mercredi à 17:30, Poussins. */
const pill = (day: number, month: string, state: string) =>
  labels.strip.pill('Mercredi', day, month, '17:30', 'Poussins', state);
const button = (name: string) => screen.findByRole('button', { name });

describe('Frise de l’accueil (ticket 060)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    await db.execute('DELETE FROM roll_call_drafts');
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 18, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  it('F-12 EX-35 NF-06 pastilles : date, groupe et état écrits, un libellé complet au lecteur', async () => {
    await open();
    expect(await button(pill(21, 'octobre', st.missing))).toBeTruthy();
    expect(screen.getByRole('button', { name: pill(18, 'novembre', st.live) })).toBeTruthy();
    expect(screen.getByRole('button', { name: pill(25, 'novembre', st.done) })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Mercredi .*, 17:30, Poussins, / })).toHaveLength(
      6,
    );
    // Textes visibles retirés de l'arbre d'accessibilité : lus une fois, par le libellé.
    const hidden = { includeHiddenElements: true };
    expect(screen.getByText('Mer. 25', hidden)).toBeTruthy();
    expect(screen.queryByText('Mer. 25')).toBeNull();
    expect(screen.queryByText(st.missing)).toBeNull();
    const now = screen.getByRole('button', { name: pill(18, 'novembre', st.live) });
    expect(StyleSheet.flatten(now.props.style).minHeight).toBeGreaterThanOrEqual(
      theme.minTouchTarget,
    );
  });

  /** Ouvre l'accueil, appuie sur la pastille et rend l'adresse ouverte (une par test). */
  const tap = async (name: string) => {
    const router = await open();
    await fireEvent.press(await button(name));
    return { path: router.getPathname(), params: router.getSearchParams() };
  };
  const call = (date: string) => ({
    path: '/appel',
    params: expect.objectContaining({ creneau: String(s.slotId), date }),
  });
  /** Séance du créneau du jeu à cette date, dans cet état, groupe Poussins. */
  const add = async (date: string, state: string) => {
    const { lastInsertRowId: id } = await db.execute(
      'INSERT INTO sessions (season_id, slot_id, date, start_time, state) VALUES (?, ?, ?, ?, ?)',
      [s.seasonId, s.slotId, date, '17:30', state],
    );
    await db.execute('INSERT INTO session_groups (session_id, group_id) VALUES (?, ?)', [
      id,
      s.groupId,
    ]);
    return id;
  };

  it('EX-35 Fait ouvre le détail de la séance', async () => {
    expect((await tap(pill(25, 'novembre', st.done))).path).toBe(`/seances/${s.sessionId}`);
  });

  it('EX-35 EX-09 En cours ouvre l’appel', async () => {
    expect(await tap(pill(18, 'novembre', st.live))).toEqual(call('2026-11-18'));
  });

  it('EX-35 EX-17 Appel manquant ouvre son appel', async () => {
    expect(await tap(pill(11, 'novembre', st.missing))).toEqual(call('2026-11-11'));
  });

  it('EX-35 EX-36 À venir ouvre l’appel (préparation)', async () => {
    jest.setSystemTime(new Date(2026, 10, 11, 18, 0));
    expect(await tap(pill(18, 'novembre', st.upcoming))).toEqual(call('2026-11-18'));
  });

  it('EX-35 EX-36 Préparée ouvre l’appel (préparation)', async () => {
    jest.setSystemTime(new Date(2026, 10, 11, 18, 0));
    await add('2026-11-18', 'prepared');
    expect(await tap(pill(18, 'novembre', st.prepared))).toEqual(call('2026-11-18'));
  });

  it('EX-35 EX-38 Annulée ouvre la séance (« Rétablir la séance »)', async () => {
    const cancelled = await add('2026-11-04', 'cancelled');
    expect((await tap(pill(4, 'novembre', st.cancelled))).path).toBe(`/seances/${cancelled}`);
  });

  it('EX-35 EX-38 Non planifiée ouvre la séance', async () => {
    const unscheduled = await add('2026-10-28', 'unscheduled');
    expect((await tap(pill(28, 'octobre', st.unscheduled))).path).toBe(`/seances/${unscheduled}`);
  });

  it('EX-09 EX-17 la frise, la carte de la séance et les appels manquants disent la même chose', async () => {
    await open();
    expect(await button(pill(18, 'novembre', st.live))).toBeTruthy();
    expect(screen.getByText(labels.home.moments.live)).toBeTruthy();
    expect(screen.getByText(labels.home.session('17:30', '19:00', 'Gymnase', 2))).toBeTruthy();
    const rows = await screen.findAllByTestId('missing-call');
    for (const [day, date] of [
      [21, '2026-10-21'],
      [28, '2026-10-28'],
      [4, '2026-11-04'],
      [11, '2026-11-11'],
    ] as const) {
      const month = date.slice(5, 7) === '10' ? 'octobre' : 'novembre';
      expect(screen.getByRole('button', { name: pill(day, month, st.missing) })).toBeTruthy();
      const subtitle = missingLabel({
        slotId: s.slotId,
        date,
        startTime: '17:30',
        groupId: s.groupId,
        groupIds: [s.groupId],
        sessionName: 'Poussins',
      });
      expect(rows.some((r) => within(r).queryByText(subtitle))).toBe(true);
    }
  });

  it('EX-35 EX-09 (081c) Plus tard : la pastille dit le moment de la carte', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 12, 0));
    await open();
    expect(await button(pill(18, 'novembre', st.later))).toBeTruthy();
    expect(screen.getByText(labels.home.moments.later)).toBeTruthy();
  });

  it('EX-35 EX-36 (081c) préparée et proposée avant son début : « Préparée », bordure du moment', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 12, 0));
    await add('2026-11-18', 'prepared');
    await open();
    const now = await button(pill(18, 'novembre', st.preparedNow));
    expect(st.preparedNow).toBe(st.prepared);
    expect(screen.getByText(labels.home.moments.later)).toBeTruthy();
    expect(StyleSheet.flatten(now.props.style).borderWidth).toBe(2);
  });

  it('EX-36 (081c) préparée qui n’est pas la séance du moment : bordure fine, comme avant', async () => {
    jest.setSystemTime(new Date(2026, 10, 11, 18, 0));
    await add('2026-11-18', 'prepared');
    await open();
    const later = await button(pill(18, 'novembre', st.prepared));
    expect(StyleSheet.flatten(later.props.style).borderWidth).toBe(1);
  });

  it('EX-35 EX-09 (081c) Terminée : la pastille dit le moment de la carte, plus « Maintenant »', async () => {
    jest.setSystemTime(new Date(2026, 10, 18, 20, 0));
    await open();
    expect(await button(pill(18, 'novembre', st.ended))).toBeTruthy();
    expect(screen.getByText(labels.home.moments.ended)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /, Maintenant$/ })).toBeNull();
  });

  it('EX-09 NF-06 Q17 (066a) créneau nommé : son nom sur la pastille et dans son libellé', async () => {
    await db.execute("UPDATE slots SET name = 'Stage de Noël' WHERE id = ?", [s.slotId]);
    await add('2026-11-04', 'cancelled');
    await open();
    const named = (day: number, state: string) =>
      labels.strip.pill('Mercredi', day, 'novembre', '17:30', 'Stage de Noël', state);
    for (const [day, state] of [
      [4, st.cancelled],
      [11, st.missing],
      [18, st.live],
      [25, st.done],
    ] as const) {
      expect(await button(named(day, state))).toBeTruthy();
    }
    expect(screen.queryByRole('button', { name: /, 17:30, Poussins, / })).toBeNull();
    const hidden = { includeHiddenElements: true };
    expect(screen.getAllByText('Stage de Noël', hidden).length).toBeGreaterThanOrEqual(6);
  });

  it('F-12 aucun créneau : carte de la maquette, « Nouveau créneau » l’ouvre', async () => {
    await db.execute('DELETE FROM slots');
    const router = await open();
    expect(await screen.findByText(labels.strip.empty)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: labels.slots.create }));
    expect(router.getPathname()).toBe('/creneaux/nouveau');
  });

  it('F-12 aucune saison active : rien ; aucun créneau : la carte de la maquette', async () => {
    const empty = (kind: 'noSeason' | 'noSlot') => (
      <SessionStrip strip={{ date: '2026-11-18', empty: kind, items: [] }} today="2026-11-18" />
    );
    await renderRouter(
      {
        index: () => (
          <>
            {empty('noSeason')}
            {empty('noSlot')}
          </>
        ),
      },
      { initialUrl: '/' },
    );
    expect(await screen.findAllByText(labels.strip.empty)).toHaveLength(1);
  });

  it('lecture en échec : frise masquée, erreur affichée, journal sans donnée (ABS-04)', async () => {
    mockDb = {
      ...db,
      query: async (sql, params) => {
        if (sql.includes('s.date >= ? AND s.date <= ?')) throw new Error('lecture');
        return db.query(sql, params);
      },
    };
    await open();
    expect(await screen.findByText(labels.common.loadFailed)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /, 17:30, Poussins, / })).toBeNull();
    expect(log).toHaveBeenCalledWith('STRIP_LOAD_FAILED', {});
  });
});

describe('Frise : textes (ticket 060)', () => {
  it('EX-38 Annulée et Non planifiée : les mots de l’historique ; date « Mer. 26 », « Lun. 01 »', () => {
    expect(st.cancelled).toBe(labels.history.closedStates.cancelled);
    expect(st.unscheduled).toBe(labels.history.closedStates.unscheduled);
    expect(labels.strip.day('Mer.', 26)).toBe('Mer. 26');
    expect(labels.strip.day('Lun.', 1)).toBe('Lun. 01');
  });

  it('EX-35 EX-09 (081c) pastille du moment : « En cours », « Plus tard », « Terminée »', () => {
    // « Plus tard » est volontairement plus court que le titre de la carte, « Plus tard
    // aujourd’hui » : la pastille montre déjà le jour.
    expect([st.live, st.later, st.ended]).toEqual(['En cours', 'Plus tard', 'Terminée']);
    expect(st.live).toBe(labels.home.moments.live);
    expect(st.ended).toBe(labels.home.moments.ended);
  });
});
