// Description du schéma de l'ancienne version (`presence` 1.1.x, `user_version` 8), EX-44 et
// EX-45 : ses 12 tables et le type des lignes lues. Réécrite d'après la lecture de ses migrations
// 001 à 008 (ADR-010 point 2, décision du porteur du 2026-12-04) : aucun SQL n'en est recopié, le
// dépôt de l'ancienne version est « tous droits réservés ». Comparée par presenceSchema.ts.

/** `user_version` de toute base lisible de l'ancienne version (1.0.x et 1.1.x). */
export const PRESENCE_VERSION = 8;

/**
 * Nature d'une colonne, traduite en `notnull` et `pk` de `PRAGMA table_xinfo` :
 * - `null` : facultative (0, 0) ; `notNull` : obligatoire (1, 0) ;
 * - `rowid` : `INTEGER PRIMARY KEY`, alias du rowid (0, 1), jamais vide ;
 * - `pk1`, `pk2` : clé primaire composée, déclarée NOT NULL (1, 1) et (1, 2).
 */
export type ColumnKind = 'null' | 'notNull' | 'rowid' | 'pk1' | 'pk2';

/** Colonne : nom d'origine, type déclaré, nature, nom du champ lu (en anglais). */
export type ColumnSpec = readonly [
  name: string,
  type: 'INTEGER' | 'TEXT',
  kind: ColumnKind,
  alias: string,
];

/** Clé étrangère : colonne, table et colonne visées, action à la suppression. */
export type ForeignKeySpec = readonly [
  from: string,
  table: string,
  to: string,
  onDelete: 'CASCADE' | 'SET NULL',
];

/** Index unique : origine (`u` contrainte UNIQUE, `pk` clé composée) et colonnes, dans l'ordre. */
export type UniqueSpec = readonly [origin: 'u' | 'pk', columns: readonly string[]];

export type TableSpec = {
  readonly name: string;
  readonly alias: string;
  readonly columns: readonly ColumnSpec[];
  readonly foreignKeys: readonly ForeignKeySpec[];
  readonly unique: readonly UniqueSpec[];
};

const CASCADE = 'CASCADE';

