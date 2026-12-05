// Sauvegardes fictives des parcours de bout en bout (tickets 016 et 030) : produites à chaque
// lancement de `scripts/e2e.sh` par `scripts/e2e/sauvegarde-fictive.mjs`, jamais versionnées
// (SEC-13). Toutes passent par l'export (EX-19) : ce sont de vraies sauvegardes de l'appli. Une par
// parcours : jalon 1 (`sauvegarde-restauration.yaml`), alerte (`alerte-traitee.yaml`), statistiques
// du 023 (`statistiques.yaml`) et volume de NF-08 (`volume-nf08.yaml`) ; à part, l'import CSV du
// jalon 3 (`import-csv.yaml`, ticket 042) ; calendrier du jalon 4 (tag `calendrier`, ticket 061).
// Données fictives seulement.

import { join } from 'node:path';
import { fillGroupCount, statsSeed, volumeSeed } from '@/__fixtures__/statsSeed';
import { exportBackup } from '@/data/backup';
import type { Db } from '@/data/db';
import { groupsRepo } from '@/data/groupsRepo';
import { membersRepo } from '@/data/membersRepo';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { seasonsRepo } from '@/data/seasonsRepo';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';
import { sessionsRepo } from '@/data/sessionsRepo';
import { slotsRepo } from '@/data/slotsRepo';
import { previousDay, startInSeason } from '@/domain/formats';
import { dayNumber, isoFromDay, weekdayOfDate } from '@/domain/occurrences';
import { firstSeason } from '@/domain/seasons';
import type { AttendanceStatus } from '@/domain/validation';

/** Noms des fichiers déposés dans Téléchargements, un par parcours. */
export const E2E_FILES = {
  milestone1: 'kila-e2e-sauvegarde-fictive.db',
  alerts: 'kila-e2e-alertes.db',
  stats: 'kila-e2e-statistiques.db',
  volume: 'kila-e2e-volume.db',
  calendar: 'kila-e2e-calendrier.db',
} as const;

type SmallBackup = {
  groups: { name: string; members: string[] }[];
  /** Groupe (indice), jours avant aujourd'hui, statuts dans l'ordre des membres du groupe. */
  sessions: { group: number; daysAgo: number; statuses: AttendanceStatus[] }[];
};

/** Ce que le parcours du jalon 1 retrouve à l'écran après la restauration. */
export const E2E_BACKUP: SmallBackup = {
  groups: [
    { name: 'Poussins mercredi', members: ['Alix Exemple', 'Sam Fictif', 'Lou Modèle'] },
    { name: 'Benjamins samedi', members: ['Noa Essai', 'Eden Témoin'] },
  ],
  sessions: [
    { group: 0, daysAgo: 7, statuses: ['present', 'present', 'late'] },
    { group: 1, daysAgo: 10, statuses: ['present', 'absent'] },
    { group: 0, daysAgo: 14, statuses: ['present', 'excused', 'absent'] },
  ],
};

/**
 * Alerte (ticket 030, EX-25) : Rémi Exemple absent à J-14, J-10 et J-7, soit 3 absences non
 * excusées de suite, le seuil par défaut ; Inès Fictif toujours présente.
 */
export const ALERTS_BACKUP: SmallBackup = {
  groups: [{ name: 'Minimes jeudi', members: ['Rémi Exemple', 'Inès Fictif'] }],
  sessions: [14, 10, 7].map((daysAgo) => ({
    group: 0,
    daysAgo,
    statuses: ['absent', 'present'] as AttendanceStatus[],
  })),
};

/**
 * Jours de l'appareil où le jeu du 023 garde ses taux sur la période « Saison » : de sa dernière
 * séance (25/11/2026) à la fin de sa saison (31/07/2027).
 */
export const STATS_DAYS = { first: '2026-11-25', last: '2027-07-31' } as const;

/** Jour de l'appareil où les taux du jeu du 023 tiennent (période « Saison »). */
export const isStatsDay = (today: string) => today >= STATS_DAYS.first && today <= STATS_DAYS.last;

const checkStatsDay = (today: string) => {
  if (!isStatsDay(today))
    throw new Error(
      `Jour de l'appareil ${today} hors du jeu des statistiques (du ${STATS_DAYS.first} au ${STATS_DAYS.last}) : ` +
        'régler la date de l’émulateur.',
    );
};

const daysBefore = (iso: string, n: number) =>
  Array.from({ length: n }).reduce<string>((day) => previousDay(day), iso);

