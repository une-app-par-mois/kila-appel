// Podium d'un groupe (F-14, EX-37, ticket 069, zone sensible : calcul affiché). Domaine pur, sur
// les lignes « Par membre » déjà lues par `statsRepo.group` : aucune lecture en base, aucun journal
// (ABS-04). Plan validé par le porteur le 2026-12-02 (fiche 069, Q1 à Q5).
import {
  attendanceRate,
  formatRate,
  type Rate,
  ratePercent,
  type StatusCounts,
} from '@/domain/attendanceRate';
import { hasInvisible, hasVisible } from '@/domain/invisibleText';

/** Ligne d'un membre sur la période (forme de `MemberStatsRow`, sans dépendre de `data`). */
export type PodiumRow = {
  memberId: number;
  firstName: string;
  lastName: string;
  archived: boolean;
  counts: StatusCounts;
};

export type PodiumMember = {
  memberId: number;
  /** Nom affiché : « Prénom N. », ou nom complet si un autre membre du podium a le même (Q5). */
  name: string;
  /** Nom complet, pour le lecteur d'écran. */
  fullName: string;
};

export type PodiumStep = {
  /** Rangs qui se suivent : 1, 2, 3 (Q2). */
  rank: number;
  /** Pourcentage affiché commun à la marche (`ratePercent`, Q3). */
  percent: number;
  /** « 96 % », espace insécable (`formatRate`). */
  label: string;
  members: PodiumMember[];
};

/** EX-37 : 3 marches au plus. */
export const PODIUM_STEPS = 3;

const collator = new Intl.Collator('fr', { sensitivity: 'base' });

const ZWJ = 0x200d;
const isSkinTone = (c: number) => c >= 0x1f3fb && c <= 0x1f3ff;
const isRegionalIndicator = (c: number) => c >= 0x1f1e6 && c <= 0x1f1ff;
/** Émoji (plages d'`Extended_Pictographic`, en nombres : pas de `\p{…}`, non vérifié sur Hermes). */
const EMOJI: readonly (readonly [number, number])[] = [
  [0x00a9, 0x00a9],
  [0x00ae, 0x00ae],
  [0x203c, 0x203c],
  [0x2049, 0x2049],
  [0x2122, 0x2122],
  [0x2139, 0x2139],
  [0x2194, 0x21aa],
  [0x2300, 0x23ff],
  [0x2600, 0x27bf],
  [0x2b00, 0x2bff],
  [0x3030, 0x3030],
  [0x303d, 0x303d],
  [0x3297, 0x3299],
  [0x1f000, 0x1faff],
];
const isEmoji = (c: number) => EMOJI.some(([low, high]) => c >= low && c <= high);
const code = (char: string | undefined) => char?.codePointAt(0) ?? 0;
/** Marque combinante, U+200C, U+200D ou U+FE0F : ni visible seul, ni refusé, ni un espace. */
const attaches = (char: string) => !hasVisible(char) && !hasInvisible(char) && !/\s/.test(char);

/**
 * Q5 : premier caractère visible du nom, avec ce qui s'y attache : marques combinantes (accent
 * décomposé), U+200C, U+200D, U+FE0F, teinte de peau ; après U+200D, l'émoji suivant si le départ
 * est un émoji ; deux indicateurs régionaux (un drapeau). « Évrard » → « É », « Le Gall » → « L ».
 * Hors de portée (sans `Intl.Segmenter`) : hangul décomposé, conjoints devanagari.
 */
const initial = (lastName: string): string => {
  const chars = [...lastName];
  const start = chars.findIndex((char) => hasVisible(char));
  if (start < 0) return '';
  const first = code(chars[start]);
  let end = start + 1;
  if (isRegionalIndicator(first) && isRegionalIndicator(code(chars[end]))) end += 1;
  while (end < chars.length) {
    const char = chars[end] as string;
    if (code(char) === ZWJ && isEmoji(first) && isEmoji(code(chars[end + 1]))) end += 2;
    else if (attaches(char) || isSkinTone(code(char))) end += 1;
    else break;
  }
  return chars.slice(start, end).join('');
};

/** F-14, maquette « Statistiques d'un groupe » : prénom, initiale majuscule, un point (« Emma D. »). */
export const shortName = (firstName: string, lastName: string): string => {
  const letter = initial(lastName).toLocaleUpperCase('fr-FR');
  // Nom sans caractère visible (refusé à la saisie, SEC-06) : prénom seul, jamais « Ana . ».
  return letter === '' ? firstName.trim() : `${firstName.trim()} ${letter}.`;
};

/** Nom complet ; prénom seul si le nom n'a aucun caractère visible (comme `shortName`). */
const fullNameOf = ({ firstName, lastName }: PodiumRow) =>
  hasVisible(lastName) ? `${firstName.trim()} ${lastName.trim()}` : firstName.trim();

type Ranked = { row: PodiumRow; percent: number; rate: Rate };

/**
 * Q5 : clé des homonymes de nom court : même forme Unicode (« é » composé ou non), sans U+200C,
 * U+200D ni U+FE0F (retirés de la clé seulement, gardés à l'affichage).
 */
const shortKey = (row: PodiumRow) =>
  shortName(row.firstName, row.lastName)
    .normalize('NFC')
    .replace(/\u200c|\u200d|\ufe0f/g, '');

/**
 * EX-37, RM-01 : marches du podium d'un groupe sur la période.
 * - Classés : membres non archivés (Q1) qui ont un taux (RM-01 : ni « — », ni que des excusés).
 * - Homonymes de nom court parmi les classés : nom complet (Q5).
 * - Ex æquo : même pourcentage affiché (Q3) ; rangs qui se suivent, 1, 1, 2, 3 (Q2).
 * - Aucun seuil de séances (Q4). Membres d'une marche rangés par nom affiché, puis identifiant.
 */
export const podium = (rows: readonly PodiumRow[]): PodiumStep[] => {
  const ranked: Ranked[] = [];
  for (const row of rows) {
    const rate = attendanceRate(row.counts);
    if (row.archived || rate === null) continue;
    ranked.push({ row, percent: ratePercent(rate), rate });
  }
  const percents = [...new Set(ranked.map((r) => r.percent))]
    .sort((a, b) => b - a)
    .slice(0, PODIUM_STEPS);
  const onPodium = ranked.filter((r) => percents.includes(r.percent));
  // Q5 (changée après contradiction) : homonymes cherchés parmi tous les membres classables.
  const keyCount = new Map<string, number>();
  for (const { row } of ranked) {
    const key = shortKey(row);
    keyCount.set(key, (keyCount.get(key) ?? 0) + 1);
  }
  const member = ({ row }: Ranked): PodiumMember => ({
    memberId: row.memberId,
    name:
      (keyCount.get(shortKey(row)) ?? 0) > 1
        ? fullNameOf(row)
        : shortName(row.firstName, row.lastName),
    fullName: fullNameOf(row),
  });
  return percents.map((percent, index) => {
    const step = onPodium.filter((r) => r.percent === percent);
    const members = step
      .map(member)
      .sort((a, b) => collator.compare(a.name, b.name) || a.memberId - b.memberId);
    return { rank: index + 1, percent, label: formatRate(step[0]?.rate ?? null), members };
  });
};
