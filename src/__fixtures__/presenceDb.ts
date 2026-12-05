// Bases fictives de l'ancienne version (`presence`, `user_version` 8), ticket 108. Le SQL est
// produit à partir de la description de presenceTypes.ts : rien n'est recopié des migrations de
// l'ancienne version (décision du porteur du 2026-12-04). SEC-13 : aucun fichier n'est versionné,
// chaque base est écrite à l'exécution dans un dossier temporaire. Données fictives seulement.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import {
  KIND_PRAGMA,
  PRESENCE_TABLES,
  PRESENCE_VERSION,
  type PresenceRows,
  type TableSpec,
} from '@/data/legacy/presenceTypes';

const quote = (name: string) => `"${name}"`;

/** CREATE TABLE d'une table décrite : types, NOT NULL, clés, clés étrangères, UNIQUE. */
export const createTableSql = (table: TableSpec): string => {
  const parts = table.columns.map(([name, type, kind]) => {
    const fk = table.foreignKeys.find(([from]) => from === name);
    return [
      quote(name),
      type,
      kind === 'rowid' ? 'PRIMARY KEY' : '',
      KIND_PRAGMA[kind].notNull ? 'NOT NULL' : '',
      fk ? `REFERENCES ${quote(fk[1])}(${quote(fk[2])}) ON DELETE ${fk[3]}` : '',
    ]
      .filter(Boolean)
      .join(' ');
  });
  for (const [origin, columns] of table.unique) {
    parts.push(`${origin === 'pk' ? 'PRIMARY KEY' : 'UNIQUE'} (${columns.map(quote).join(', ')})`);
  }
  return `CREATE TABLE ${quote(table.name)} (${parts.join(', ')})`;
};

export type EmptyRows = { [K in keyof PresenceRows]: [] };
export const NO_ROWS = Object.fromEntries(
  PRESENCE_TABLES.map((t) => [t.alias, []]),
) as unknown as EmptyRows;

type BuildOptions = {
  tables?: readonly TableSpec[];
  /** CREATE TABLE remplacé, par nom de table (colonne calculée…). */
  replace?: Readonly<Record<string, string>>;
  rows?: Partial<PresenceRows>;
  version?: number;
  /** Instructions ajoutées après le schéma et les lignes (vue, déclencheur, valeur piégée…). */
  extraSql?: readonly string[];
};

/** Écrit une base fictive à `path`, en version 8 par défaut, et la ferme. */
export const buildPresenceDb = (path: string, options: BuildOptions = {}): void => {
  const { tables = PRESENCE_TABLES, replace = {}, rows = {}, version = PRESENCE_VERSION } = options;
  const db = new DatabaseSync(path);
  try {
    for (const table of tables) db.exec(replace[table.name] ?? createTableSql(table));
    // Une transaction pour toutes les lignes (ticket 112) : une écriture disque, pas une par ligne.
    db.exec('BEGIN');
    for (const table of tables) {
      const list = (rows as Record<string, readonly Record<string, string | number | null>[]>)[
        table.alias
      ];
      if (!list) continue;
      const names = table.columns.map((c) => quote(c[0])).join(', ');
      const marks = table.columns.map(() => '?').join(', ');
      const insert = db.prepare(`INSERT INTO ${quote(table.name)} (${names}) VALUES (${marks})`);
      for (const row of list) insert.run(...table.columns.map((c) => row[c[3]] ?? null));
    }
    db.exec('COMMIT');
    for (const sql of options.extraSql ?? []) db.exec(sql);
    db.exec(`PRAGMA user_version = ${version}`);
  } finally {
    db.close();
  }
};

/** Copie modifiable de la description, pour piéger une table. */
export const tablesWith = (name: string, change: (t: TableSpec) => TableSpec): TableSpec[] =>
  PRESENCE_TABLES.map((t) => (t.name === name ? change(t) : t));

const AT = '2025-09-01T08:00:00.000Z';

/**
 * Jeu fictif : un membre archivé, un groupe archivé, un créneau récurrent et un ponctuel (avec ses
 * dates), une séance sans créneau, une séance sans groupe, un contact « À préciser ».
 */
