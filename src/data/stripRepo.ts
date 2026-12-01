// Frise de l'accueil (F-12, EX-35, ticket 060) : lecture seule. Créneaux de la saison active qui ont
// un groupe actif (mêmes filtres que la carte « Maintenant » et les appels manquants), et séances de
// la saison dans la période de la frise, appels sans créneau compris (EX-39), avec leur identifiant
// et leurs groupes (Q17). NF-08 : seules les séances des 35 jours sont lues. Requêtes paramétrées
// (SEC-05). Les états sont calculés par le domaine (`stripItems`).
import { joinFr } from '@/config/libelles/outils';
import type { Db } from '@/data/db';
import { groupsRepo } from '@/data/groupsRepo';
import { seasonsRepo } from '@/data/seasonsRepo';
import { closedName, withGroups } from '@/data/sessionsRepo';
import { slotsRepo } from '@/data/slotsRepo';
import { sortGroups } from '@/domain/attendance';
import type { IsoDate, LocalNow } from '@/domain/occurrences';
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

/** Séances de la saison entre deux dates incluses ; nom : groupes de la séance (Q17). */
const stripSessions = async (
  db: Db,
  seasonId: number,
  from: IsoDate,
  to: IsoDate,
): Promise<StripSession[]> => {
  const rows = await db.query<Row>(
    `SELECT s.id, s.slot_id AS slotId, s.date, s.start_time AS startTime, s.state
     FROM sessions s WHERE s.season_id = ? AND s.date >= ? AND s.date <= ?`,
    [seasonId, from, to],
  );
  return (await withGroups(db, rows)).map(({ row, groups }) => ({
    ...row,
    // Enregistrée : tous ses groupes ; fermée : ses groupes actifs, sinon tous (comme l'historique).
    label:
      row.state === 'recorded'
        ? groups.length > 0
          ? joinFr(groups.map((g) => g.name))
          : null
        : closedName(groups),
  }));
};

/** F-12 : pastilles de la frise à cet instant. */
export const loadStrip = async (db: Db, now: LocalNow): Promise<Strip> => {
  const season = await seasonsRepo(db).getActive();
  if (!season) return { date: now.date, empty: 'noSeason', items: [] };
  const slots = await slotsRepo(db).listBySeason(season.id);
  if (slots.length === 0) return { date: now.date, empty: 'noSlot', items: [] };
  const active = new Set((await groupsRepo(db).listBySeason(season.id)).map((g) => g.id));
  // Nom d'une occurrence : groupes actifs du créneau, dans l'ordre des sections de l'appel.
  const usable = slots.flatMap((slot): StripSlot[] => {
    const groups = sortGroups(slot.groups.filter((g) => active.has(g.id)));
    return groups.length > 0 ? [{ ...slot, label: joinFr(groups.map((g) => g.name)) }] : [];
  });
  const range = stripRange(season, now.date);
  const sessions = range ? await stripSessions(db, season.id, range.from, range.to) : [];
  return {
    date: now.date,
    empty: null,
    items: stripItems({ slots: usable, season, sessions, now }),
  };
};