/** Les 12 tables du schéma 8, dans l'ordre de leurs dépendances. */
export const PRESENCE_TABLES = [
  {
    name: 'saison',
    alias: 'seasons',
    columns: [
      ['id', 'INTEGER', 'rowid', 'id'],
      ['libelle', 'TEXT', 'notNull', 'label'],
      ['date_debut', 'TEXT', 'notNull', 'startDate'],
      ['date_fin', 'TEXT', 'notNull', 'endDate'],
      ['active', 'INTEGER', 'notNull', 'active'],
      ['cree_le', 'TEXT', 'notNull', 'createdAt'],
    ],
    foreignKeys: [],
    unique: [],
  },
  {
    name: 'membre',
    alias: 'members',
    columns: [
      ['id', 'INTEGER', 'rowid', 'id'],
      ['nom', 'TEXT', 'notNull', 'lastName'],
      ['prenom', 'TEXT', 'notNull', 'firstName'],
      ['date_naissance', 'TEXT', 'null', 'birthDate'],
      ['cree_le', 'TEXT', 'notNull', 'createdAt'],
      ['archive_le', 'TEXT', 'null', 'archivedAt'],
    ],
    foreignKeys: [],
    unique: [],
  },
  {
    name: 'groupe',
    alias: 'groups',
    columns: [
      ['id', 'INTEGER', 'rowid', 'id'],
      ['saison_id', 'INTEGER', 'notNull', 'seasonId'],
      ['nom', 'TEXT', 'notNull', 'name'],
      ['couleur', 'TEXT', 'null', 'color'],
      ['cree_le', 'TEXT', 'notNull', 'createdAt'],
      ['archive_le', 'TEXT', 'null', 'archivedAt'],
    ],
    foreignKeys: [['saison_id', 'saison', 'id', CASCADE]],
    unique: [],
  },
  {
    name: 'inscription',
    alias: 'enrollments',
    columns: [
      ['id', 'INTEGER', 'rowid', 'id'],
      ['membre_id', 'INTEGER', 'notNull', 'memberId'],
      ['groupe_id', 'INTEGER', 'notNull', 'groupId'],
      ['date_debut', 'TEXT', 'notNull', 'startDate'],
      ['date_fin', 'TEXT', 'null', 'endDate'],
    ],
    foreignKeys: [
      ['membre_id', 'membre', 'id', CASCADE],
      ['groupe_id', 'groupe', 'id', CASCADE],
    ],
    unique: [['u', ['membre_id', 'groupe_id', 'date_debut']]],
  },
  {
    name: 'creneau',
    alias: 'slots',
    columns: [
      ['id', 'INTEGER', 'rowid', 'id'],
      ['saison_id', 'INTEGER', 'notNull', 'seasonId'],
      ['jour_semaine', 'INTEGER', 'null', 'weekday'],
      ['heure_debut', 'TEXT', 'notNull', 'startTime'],
      ['duree_min', 'INTEGER', 'notNull', 'durationMin'],
      ['lieu', 'TEXT', 'null', 'place'],
      ['actif', 'INTEGER', 'notNull', 'active'],
      ['cree_le', 'TEXT', 'notNull', 'createdAt'],
      ['nom', 'TEXT', 'null', 'name'],
    ],
    foreignKeys: [['saison_id', 'saison', 'id', CASCADE]],
    unique: [],
  },
  {
    name: 'creneau_groupe',
    alias: 'slotGroups',
    columns: [
      ['creneau_id', 'INTEGER', 'pk1', 'slotId'],
      ['groupe_id', 'INTEGER', 'pk2', 'groupId'],
    ],
    foreignKeys: [
      ['creneau_id', 'creneau', 'id', CASCADE],
      ['groupe_id', 'groupe', 'id', CASCADE],
    ],
    unique: [['pk', ['creneau_id', 'groupe_id']]],
  },
  {
    name: 'creneau_date',
    alias: 'slotDates',
    columns: [
      ['creneau_id', 'INTEGER', 'pk1', 'slotId'],
      ['date', 'TEXT', 'pk2', 'date'],
    ],
    foreignKeys: [['creneau_id', 'creneau', 'id', CASCADE]],
    unique: [['pk', ['creneau_id', 'date']]],
  },
  {
    name: 'seance',
    alias: 'sessions',
    columns: [
      ['id', 'INTEGER', 'rowid', 'id'],
      ['saison_id', 'INTEGER', 'notNull', 'seasonId'],
      ['creneau_id', 'INTEGER', 'null', 'slotId'],
      ['date', 'TEXT', 'notNull', 'date'],
      ['heure_debut', 'TEXT', 'notNull', 'startTime'],
      ['lieu', 'TEXT', 'null', 'place'],
      ['commentaire', 'TEXT', 'null', 'comment'],
      ['statut', 'TEXT', 'notNull', 'status'],
      ['cree_le', 'TEXT', 'notNull', 'createdAt'],
      ['modifie_le', 'TEXT', 'notNull', 'updatedAt'],
      ['nom', 'TEXT', 'null', 'name'],
    ],
    foreignKeys: [
      ['saison_id', 'saison', 'id', CASCADE],
      ['creneau_id', 'creneau', 'id', 'SET NULL'],
    ],
    unique: [['u', ['creneau_id', 'date']]],
  },
  {
    name: 'seance_groupe',
    alias: 'sessionGroups',
    columns: [
      ['seance_id', 'INTEGER', 'pk1', 'sessionId'],
      ['groupe_id', 'INTEGER', 'pk2', 'groupId'],
    ],
    foreignKeys: [
      ['seance_id', 'seance', 'id', CASCADE],
      ['groupe_id', 'groupe', 'id', CASCADE],
    ],
    unique: [['pk', ['seance_id', 'groupe_id']]],
  },
  {
    name: 'presence',
    alias: 'attendances',
    columns: [
      ['id', 'INTEGER', 'rowid', 'id'],
      ['seance_id', 'INTEGER', 'notNull', 'sessionId'],
      ['membre_id', 'INTEGER', 'notNull', 'memberId'],
      ['statut', 'TEXT', 'notNull', 'status'],
      ['saisi_le', 'TEXT', 'notNull', 'recordedAt'],
    ],
    foreignKeys: [
      ['seance_id', 'seance', 'id', CASCADE],
      ['membre_id', 'membre', 'id', CASCADE],
    ],
    unique: [['u', ['seance_id', 'membre_id']]],
  },
  {
    name: 'alerte_traitee',
    alias: 'alertAcks',
    columns: [
      ['membre_id', 'INTEGER', 'rowid', 'memberId'],
      ['serie', 'INTEGER', 'notNull', 'streak'],
      ['traite_le', 'TEXT', 'notNull', 'ackedAt'],
    ],
    foreignKeys: [['membre_id', 'membre', 'id', CASCADE]],
    unique: [],
  },
  {
    name: 'contact_urgence',
    alias: 'emergencyContacts',
    columns: [
      ['id', 'INTEGER', 'rowid', 'id'],
      ['membre_id', 'INTEGER', 'notNull', 'memberId'],
      ['nom', 'TEXT', 'notNull', 'name'],
      ['telephone', 'TEXT', 'notNull', 'phone'],
      ['rang', 'INTEGER', 'notNull', 'rank'],
    ],
    foreignKeys: [['membre_id', 'membre', 'id', CASCADE]],
    unique: [],
  },
] as const satisfies readonly TableSpec[];

type Tables = (typeof PRESENCE_TABLES)[number];
type ValueOf<C extends ColumnSpec> =
  | (C[1] extends 'INTEGER' ? number : string)
  | (C[2] extends 'null' ? null : never);
type RowOf<T extends Tables> = { [C in T['columns'][number] as C[3]]: ValueOf<C> };

/** Lignes lues, table par table, sous les noms de champs en anglais ; statuts d'origine gardés. */
export type PresenceRows = { [T in Tables as T['alias']]: RowOf<T>[] };

export const KIND_PRAGMA: Readonly<Record<ColumnKind, { notNull: number; pk: number }>> = {
  null: { notNull: 0, pk: 0 },
  notNull: { notNull: 1, pk: 0 },
  rowid: { notNull: 0, pk: 1 },
  pk1: { notNull: 1, pk: 1 },
  pk2: { notNull: 1, pk: 2 },
};

/** Vrai si la valeur peut être vide (NULL) : colonne facultative seulement. */
export const isNullable = (column: ColumnSpec) => column[2] === 'null';

/** Colonnes de la clé primaire, dans l'ordre : tri stable des lectures. */
export const keyColumns = (table: TableSpec) =>
  table.columns
    .filter((c) => c[2] === 'rowid' || c[2] === 'pk1' || c[2] === 'pk2')
    .map((c) => c[0]);