export const samplePresence = (): PresenceRows => ({
  seasons: [
    {
      id: 1,
      label: '2025-2026',
      startDate: '2025-09-01',
      endDate: '2026-07-31',
      active: 1,
      createdAt: AT,
    },
  ],
  members: [
    {
      id: 1,
      lastName: 'Fictif',
      firstName: 'Alix',
      birthDate: '2014-03-02',
      createdAt: AT,
      archivedAt: null,
    },
    {
      id: 2,
      lastName: 'Imaginaire',
      firstName: 'Basile',
      birthDate: null,
      createdAt: AT,
      archivedAt: null,
    },
    {
      id: 3,
      lastName: 'Inventé',
      firstName: 'Céleste',
      birthDate: null,
      createdAt: AT,
      archivedAt: '2026-01-10T09:00:00.000Z',
    },
  ],
  groups: [
    { id: 1, seasonId: 1, name: 'Poussins', color: null, createdAt: AT, archivedAt: null },
    {
      id: 2,
      seasonId: 1,
      name: 'Benjamins',
      color: null,
      createdAt: AT,
      archivedAt: '2026-02-01T10:00:00.000Z',
    },
  ],
  enrollments: [
    { id: 1, memberId: 1, groupId: 1, startDate: '2025-09-01', endDate: null },
    { id: 2, memberId: 2, groupId: 1, startDate: '2025-09-01', endDate: null },
    { id: 3, memberId: 3, groupId: 2, startDate: '2025-09-01', endDate: '2026-01-10' },
  ],
  slots: [
    {
      id: 1,
      seasonId: 1,
      weekday: 3,
      startTime: '17:30',
      durationMin: 90,
      place: 'Gymnase A',
      active: 1,
      createdAt: AT,
      name: null,
    },
    {
      id: 2,
      seasonId: 1,
      weekday: null,
      startTime: '10:00',
      durationMin: 120,
      place: null,
      active: 1,
      createdAt: AT,
      name: 'Stage',
    },
  ],
  slotGroups: [
    { slotId: 1, groupId: 1 },
    { slotId: 1, groupId: 2 },
    { slotId: 2, groupId: 1 },
  ],
  slotDates: [
    { slotId: 2, date: '2025-10-25' },
    { slotId: 2, date: '2025-10-26' },
  ],
  sessions: [
    {
      id: 1,
      seasonId: 1,
      slotId: 1,
      date: '2025-09-03',
      startTime: '17:30',
      place: 'Gymnase A',
      comment: 'Séance d’essai',
      status: 'validee',
      createdAt: AT,
      updatedAt: AT,
      name: null,
    },
    {
      id: 2,
      seasonId: 1,
      slotId: null,
      date: '2025-09-06',
      startTime: '09:00',
      place: null,
      comment: null,
      status: 'validee',
      createdAt: AT,
      updatedAt: AT,
      name: 'Rattrapage',
    },
    {
      id: 3,
      seasonId: 1,
      slotId: 2,
      date: '2025-10-25',
      startTime: '10:00',
      place: null,
      comment: null,
      status: 'annulee',
      createdAt: AT,
      updatedAt: AT,
      name: 'Stage',
    },
  ],
  sessionGroups: [
    { sessionId: 1, groupId: 1 },
    { sessionId: 1, groupId: 2 },
    { sessionId: 2, groupId: 1 },
  ],
  attendances: [
    { id: 1, sessionId: 1, memberId: 1, status: 'present', recordedAt: AT },
    { id: 2, sessionId: 1, memberId: 2, status: 'retard', recordedAt: AT },
    { id: 3, sessionId: 1, memberId: 3, status: 'excuse', recordedAt: AT },
    { id: 4, sessionId: 2, memberId: 1, status: 'absent', recordedAt: AT },
  ],
  alertAcks: [{ memberId: 2, streak: 3, ackedAt: '2025-11-02T12:00:00.000Z' }],
  emergencyContacts: [
    { id: 1, memberId: 1, name: 'À préciser', phone: '0600000000', rank: 0 },
    { id: 2, memberId: 1, name: 'Parent fictif', phone: '0600000001', rank: 1 },
  ],
});

/** Jeu volumineux : assez de présences pour que la fin du fichier ne porte que des lignes. */
export const largePresence = (): PresenceRows => {
  const rows = samplePresence();
  const sessions = Array.from({ length: 400 }, (_, i) => ({
    id: 10 + i,
    seasonId: 1,
    slotId: null,
    date: '2025-11-01',
    startTime: '09:00',
    place: null,
    comment: `Commentaire fictif numéro ${i} `.repeat(4),
    status: 'validee',
    createdAt: AT,
    updatedAt: AT,
    name: null,
  }));
  return {
    ...rows,
    sessions: [...rows.sessions, ...sessions],
    attendances: [
      ...rows.attendances,
      ...sessions.map((s, i) => ({
        id: 10 + i,
        sessionId: s.id,
        memberId: 1,
        status: 'present',
        recordedAt: AT,
      })),
    ],
  };
};

/**
 * Coupe le fichier aux deux tiers, au milieu d'une page de lignes. SQLite le refuse dès la première
 * lecture : la taille écrite dans l'en-tête dépasse celle du fichier.
 */
export const truncateFile = (path: string): void => {
  const bytes = readFileSync(path);
  writeFileSync(path, bytes.slice(0, Math.floor((bytes.length * 2) / 3) + 100));
};

/**
 * Abîme la dernière page (lignes de présences) sans toucher à l'en-tête ni au schéma : la base
 * s'ouvre, sa version et son schéma se lisent, seul `quick_check` la refuse.
 */
export const damageLastPage = (path: string, pageSize = 4096): void => {
  const bytes = readFileSync(path);
  const start = bytes.length - pageSize;
  bytes.fill(0xff, start, start + 200);
  writeFileSync(path, bytes);
};

/** Octets pseudo-aléatoires à graine fixe (base chiffrée simulée, SQLCipher de la 1.0.0). */
export const writeRandomBytes = (path: string, seed = 108, length = 16384): void => {
  let state = seed;
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i += 1) {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    bytes[i] = state >>> 24;
  }
  writeFileSync(path, bytes);
};

export const writeEmptyFile = (path: string): void => writeFileSync(path, new Uint8Array(0));

export const sha256 = (path: string): string =>
  createHash('sha256').update(readFileSync(path)).digest('hex');
