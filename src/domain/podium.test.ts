// F-14, EX-37 : classement du podium d'un groupe (ticket 069, zone sensible). Données fictives.
import { NBSP, type StatusCounts } from '@/domain/attendanceRate';
import { type PodiumRow, podium, shortName } from '@/domain/podium';

const c = (present: number, late: number, excused: number, absent: number): StatusCounts => ({
  present,
  late,
  excused,
  absent,
});

let nextId = 1;
const row = (
  firstName: string,
  lastName: string,
  counts: StatusCounts,
  archived = false,
): PodiumRow => ({ memberId: nextId++, firstName, lastName, archived, counts });

/** Marches en tableaux lisibles : [rang, pourcentage, noms affichés]. */
const steps = (rows: PodiumRow[]) =>
  podium(rows).map((s) => [s.rank, s.percent, s.members.map((m) => m.name)]);

describe('Podium d’un groupe (F-14, EX-37)', () => {
  it('EX-37 jeu de la maquette (100, 100, 96, 92, 64) : marches 1 (deux membres), 2, 3', () => {
    const rows = [
      row('Zoé', 'Blanc', c(25, 0, 0, 0)),
      row('Emma', 'Durand', c(24, 0, 0, 1)),
      row('Jules', 'Lefebvre', c(23, 0, 0, 2)),
      row('Léa', 'Michel', c(25, 0, 0, 0)),
      row('Hugo', 'Moreau', c(16, 0, 0, 9)),
    ];
    expect(steps(rows)).toEqual([
      [1, 100, ['Léa M.', 'Zoé B.']],
      [2, 96, ['Emma D.']],
      [3, 92, ['Jules L.']],
    ]);
    const [first] = podium(rows);
    expect(first?.label).toBe(`100${NBSP}%`);
    expect(first?.members.map((m) => m.fullName)).toEqual(['Léa Michel', 'Zoé Blanc']);
  });

  it('EX-37 RM-01 Retard compte comme Présent, Excusé n’entre pas dans le calcul', () => {
    const rows = [
      row('Ana', 'Lopez', c(2, 2, 0, 0)), // 4/4 = 100
      row('Bob', 'Petit', c(3, 0, 9, 1)), // 3/4 = 75, les excusés ne comptent pas
      row('Cléo', 'Roy', c(1, 0, 0, 1)), // 1/2 = 50
    ];
    expect(steps(rows)).toEqual([
      [1, 100, ['Ana L.']],
      [2, 75, ['Bob P.']],
      [3, 50, ['Cléo R.']],
    ]);
  });

  it('EX-37 RM-01 membre avec que des excusés ou sans séance : non classé', () => {
    const rows = [
      row('Ana', 'Lopez', c(1, 0, 0, 1)),
      row('Emma', 'Durand', c(0, 0, 2, 0)),
      row('Max', 'Bernard', c(0, 0, 0, 0)),
    ];
    expect(steps(rows)).toEqual([[1, 50, ['Ana L.']]]);
  });

  it('EX-37 1, 2 puis 3 taux différents : autant de marches, jamais plus de 3', () => {
    const a = row('Ana', 'Lopez', c(1, 0, 0, 0));
    const b = row('Bob', 'Petit', c(1, 0, 0, 1));
    const d = row('Cléo', 'Roy', c(0, 0, 0, 1));
    const e = row('Dan', 'Vidal', c(1, 0, 0, 3));
    expect(podium([a]).map((s) => s.rank)).toEqual([1]);
    expect(podium([a, b]).map((s) => s.rank)).toEqual([1, 2]);
    expect(podium([a, b, d]).map((s) => [s.rank, s.percent])).toEqual([
      [1, 100],
      [2, 50],
      [3, 0],
    ]);
    expect(podium([a, b, d, e]).map((s) => [s.rank, s.percent])).toEqual([
      [1, 100],
      [2, 50],
      [3, 25],
    ]);
  });

  it('EX-37 aucun membre ou aucun membre classé : aucune marche', () => {
    expect(podium([])).toEqual([]);
    expect(podium([row('Max', 'Bernard', c(0, 0, 3, 0))])).toEqual([]);
  });

  it('EX-37 un seul membre : une marche au rang 1', () => {
    expect(steps([row('Hugo', 'Moreau', c(6, 1, 1, 4))])).toEqual([[1, 64, ['Hugo M.']]]);
  });

  it('EX-37 20 membres à 100 % : une marche, 20 membres, puis les rangs suivants se suivent', () => {
    const full = Array.from({ length: 20 }, (_, i) =>
      row(`Prénom${String(i).padStart(2, '0')}`, 'Fictif', c(5, 0, 0, 0)),
    );
    const result = podium([...full, row('Bob', 'Petit', c(1, 0, 0, 1))]);
    expect(result.map((s) => [s.rank, s.percent, s.members.length])).toEqual([
      [1, 100, 20],
      [2, 50, 1],
    ]);
  });

  it('EX-37 ex æquo sur le pourcentage affiché : 199/200 et 299/300, « 99 % » au même rang', () => {
    const rows = [
      row('Ana', 'Lopez', c(199, 0, 0, 1)),
      row('Bob', 'Petit', c(299, 0, 0, 1)),
      row('Cléo', 'Roy', c(9, 0, 0, 1)),
    ];
    expect(steps(rows)).toEqual([
      [1, 99, ['Ana L.', 'Bob P.']],
      [2, 90, ['Cléo R.']],
    ]);
  });

  it('EX-37 Q1 membre archivé avec un taux : absent des marches', () => {
    const rows = [
      row('Jules', 'Lefebvre', c(12, 0, 0, 0), true),
      row('Hugo', 'Moreau', c(1, 0, 0, 1)),
    ];
    expect(steps(rows)).toEqual([[1, 50, ['Hugo M.']]]);
  });

  it('EX-37 rangs qui se suivent après des ex æquo (1, 1, 2, 3)', () => {
    const rows = [
      row('Ana', 'Lopez', c(4, 0, 0, 0)),
      row('Bob', 'Petit', c(4, 0, 0, 0)),
      row('Cléo', 'Roy', c(3, 0, 0, 1)),
      row('Dan', 'Vidal', c(1, 0, 0, 1)),
      row('Eve', 'Zola', c(1, 0, 0, 3)),
    ];
    expect(steps(rows).map(([rank]) => rank)).toEqual([1, 2, 3]);
    expect(podium(rows).flatMap((s) => s.members.map(() => s.rank))).toEqual([1, 1, 2, 3]);
  });

  it('EX-37 RM-03 jeu `statsSeed`, Poussins sur la saison : Léa M. et Zoé B. à 100 %, puis Hugo M.', () => {
    // Comptes recalculés à la main depuis les tableaux de `src/__fixtures__/statsSeed.ts` (les
    // mêmes que `statsRepo.test.ts`) : Zoé 13 P ; Hugo PPRPEPPPAAAA (7/11) ; Léa 7 P puis
    // Benjamins (RM-03, classée sur ses séances de Poussins) ; Jules archivé (11/12, exclu, Q1) ;
    // Emma que des excusés (non classée).
    const rows = [
      row('Zoé', 'Blanc', c(13, 0, 0, 0)),
      row('Emma', 'Durand', c(0, 0, 2, 0)),
      row('Jules', 'Lefebvre', c(11, 0, 0, 1), true),
      row('Léa', 'Michel', c(7, 0, 0, 0)),
      row('Hugo', 'Moreau', c(6, 1, 1, 4)),
    ];
    expect(steps(rows)).toEqual([
      [1, 100, ['Léa M.', 'Zoé B.']],
      [2, 64, ['Hugo M.']],
    ]);
  });

  it('F-14 nom court : prénom, initiale du nom suivie d’un point', () => {
    expect(shortName('Emma', 'Durand')).toBe('Emma D.');
    expect(shortName('Inès', 'Évrard')).toBe('Inès É.');
    expect(shortName('Inès', 'Évrard')).toBe('Inès É.');
    expect(shortName('Yann', 'Le Gall')).toBe('Yann L.');
    expect(shortName('Jean-Pierre', 'Martin')).toBe('Jean-Pierre M.');
    expect(shortName('Marie Anne', 'Petit')).toBe('Marie Anne P.');
    expect(shortName('Noa', '  Roy')).toBe('Noa R.');
    expect(shortName('Noa', ' \u0301 ')).toBe('Noa');
    expect(shortName('Ali', '\u{1F44B}\u{1F3FD}Bey')).toBe('Ali \u{1F44B}\u{1F3FD}.');
    expect(shortName('Ali', '\u{1F469}\u200D\u{1F52C}Bey')).toBe('Ali \u{1F469}\u200D\u{1F52C}.');
    expect(shortName('Ali', '\u2764\uFE0FBey')).toBe('Ali \u2764\uFE0F.');
    expect(shortName('  Noa ', 'Roy')).toBe('Noa R.');
  });

  it('F-14 initiale en majuscule (fr-FR) : « Emma de Villiers » → « Emma D. »', () => {
    expect(shortName('Emma', 'de Villiers')).toBe('Emma D.');
    expect(shortName('Inès', 'évrard')).toBe('Inès É.');
    expect(shortName('Inès', 'e\u0301vrard')).toBe('Inès E\u0301.');
  });

  it('F-14 initiale : U+200D ne prend le caractère suivant qu’après un émoji, jamais un espace ni un invisible', () => {
    expect(shortName('Ali', 'B\u200Dey')).toBe('Ali B\u200D.');
    expect(shortName('Ali', '\u{1F469}\u200D Bey')).toBe('Ali \u{1F469}\u200D.');
    expect(shortName('Ali', '\u{1F469}\u200D\u200DBey')).toBe('Ali \u{1F469}\u200D\u200D.');
  });

  it('F-14 initiale : deux indicateurs régionaux forment un drapeau', () => {
    expect(shortName('Ali', '\u{1F1EB}\u{1F1F7}\u{1F1EA}\u{1F1F8}Bey')).toBe(
      'Ali \u{1F1EB}\u{1F1F7}.',
    );
    expect(shortName('Ali', '\u{1F1EB}Bey')).toBe('Ali \u{1F1EB}.');
  });

  it('F-14 Q5 deux membres du podium au même nom court : nom complet pour les deux', () => {
    const rows = [
      row('Emma', 'Durand', c(4, 0, 0, 0)),
      row('Emma', 'Dupont', c(3, 0, 0, 1)),
      row('Léa', 'Michel', c(4, 0, 0, 0)),
    ];
    expect(steps(rows)).toEqual([
      [1, 100, ['Emma Durand', 'Léa M.']],
      [2, 75, ['Emma Dupont']],
    ]);
  });

  it('F-14 Q5 même nom court sous deux formes Unicode (é composé et décomposé) : doublon', () => {
    const rows = [row('Zoé', 'Blanc', c(4, 0, 0, 0)), row('Zoé', 'Brun', c(4, 0, 0, 0))];
    expect(steps(rows)).toEqual([[1, 100, ['Zoé Blanc', 'Zoé Brun']]]);
  });

  it('F-14 Q5 homonyme hors du podium : nom complet sur le podium', () => {
    const rows = [
      row('Emma', 'Durand', c(4, 0, 0, 0)),
      row('Ana', 'Lopez', c(3, 0, 0, 1)),
      row('Bob', 'Petit', c(2, 0, 0, 2)),
      row('Emma', 'Dupont', c(1, 0, 0, 3)),
    ];
    expect(steps(rows).map(([, , names]) => names)).toEqual([
      ['Emma Durand'],
      ['Ana L.'],
      ['Bob P.'],
    ]);
  });

  it('F-14 Q5 homonyme archivé ou sans taux : ne compte pas, nom court gardé', () => {
    const rows = [
      row('Emma', 'Durand', c(4, 0, 0, 0)),
      row('Emma', 'Dupont', c(4, 0, 0, 0), true),
      row('Emma', 'Dubois', c(0, 0, 3, 0)),
    ];
    expect(steps(rows)).toEqual([[1, 100, ['Emma D.']]]);
  });

  it('F-14 Q5 U+200C, U+200D et U+FE0F ignorés pour les homonymes, gardés à l’affichage', () => {
    const rows = [row('Emma\u200C', 'Durand', c(4, 0, 0, 0)), row('Emma', 'Dupont', c(3, 0, 0, 1))];
    expect(steps(rows)).toEqual([
      [1, 100, ['Emma\u200C Durand']],
      [2, 75, ['Emma Dupont']],
    ]);
  });

  it('F-14 Q5 nom complet sans espace parasite quand le nom n’a rien de visible', () => {
    const [first] = podium([row('Noa', ' \u0301 ', c(1, 0, 0, 0))]);
    expect(first?.members.map((m) => [m.name, m.fullName])).toEqual([['Noa', 'Noa']]);
  });

  it('F-14 membres d’une marche rangés par nom affiché, puis par identifiant', () => {
    const later = row('Emma', 'Durand', c(1, 0, 0, 0));
    const earlier = { ...later, memberId: later.memberId - 1000 };
    const rows = [
      row('Zoé', 'Blanc', c(1, 0, 0, 0)),
      row('élodie', 'Roy', c(1, 0, 0, 0)),
      row('Adam', 'Zola', c(1, 0, 0, 0)),
      later,
      earlier,
    ];
    const [first] = podium(rows);
    expect(first?.members.map((m) => m.name)).toEqual([
      'Adam Z.',
      'élodie R.',
      'Emma Durand',
      'Emma Durand',
      'Zoé B.',
    ]);
    const ids = first?.members.filter((m) => m.name === 'Emma Durand').map((m) => m.memberId);
    expect(ids).toEqual([earlier.memberId, later.memberId]);
  });

  it('EX-37 NF-08 500 membres classés en mémoire, sans lecture en base', () => {
    const rows = Array.from({ length: 500 }, (_, i) =>
      row(`Prénom${i}`, `Nom${i}`, c(i % 50, 0, 0, 50 - (i % 50))),
    );
    const result = podium(rows);
    expect(result.map((s) => [s.rank, s.percent, s.members.length])).toEqual([
      [1, 98, 10],
      [2, 96, 10],
      [3, 94, 10],
    ]);
  });

  it('EX-37 RM-01 compte invalide : erreur sans nom (ABS-04)', () => {
    const bad = row('Ana', 'Lopez', c(-1, 0, 0, 0));
    expect(() => podium([bad])).toThrow(/^Compte de présences invalide \(RM-01\)$/);
  });
});
