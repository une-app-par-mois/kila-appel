// Frise de l'accueil (F-12, EX-35, ticket 060) : lecture seule. Créneaux de la saison active qui ont
// un groupe actif (mêmes filtres que la carte « Maintenant » et les appels manquants), et séances de
// la saison dans la période de la frise, appels sans créneau compris (EX-39), avec leur identifiant
// et leur nom (`sessionName`, Q17, ticket 066a). NF-08 : seules les séances des 35 jours sont lues.
// Requêtes paramétrées (SEC-05). Les états sont calculés par le domaine (`stripItems`).
import type { Db } from '@/data/db';
import { groupsRepo } from '@/data/groupsRepo';
import { seasonsRepo } from '@/data/seasonsRepo';
import { SLOT_NAME, withGroups } from '@/data/sessionNames';
import { slotsRepo } from '@/data/slotsRepo';
import type { IsoDate, LocalNow } from '@/domain/occurrences';
import { sessionName, slotSessionName } from '@/domain/sessionNames';
import {
  type StripItem,
  type StripSession,
  type StripSlot,
  stripItems,
  stripRange,
} from '@/domain/strip';

/**
 * `date` : jour du calcul (centrage au changement de jour) ; `empty` : aucune saison active ou aucun
 * créneau, sinon `null`.
 */
export type Strip = { date: IsoDate; empty: 'noSeason' | 'noSlot' | null; items: StripItem[] };

type Row = Omit<StripSession, 'label'>;

/** Séances de la saison entre deux dates incluses ; nom : celui de l'historique (`sessionName`). */
const stripSessions = async (
  db: Db,
  seasonId: number,
  from: IsoDate,
  to: IsoDate,
): Promise<StripSession[]> => {
  const rows = await db.query<Row & { slotName: string | null }>(
    `SELECT s.id, s.slot_id AS slotId, s.date, s.start_time AS startTime, s.state, ${SLOT_NAME}
     FROM sessions s WHERE s.season_id = ? AND s.date >= ? AND s.date <= ?`,
    [seasonId, from, to],
  );
  return (await withGroups(db, rows)).map(({ row, slotName, groups }) => ({
    ...row,
    // Enregistrée : tous ses groupes ; sinon ses groupes actifs, sinon tous (comme l'historique).
    label: sessionName({ slotName, groups, closed: row.state !== 'recorded' }),
  }));
};

/** F-12 : pastilles de la frise à cet instant. */
export const loadStrip = async (db: Db, now: LocalNow): Promise<Strip> => {
  const season = await seasonsRepo(db).getActive();
  if (!season) return { date: now.date, empty: 'noSeason', items: [] };
  const slots = await slotsRepo(db).listBySeason(season.id);
  if (slots.length === 0) return { date: now.date, empty: 'noSlot', items: [] };
  const active = new Set((await groupsRepo(db).listBySeason(season.id)).map((g) => g.id));
  // Nom d'une occurrence (EX-09, 066a) : la règle de `slotSessionName` (072c), sur ses groupes actifs.
  const usable = slots.flatMap((slot): StripSlot[] => {
    const groups = slot.groups.filter((g) => active.has(g.id));
    // Garde défensive (073) : nom écrit hors des règles de l'appli (SEC-06 le refuse à la saisie et
    // à la restauration), libellé vide après trim : pas de pastille sans nom.
    const label = slotSessionName(slot.name, groups);
    return groups.length > 0 && label.trim() ? [{ ...slot, label }] : [];
  });
  const range = stripRange(season, now.date);
  const sessions = range ? await stripSessions(db, season.id, range.from, range.to) : [];
  return {
    date: now.date,
    empty: null,
    items: stripItems({ slots: usable, season, sessions, now }),
  };
};
