// Podium de l'écran « Statistiques d'un groupe » (ticket 070, F-14, EX-37, NF-05, NF-06), sur une
// vraie base node:sqlite et le jeu fictif du 023 (`statsSeed.ts`). Horloge figée au vendredi
// 27/11/2026 10:00. Marches calculées par `podium` (ticket 069) : l'écran ne recalcule rien.
import { fireEvent, render, screen, within } from '@testing-library/react-native';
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
const hidden = { includeHiddenElements: true } as const;
/** Marche d'un rang (1, 2 ou 3), cachée au lecteur d'écran. */
const step = (rank: number) => screen.getByTestId(`podium-step-${rank}`, hidden);
const inStep = (rank: number) => within(step(rank));
/** Annonce unique du podium (NF-06). */
const podiumLabel = () => screen.getByTestId('podium').props.accessibilityLabel as string;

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

  it('F-14 EX-37 saison : Poussins, Léa M. et Zoé B. à 100 %, Hugo M. à 64 %, 3e marche vide', async () => {
    await open(seeded.groups.poussins);
    expect(await screen.findByRole('header', { name: p.title })).toBeTruthy();
    expect(inStep(1).getByText('1', hidden)).toBeTruthy();
    // Un nom court par ligne (changée après contradiction).
    expect(inStep(1).getByText('Léa M.', hidden)).toBeTruthy();
    expect(inStep(1).getByText('Zoé B.', hidden)).toBeTruthy();
    expect(inStep(1).getByText(pct(100), hidden)).toBeTruthy();
    expect(inStep(2).getByText('Hugo M.', hidden)).toBeTruthy();
    expect(inStep(2).getByText(pct(64), hidden)).toBeTruthy();
    // Q8 : 3 marches toujours ; la vide n'a pas de texte.
    expect(inStep(3).queryByText(/./, hidden)).toBeNull();
    // Q10 : un rang à deux membres, la mention est là.
    expect(screen.getByText(p.tied, hidden)).toBeTruthy();
    // Section « Podium » au-dessus de « Par membre » ; Emma (que des excusés), Jules (archivé) absents.
    const headers = screen.getAllByRole('header').map((h) => h.props.children);
    expect(headers.indexOf(p.title)).toBeLessThan(
      headers.indexOf(labels.stats.groupScreen.byMember),
    );
    expect(screen.queryByText(/Emma D\.|Jules L\./, hidden)).toBeNull();
  });

  it('F-14 NF-06 lecteur d’écran : une seule annonce, rangs 1, 2, 3, vide omise, mention à la fin', async () => {
    await open(seeded.groups.poussins);
    await screen.findByRole('header', { name: p.title });
    const podium = screen.getByTestId('podium');
    expect(podium.props.accessible).toBe(true);
    expect(podiumLabel()).toBe(
      `Rang 1, Léa Michel, Zoé Blanc, ${pct(100)} ; Rang 2, Hugo Moreau, ${pct(64)} ; ${p.tied}`,
    );
    // Marches cachées au lecteur d'écran ; aucun appui (Q12).
    for (const rank of [1, 2, 3]) {
      expect(step(rank).props.importantForAccessibility).toBe('no-hide-descendants');
      expect(step(rank).props.accessibilityElementsHidden).toBe(true);
      expect(step(rank).props.onPress).toBeUndefined();
    }
    expect(podium.props.onPress).toBeUndefined();
    expect(podium.props.accessibilityRole).toBeUndefined();
  });

  it('F-14 « Ce mois » : Zoé B. 1re, Hugo M. 2e à 0 %, pas d’ex æquo donc pas de mention', async () => {
    await open(seeded.groups.poussins, 'periode=mois');
    await screen.findByRole('header', { name: p.title });
    expect(inStep(1).getByText('Zoé B.', hidden)).toBeTruthy();
    expect(inStep(2).getByText('Hugo M.', hidden)).toBeTruthy();
    expect(inStep(2).getByText(pct(0), hidden)).toBeTruthy();
    expect(screen.queryByText(p.tied, hidden)).toBeNull();
    expect(podiumLabel()).toBe(`Rang 1, Zoé Blanc, ${pct(100)} ; Rang 2, Hugo Moreau, ${pct(0)}`);
  });

  it('F-14 dates libres, groupe archivé : podium de l’historique (Zoé B. 100 %, Paul R. 0 %)', async () => {
    await open(seeded.groups.anciens, 'du=2026-03-01&au=2026-03-31');
    await screen.findByRole('header', { name: p.title });
    expect(inStep(1).getByText('Zoé B.', hidden)).toBeTruthy();
    expect(inStep(2).getByText('Paul R.', hidden)).toBeTruthy();
  });

  it('F-14 Q9 aucun membre classé : section « Podium » absente (sans séance ; que des excusés)', async () => {
    await open(seeded.groups.adultes);
    expect(await screen.findByText(labels.stats.groupScreen.noMember)).toBeTruthy();
    expect(screen.queryByText(p.title)).toBeNull();
    expect(screen.queryByTestId('podium', hidden)).toBeNull();
    screen.unmount();
    // Poussins sans autre présence que celles d'Emma, que des excusés : personne n'est classé.
    await db.execute('DELETE FROM attendances WHERE member_id <> ?', [seeded.members.emma]);
    await open(seeded.groups.poussins);
    expect(await screen.findByText(/Triés par nom/)).toBeTruthy();
    expect(screen.queryByText(p.title)).toBeNull();
  });

  it('F-14 Q7 beaucoup d’ex æquo : 3 noms puis « + N », le lecteur d’écran lit tous les noms', async () => {
    const session = (
      await db.query<{ id: number }>('SELECT id FROM sessions WHERE date = ?', [
        POUSSINS_DATES[POUSSINS_DATES.length - 1] ?? '',
      ])
    )[0]?.id;
    for (const [first, last] of [
      ['Alice', 'Aubert'],
      ['Bruno', 'Bonnet'],
      ['Chloé', 'Caron'],
    ]) {
      const id = (
        await db.execute('INSERT INTO members (last_name, first_name) VALUES (?, ?)', [
          last ?? '',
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
    // 3 noms courts, un par ligne, puis « + 2 » ; aucun texte coupé (pas de `numberOfLines`).
    const texts = inStep(1).getAllByText(/./, hidden);
    expect(texts.map((t) => t.props.children)).toEqual([
      '1',
      'Alice A.',
      'Bruno B.',
      'Chloé C.',
      p.more(2),
      pct(100),
    ]);
    for (const text of texts) expect(text.props.numberOfLines).toBeUndefined();
    expect(
      podiumLabel().startsWith(
        `Rang 1, Alice Aubert, Bruno Bonnet, Chloé Caron, Léa Michel, Zoé Blanc, ${pct(100)} ;`,
      ),
    ).toBe(true);
  });

  it('F-14 ABS-04 erreur du calcul : écran sans podium, « Par membre » intact, journal sans nom', async () => {
    const spy = jest.spyOn(podiumModule, 'podium').mockImplementation(() => {
      throw new Error('Zoé Blanc');
    });
    await open(seeded.groups.poussins);
    expect(await screen.findByText('Triés par nom ; 5 membres.')).toBeTruthy();
    expect(screen.queryByText(p.title)).toBeNull();
    // Journal écrit une fois, par un effet après le rendu, avec l'identifiant du groupe seul.
    const failed = logs[0]?.mock.calls.filter((call) => call[1] === 'PODIUM_FAILED');
    expect(failed).toEqual([['[kila]', 'PODIUM_FAILED', { groupId: seeded.groups.poussins }]]);
    spy.mockRestore();
  });
});

describe('Marches du podium (ticket 070, F-14, NF-05)', () => {
  const make = (rank: number, names: string[], percent: number): PodiumStep => ({
    rank,
    percent,
    label: pct(percent),
    members: names.map((name, i) => ({ memberId: rank * 10 + i, name, fullName: `${name}x` })),
  });
  const full = [make(1, ['Ana B.'], 90), make(2, ['Tom C.'], 80), make(3, ['Eva D.'], 70)];
  const heights = () => [1, 2, 3].map((rank) => StyleSheet.flatten(step(rank).props.style).height);
  const layout = (rank: number, height: number) =>
    fireEvent(screen.getByTestId(`podium-content-${rank}`, hidden), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 100, height } },
    });

  it('F-14 ordre visuel 2, 1, 3 dans l’arbre, même rangée, même largeur (`flex: 1`)', async () => {
    await render(<Podium steps={full} />);
    const all = screen.getAllByTestId(/^podium-step-/, hidden);
    expect(all.map((s) => s.props.testID)).toEqual([
      'podium-step-2',
      'podium-step-1',
      'podium-step-3',
    ]);
    const row = all[0]?.parent;
    for (const s of all) {
      expect(StyleSheet.flatten(s.props.style)).toMatchObject({ flex: 1 });
      expect(s.parent).toBe(row);
    }
    expect(StyleSheet.flatten(row?.props.style)).toMatchObject({ flexDirection: 'row' });
  });

  it('F-14 NF-05 hauteurs : 120, 96, 80 au départ, puis max(contenu, 80) + 40, + 16, + 0', async () => {
    await render(<Podium steps={full} />);
    expect(heights()).toEqual([120, 96, 80]);
    await layout(1, 150);
    expect(heights()).toEqual([190, 166, 150]);
    // Marche 3 au contenu le plus haut (grande taille de texte) : la 1 reste la plus haute.
    await layout(3, 200);
    expect(heights()).toEqual([240, 216, 200]);
    expect(StyleSheet.flatten(step(3).props.style)).toMatchObject({
      backgroundColor: theme.colors.quadrillage,
    });
  });

  it('F-14 maquette `.marche .mono` : rang et taux en Plex Mono 20, Encre', async () => {
    await render(<Podium steps={full} />);
    const mono = { fontFamily: theme.fonts.digits, fontSize: 20, color: theme.colors.encre };
    expect(inStep(1).getByText('1', hidden)).toHaveStyle(mono);
    expect(inStep(1).getByText(pct(90), hidden)).toHaveStyle(mono);
  });
});
