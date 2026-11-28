// Période des statistiques (EX-27) : saison, mois en cours, dates libres. Domaine pur : le jour
// est passé en paramètre (CONV-11) ; dates stockées `AAAA-MM-JJ` (RM-04), bornes comprises.
import { isIsoDate, parseDisplayDate, toDisplayDate } from '@/domain/formats';
import { InputError, type InputErrorCode, validateDate } from '@/domain/validation';

export type PeriodKind = 'season' | 'month' | 'custom';

/**
 * Période résolue : du `from` au `to`, compris. `seasonId` : séances de cette saison seulement
 * (« Saison », décision du porteur du 2026-11-27) ; `null` : toutes les saisons.
 */
export type StatsPeriod = { kind: PeriodKind; from: string; to: string; seasonId: number | null };

/** Choix de l'écran ; la saison et le mois se résolvent avec la saison active et le jour. */
export type PeriodChoice =
  | { kind: 'season' }
  | { kind: 'month' }
  | { kind: 'custom'; from: string; to: string };

export type ActiveSeason = { id: number; startDate: string; endDate: string };

/**
 * EX-27 « Saison » : séances de la saison active, de son début à aujourd'hui, borné à ses dates
 * (saison finie : jusqu'à sa fin ; saison à venir : son premier jour seul).
 */
export const seasonPeriod = (season: ActiveSeason, today: string): StatsPeriod => {
  validateDate(today);
  const { id, startDate, endDate } = season;
  const to = today < startDate ? startDate : today > endDate ? endDate : today;
  return { kind: 'season', from: startDate, to, seasonId: id };
};

/** EX-27 « Ce mois » : du 1er à aujourd'hui (aucune séance enregistrée n'est future). */
export const monthPeriod = (today: string): StatsPeriod => ({
  kind: 'month',
  from: `${validateDate(today).slice(0, 8)}01`,
  to: today,
  seasonId: null,
});

/** EX-27 « Dates… » : deux dates valides (RM-04), « du » au plus tard « au ». */
export const customPeriod = (from: string, to: string): StatsPeriod => {
  validateDate(from);
  validateDate(to);
  if (to < from) throw new InputError('END_BEFORE_START');
  return { kind: 'custom', from, to, seasonId: null };
};

/** EX-27 : code de saisie d'un choix (`DATE_INVALID`, `END_BEFORE_START`), `null` s'il est valide. */
export const choiceError = (choice: PeriodChoice | null): InputErrorCode | null => {
  if (choice?.kind !== 'custom') return null;
  try {
    customPeriod(choice.from, choice.to);
    return null;
  } catch (error) {
    if (error instanceof InputError) return error.code;
    throw error;
  }
};

/**
 * EX-27 : période par défaut, la saison active ; sans saison active (file du porteur, 2026-11-27),
 * « Ce mois », y compris si « Saison » est demandé.
 */
export const resolvePeriod = (
  choice: PeriodChoice | null,
  season: ActiveSeason | null,
  today: string,
): StatsPeriod => {
  if (choice?.kind === 'custom') return customPeriod(choice.from, choice.to);
  if (choice?.kind === 'month' || season === null) return monthPeriod(today);
  return seasonPeriod(season, today);
};

// Saisie de la période, commune à l'export CSV (EX-31) et au rapport PDF (EX-32), ticket 045.

/** Dates saisies dans « Du » et « Au » (JJ/MM/AAAA). */
export type Fields = { from: string; to: string };
/** Code d'erreur sous chaque champ (textes de `labels.errors`). */
export type DateErrors = { from?: InputErrorCode; to?: InputErrorCode };

/** Dates saisies (JJ/MM/AAAA) → choix libre, ou erreurs sous les champs (fin avant début : « Au »). */
export const checkFields = ({
  from,
  to,
}: Fields): { choice: PeriodChoice } | { errors: DateErrors } => {
  const start = parseDisplayDate(from);
  const end = parseDisplayDate(to);
  if (start === null || end === null) {
    return {
      errors: {
        from: start === null ? 'DATE_INVALID' : undefined,
        to: end === null ? 'DATE_INVALID' : undefined,
      },
    };
  }
  const choice: PeriodChoice = { kind: 'custom', from: start, to: end };
  const code = choiceError(choice);
  return code === null ? { choice } : { errors: { to: code } };
};

/**
 * Date reçue (AAAA-MM-JJ) → champ ; illisible : telle quelle, pour que l'erreur s'affiche. SEC-06 :
 * tout autre type (paramètre en double dans l'adresse : tableau) donne un champ vide, donc l'erreur.
 * La conversion d'affichage reste dans `formats.ts` ; ici, seulement le choix de la valeur du champ.
 */
export const received = (iso: unknown): string =>
  typeof iso !== 'string' ? '' : isIsoDate(iso) ? toDisplayDate(iso) : iso;

/**
 * Dates égales à la saison du jour (saison active résolue au jour `today`) : la saison est gardée
 * (`seasonId`), sinon dates libres. Ticket 046 : la saison et le jour sont ceux de la lecture, jamais
 * une saison gardée en mémoire par l'écran (périmée après minuit ou une modification de la saison).
 */
export const asSeason = (
  choice: PeriodChoice,
  season: ActiveSeason | null,
  today: string,
): PeriodChoice => {
  if (choice.kind !== 'custom' || season === null) return choice;
  const { from, to } = seasonPeriod(season, today);
  return from === choice.from && to === choice.to ? { kind: 'season' } : choice;
};
