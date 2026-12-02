// Podium de l'écran « Statistiques d'un groupe » (ticket 070, F-14, EX-37, NF-05, NF-06), sur une
// vraie base node:sqlite et le jeu fictif du 023 (`statsSeed.ts`). Horloge figée au vendredi
// 27/11/2026 10:00. Marches calculées par `podium` (ticket 069) : l'écran ne recalcule rien.
import { render, screen, within } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';
import { POUSSINS_DATES, type StatsSeeded, statsSeed } from '@/__fixtures__/statsSeed';
import StatsGroup from '@/app/stats/groupes/[id]';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { NBSP } from '@/domain/attendanceRate';
import type { PodiumStep } from '@/domain/podium';
import * as podiumModule from '@/domain/podium';
import { Podium } from '@/ui/Podium';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));

const p = labels.stats.podium;
const pct = (n: number) => `${n}${NBSP}%`;
const open = (groupId: number, query = 'periode=saison') =>
  renderRouter(
    { 'stats/groupes/[id]': StatsGroup },
    { initialUrl: `/stats/groupes/${groupId}?${query}` },
  );
/** Marches dans l'ordre de l'arbre (celui du lecteur d'écran). */
const steps = () => screen.getAllByTestId('podium-step', { includeHiddenElements: true });
const labelOf = (node: { props: { accessibilityLabel?: string } }) => node.props.accessibilityLabel;