/**
 * Saison qui contient `today`. En juillet et en août, Bienvenue prépare déjà la saison de
 * septembre : la sauvegarde prend alors celle qui se termine, pour que ses appels soient passés.
 */
export const seasonContaining = (today: string) => {
  const next = firstSeason(today);
  if (next.startDate <= today) return next;
  const start = Number(next.startDate.slice(0, 4)) - 1;
  return {
    name: `${start}-${start + 1}`,
    startDate: `${start}-09-01`,
    endDate: `${start + 1}-08-31`,
  };
};

/** Base neuve remplie par `fill`, exportée dans `path` (fichier neuf), datée de `today`. */
const writeBackup = async (path: string, today: string, fill: (db: Db) => Promise<unknown>) => {
  const db = await prepareDatabase(openNodeDb());
  try {
    await fill(db);
    await exportBackup(db, path, today);
  } finally {
    await db.close();
  }
};

/** Petit jeu passé par les dépôts de l'appli, dans la saison qui contient `today`. */
const fillSmall = (data: SmallBackup, today: string) => async (db: Db) => {
  const season = seasonContaining(today);
  await seasonsRepo(db).createFirst(season);
  const active = await seasonsRepo(db).getActive();
  if (active === null) throw new Error('Saison fictive absente');
  const groups = [];
  for (const group of data.groups) {
    const id = await groupsRepo(db).create(active.id, group.name);
    const members = [];
    for (const fullName of group.members) {
      const [firstName = '', lastName = ''] = fullName.split(' ');
      members.push(
        await membersRepo(db).create(
          { firstName, lastName, birthDate: null },
          { groupId: id, today, startDate: season.startDate },
        ),
      );
    }
    groups.push({ id, members });
  }
  for (const session of data.sessions) {
    const group = groups[session.group];
    if (!group) throw new Error('Groupe fictif absent');
    await sessionsRepo(db, today).recordCall(
      {
        slotId: null,
        groupIds: [group.id],
        // Jamais avant le début de la saison (lancement en tout début de saison).
        date: startInSeason(daysBefore(today, session.daysAgo), season),
        startTime: '18:00',
        statuses: group.members.map((memberId, i) => ({
          memberId,
          status: session.statuses[i] ?? 'present',
        })),
        comment: null,
      },
      '23:59', // après 18:00, même pour une séance du jour (F-13 Q3, 054c)
    );
  }
  return groups;
};

/** Sauvegarde du jalon 1 dans `path` (fichier neuf), datée de `today` (AAAA-MM-JJ). */
export const writeE2eBackup = (path: string, today: string) =>
  writeBackup(path, today, fillSmall(E2E_BACKUP, today));

/** Sauvegarde de l'alerte (ticket 030). */
export const writeAlertsBackup = (path: string, today: string) =>
  writeBackup(path, today, fillSmall(ALERTS_BACKUP, today));

/**
 * Import CSV (ticket 042) : groupes U11 et U13 de la saison du jour, aucun membre, aucune séance.
 * Écrite par `scripts/e2e/csv-fictifs.mjs`, hors de `E2E_FILES` (campagne du jalon 3).
 */
export const IMPORT_BACKUP_FILE = 'kila-e2e-import.db';
const IMPORT_BACKUP: SmallBackup = {
  groups: [
    { name: 'U11', members: [] },
    { name: 'U13', members: [] },
  ],
  sessions: [],
};

/** Sauvegarde de l'import CSV (ticket 042), à n'importe quelle date. */
export const writeImportBackup = (path: string, today: string) =>
  writeBackup(path, today, fillSmall(IMPORT_BACKUP, today));

/**
 * Calendrier du jalon 4 (ticket 061, EX-33, EX-36) : le stage « Stage » des deux groupes à J-1
 * (appel manquant), J+2 et J+3 (À venir) ; le créneau de Poussins du jour de la semaine, 00:00
 * pour 1439 min (« En cours » toute la journée), préparé (Sam Fictif excusé) ; celui de Benjamins
 * à 23:59 pour 1 min (séance suivante). Aucune séance enregistrée.
 */
const CALENDAR_BACKUP: SmallBackup = {
  groups: [
    { name: 'Poussins', members: ['Alix Exemple', 'Sam Fictif', 'Lou Modèle'] },
    { name: 'Benjamins', members: ['Noa Essai', 'Eden Témoin'] },
  ],
  sessions: [],
};

