// Comptes d'EX-20 de la base de l'appli (membres, groupes de toutes les saisons, séances
// enregistrées), lus pour le message « Vos données ont été reprises » (ticket 111d, EX-44) : mêmes
// comptes que l'écran Restauration. Lecture seule, requêtes sans paramètre ; aucun nom (ABS-04).
import type { Db } from '@/data/db';

export type DataCounts = { members: number; groups: number; recordedSessions: number };

const count = async (db: Db, sql: string) => (await db.query<{ n: number }>(sql))[0]?.n ?? 0;

export const countData = async (db: Db): Promise<DataCounts> => ({
  members: await count(db, 'SELECT count(*) AS n FROM members'),
  groups: await count(db, 'SELECT count(*) AS n FROM groups'),
  recordedSessions: await count(db, "SELECT count(*) AS n FROM sessions WHERE state = 'recorded'"),
});