describe('Podium d’un groupe (ticket 070, F-14, EX-37)', () => {
  let db: Db;
  let seeded: StatsSeeded;
  let logs: jest.SpyInstance[];
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    seeded = await statsSeed(db);
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 10, 0) });
    logs = (['log', 'warn', 'error', 'info', 'debug'] as const).map((m) =>
      jest.spyOn(console, m).mockImplementation(() => undefined),
    );
  });
  afterEach(async () => {
    // ABS-04 : aucun nom, ni court ni complet, dans un journal.
    const written = JSON.stringify(logs.flatMap((spy) => spy.mock.calls));
    for (const name of ['Zoé', 'Léa', 'Hugo', 'Blanc', 'Michel', 'Moreau', 'Paul', 'Roux']) {
      expect(written).not.toContain(name);
    }
    for (const spy of logs) spy.mockRestore();
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  it('F-14 EX-37 saison : Poussins, Léa M. · Zoé B. à 100 %, Hugo M. à 64 %, 3e marche vide', async () => {
    await open(seeded.groups.poussins);
    expect(await screen.findByRole('header', { name: p.title })).toBeTruthy();
    const [first, second, third] = steps();
    expect(within(first as never).getByText('1')).toBeTruthy();
    expect(within(first as never).getByText('Léa M. · Zoé B.')).toBeTruthy();
    expect(within(first as never).getByText(pct(100))).toBeTruthy();
    expect(within(second as never).getByText('Hugo M.')).toBeTruthy();
    expect(within(second as never).getByText(pct(64))).toBeTruthy();
    // Q8 : 3 marches toujours ; la vide n'a pas de texte.
    expect(within(third as never).queryByText(/./, { includeHiddenElements: true })).toBeNull();
    // Q10 : un rang à deux membres, la mention est là.
    expect(screen.getByText(p.tied)).toBeTruthy();
    // Section « Podium » au-dessus de « Par membre » ; Emma (que des excusés), Jules (archivé) absents.
    const headers = screen.getAllByRole('header').map((h) => h.props.children);
    expect(headers.indexOf(p.title)).toBeLessThan(
      headers.indexOf(labels.stats.groupScreen.byMember),
    );
    expect(screen.queryByText(/Emma D\.|Jules L\./)).toBeNull();
  });

  it('F-14 NF-06 lecteur d’écran : une annonce par marche, lue 1, 2, 3, noms complets ; vide ignorée', async () => {
    await open(seeded.groups.poussins);
    await screen.findByRole('header', { name: p.title });
    const [first, second, third] = steps();
    expect(labelOf(first as never)).toBe(p.step(1, 'Léa Michel, Zoé Blanc', pct(100)));
    expect(labelOf(first as never)).toBe(`Rang 1, Léa Michel, Zoé Blanc, ${pct(100)}`);
    expect(labelOf(second as never)).toBe(`Rang 2, Hugo Moreau, ${pct(64)}`);
    expect((first as never as { props: { accessible: boolean } }).props.accessible).toBe(true);
    expect(third?.props.accessible).toBe(false);
    expect(third?.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(third?.props.accessibilityElementsHidden).toBe(true);
    // Aucun appui sur une marche (Q12).
    expect(first?.props.onPress).toBeUndefined();
    expect(first?.props.accessibilityRole).toBeUndefined();
  });

  it('F-14 « Ce mois » : Zoé B. 1re, Hugo M. 2e à 0 %, pas d’ex æquo donc pas de mention', async () => {
    await open(seeded.groups.poussins, 'periode=mois');
    await screen.findByRole('header', { name: p.title });
    const [first, second] = steps();
    expect(within(first as never).getByText('Zoé B.')).toBeTruthy();
    expect(within(second as never).getByText('Hugo M.')).toBeTruthy();
    expect(within(second as never).getByText(pct(0))).toBeTruthy();
    expect(screen.queryByText(p.tied)).toBeNull();
  });

  it('F-14 dates libres, groupe archivé : podium de l’historique (Zoé B. 100 %, Paul R. 0 %)', async () => {
    await open(seeded.groups.anciens, 'du=2026-03-01&au=2026-03-31');
    await screen.findByRole('header', { name: p.title });
    const [first, second] = steps();
    expect(within(first as never).getByText('Zoé B.')).toBeTruthy();
    expect(within(second as never).getByText('Paul R.')).toBeTruthy();
  });

  it('F-14 Q9 aucun membre classé : section « Podium » absente (sans séance ; que des excusés)', async () => {
    await open(seeded.groups.adultes);
    expect(await screen.findByText(labels.stats.groupScreen.noMember)).toBeTruthy();
    expect(screen.queryByText(p.title)).toBeNull();
    expect(screen.queryByTestId('podium-step')).toBeNull();
    screen.unmount();
    // Poussins sans autre présence que celles d'Emma, que des excusés : personne n'est classé.
    await db.execute('DELETE FROM attendances WHERE member_id <> ?', [seeded.members.emma]);
    await open(seeded.groups.poussins);
    expect(await screen.findByText(/Triés par nom/)).toBeTruthy();
    expect(screen.queryByText(p.title)).toBeNull();
  });

  it('F-14 Q7 beaucoup d’ex æquo : 3 noms puis « + N », le lecteur d’écran lit tous les noms', async () => {
    const last = POUSSINS_DATES.length - 1;
    const session = (
      await db.query<{ id: number }>('SELECT id FROM sessions WHERE date = ?', [
        POUSSINS_DATES[last] ?? '',
      ])
    )[0]?.id;
    for (const [first, lastName] of [
      ['Alice', 'Aubert'],
      ['Bruno', 'Bonnet'],
      ['Chloé', 'Caron'],
    ]) {
      const id = (
        await db.execute('INSERT INTO members (last_name, first_name) VALUES (?, ?)', [
          lastName ?? '',
          first ?? '',
        ])
      ).lastInsertRowId;
      await db.execute(
        "INSERT INTO enrollments (member_id, group_id, start_date) VALUES (?, ?, '2026-11-20')",
        [id, seeded.groups.poussins],
      );
      await db.execute(
        "INSERT INTO attendances (session_id, member_id, status) VALUES (?, ?, 'present')",
        [session ?? 0, id],
      );
    }
    await open(seeded.groups.poussins);
    await screen.findByRole('header', { name: p.title });
    const [first] = steps();
    // « + N » hors des 2 lignes des noms : jamais coupé par les points de suspension.
    const names = within(first as never).getByText('Alice A. · Bruno B. · Chloé C.');
    expect(names.props.numberOfLines).toBe(2);
    expect(within(first as never).getByText(p.more(2)).props.numberOfLines).toBeUndefined();
    expect(labelOf(first as never)).toBe(
      `Rang 1, Alice Aubert, Bruno Bonnet, Chloé Caron, Léa Michel, Zoé Blanc, ${pct(100)}`,
    );
  });

  it('F-14 ABS-04 erreur du calcul : écran sans podium, « Par membre » intact, journal sans nom', async () => {
    const spy = jest.spyOn(podiumModule, 'podium').mockImplementation(() => {
      throw new Error('Zoé Blanc');
    });
    await open(seeded.groups.poussins);
    expect(await screen.findByText('Triés par nom ; 5 membres.')).toBeTruthy();
    expect(screen.queryByText(p.title)).toBeNull();
    expect(logs[0]).toHaveBeenCalledWith('[kila]', 'PODIUM_FAILED', {
      groupId: seeded.groups.poussins,
    });
    spy.mockRestore();
  });
});

describe('Marches du podium (ticket 070, F-14, NF-05)', () => {
  const step = (rank: number, names: string[], percent: number): PodiumStep => ({
    rank,
    percent,
    label: pct(percent),
    members: names.map((name, i) => ({ memberId: rank * 10 + i, name, fullName: `${name}x` })),
  });

  it('F-14 ordre visuel 2, 1, 3 : les marches 1 et 2 dans une rangée inversée, puis la 3', async () => {
    await render(
      <Podium
        steps={[step(1, ['Ana B.'], 90), step(2, ['Tom C.'], 80), step(3, ['Eva D.'], 70)]}
      />,
    );
    const pair = screen.getByTestId('podium-pair');
    expect(StyleSheet.flatten(pair.props.style)).toMatchObject({ flexDirection: 'row-reverse' });
    const inPair = within(pair).getAllByTestId('podium-step');
    expect(inPair.map((s) => s.props.accessibilityLabel)).toEqual([
      p.step(1, 'Ana B.x', pct(90)),
      p.step(2, 'Tom C.x', pct(80)),
    ]);
    expect(labelOf(screen.getAllByTestId('podium-step')[2] as never)).toBe(
      p.step(3, 'Eva D.x', pct(70)),
    );
  });

  it('F-14 NF-05 hauteurs 120, 96, 80 en minimum ; rang Plex Mono 20 Encre ; noms sur 2 lignes', async () => {
    await render(
      <Podium
        steps={[step(1, ['Ana B.'], 90), step(2, ['Tom C.'], 80), step(3, ['Eva D.'], 70)]}
      />,
    );
    const [first, second, third] = screen.getAllByTestId('podium-step', {
      includeHiddenElements: true,
    });
    expect(StyleSheet.flatten(first?.props.style)).toMatchObject({ minHeight: 120 });
    expect(StyleSheet.flatten(second?.props.style)).toMatchObject({ minHeight: 96 });
    expect(StyleSheet.flatten(third?.props.style)).toMatchObject({
      minHeight: 80,
      backgroundColor: theme.colors.quadrillage,
    });
    expect(StyleSheet.flatten(first?.props.style).height).toBeUndefined();
    expect(within(first as never).getByText('1')).toHaveStyle({
      fontFamily: theme.fonts.digits,
      fontSize: 20,
      color: theme.colors.encre,
    });
    expect(within(first as never).getByText('Ana B.').props.numberOfLines).toBe(2);
    expect(within(first as never).getByText(pct(90))).toHaveStyle({
      fontFamily: theme.fonts.digits,
    });
  });
});