const addDays = (iso: string, n: number) => isoFromDay(dayNumber(iso) + n);

/**
 * Jours où J-1 et J+3 tombent dans la saison du jour (`seasonContaining`, fin au 31 août, début au
 * 1er septembre) : pas du 29 août au 1er septembre. Hors de ces jours, le jeu n'est pas écrit et
 * le tag `calendrier` est exclu.
 */
export const isCalendarDay = (today: string) => {
  const day = today.slice(5);
  return !(day >= '08-29' && day <= '09-01');
};

/** Sauvegarde du calendrier du jalon 4 (ticket 061) ; refusée hors de `isCalendarDay`. */
export const writeCalendarBackup = async (path: string, today: string) => {
  if (!isCalendarDay(today)) throw new Error(`Jour ${today} hors du jeu du calendrier.`);
  await writeBackup(path, today, async (db) => {
    const [poussins, benjamins] = await fillSmall(CALENDAR_BACKUP, today)(db);
    const season = await seasonsRepo(db).getActive();
    if (!poussins || !benjamins || !season) throw new Error('Jeu du calendrier incomplet');
    const slot = { place: 'Gymnase', name: null, weekday: weekdayOfDate(today) };
    const slots = slotsRepo(db);
    await slots.create(
      season.id,
      {
        ...slot,
        weekday: null,
        name: 'Stage',
        dates: [-1, 2, 3].map((n) => addDays(today, n)),
        startTime: '10:00',
        durationMin: 90,
        groupIds: [poussins.id, benjamins.id],
      },
      today,
    );
    const now = await slots.create(
      season.id,
      { ...slot, startTime: '00:00', durationMin: 1439, groupIds: [poussins.id] },
      today,
    );
    const next = { ...slot, startTime: '23:59', durationMin: 1, groupIds: [benjamins.id] };
    await slots.create(season.id, next, today);
    // Préparée la veille (EX-36 : avant l'heure de début), le jour venu elle est « En cours ».
    const eve = { date: previousDay(today), time: '12:00' };
    const sam = poussins.members[1];
    if (sam === undefined) throw new Error('Membre fictif absent');
    await sessionStatesRepo(db, eve).prepare(now, today, [{ memberId: sam, status: 'excused' }]);
  });
};

/** Sauvegarde du jeu du 023 tel quel ; refusée hors de `STATS_DAYS`. */
export const writeStatsBackup = async (path: string, today: string) => {
  checkStatsDay(today);
  await writeBackup(path, today, statsSeed);
};

/**
 * Sauvegarde de NF-08 : `volumeSeed` (500 membres, 3 saisons), sans aucune séance après `today`
 * (l'appli n'en enregistre jamais) : la mesure ne dépend pas de la date au-delà du volume réel.
 * `group_count` rempli (ticket 043c) : la mesure passe par le nombre figé, pas par le cas NULL.
 */
export const writeVolumeBackup = (path: string, today: string) =>
  writeBackup(path, today, async (db) => {
    await volumeSeed(db);
    await fillGroupCount(db);
    const later = 'SELECT id FROM sessions WHERE date > ?';
    await db.execute(`DELETE FROM attendances WHERE session_id IN (${later})`, [today]);
    await db.execute(`DELETE FROM session_groups WHERE session_id IN (${later})`, [today]);
    await db.execute('DELETE FROM sessions WHERE date > ?', [today]);
  });

/**
 * Les sauvegardes de la campagne dans `dir`, rend les noms écrits. Hors de `STATS_DAYS`, celle
 * des statistiques n'est pas écrite (scripts/e2e.sh ne joue alors pas `statistiques.yaml`), hors de
 * `isCalendarDay` celle du calendrier (tag `calendrier` exclu) ; les autres le sont à n'importe
 * quelle date.
 */
export const writeE2eBackups = async (dir: string, today: string): Promise<string[]> => {
  const written: string[] = [];
  const write = async (name: string, writer: (path: string, today: string) => Promise<void>) => {
    await writer(join(dir, name), today);
    written.push(name);
  };
  await write(E2E_FILES.milestone1, writeE2eBackup);
  await write(E2E_FILES.alerts, writeAlertsBackup);
  if (isStatsDay(today)) await write(E2E_FILES.stats, writeStatsBackup);
  await write(E2E_FILES.volume, writeVolumeBackup);
  if (isCalendarDay(today)) await write(E2E_FILES.calendar, writeCalendarBackup);
  return written;
};
