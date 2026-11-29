/**
 * @jest-environment node
 */
// Ticket 042 : fichiers fictifs de la campagne du jalon 3, écrits par `scripts/e2e/csv-fictifs.mjs`
// à chaque lancement de `scripts/e2e.sh` (SEC-13 : aucun .csv ni .db dans le dépôt ; données
// fictives). Le générateur est lancé tel quel. Les chiffres que les parcours Maestro vérifient à
// l'écran sont recalculés ici sur node:sqlite et écrits en clair : aperçu et résultat de l'import
// (EX-30, SEC-06), nombre de lignes de l'export « Saison » sur le jeu du 023 (EX-31).
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { nodeFiles, openNode, tempDir } from '@/__fixtures__/backupFiles';
import { MEMBERS_TEXT, membersUtf8Bom, membersWindows1252 } from '@/__fixtures__/csvFiles';
import { IMPORT_BACKUP_FILE, STATS_DAYS, writeStatsBackup } from '@/__fixtures__/e2eBackup';
import { labels } from '@/config/libelles';
import { attendanceExportRepo } from '@/data/attendanceExportRepo';
import { verifyBackup } from '@/data/backupCheck';
import { importContext, importMembers } from '@/data/memberImportRepo';
import { membersRepo } from '@/data/membersRepo';
import { openNodeDb } from '@/data/nodeDb';
import { seasonsRepo } from '@/data/seasonsRepo';
import { decodeCsv } from '@/domain/csvDecode';
import { parseCsv } from '@/domain/csvParse';
import { keepImportColumns, previewImport } from '@/domain/memberImport';
import { seasonPeriod } from '@/domain/statsPeriod';

jest.mock('@/data/log', () => ({ log: jest.fn() }));

const TODAY = '2026-11-29';
const UTF8 = 'kila-e2e-import-utf8.csv';
const CP1252 = 'kila-e2e-import-1252.csv';
const SCRIPT = join(__dirname, 'csv-fictifs.mjs');

const run = (...args: string[]) =>
  spawnSync(
    process.execPath,
    ['--experimental-transform-types', '--disable-warning=ExperimentalWarning', SCRIPT, ...args],
    { encoding: 'utf8' },
  );

/** Octets d'un fichier, en hexadécimal séparé par des espaces. */
const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(' ');

describe('042 fichiers fictifs de la campagne du jalon 3', () => {
  let dir: ReturnType<typeof tempDir>;
  beforeEach(() => {
    dir = tempDir();
  });
  afterEach(() => dir.remove());

  const generate = () => {
    const result = run(dir.path(''), TODAY);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    return (name: string) => new Uint8Array(readFileSync(dir.path(name)));
  };

  it('écrit les deux CSV et la sauvegarde de l’import, rien d’autre', () => {
    generate();
    expect(readdirSync(dir.path('')).sort()).toEqual([CP1252, UTF8, IMPORT_BACKUP_FILE].sort());
  });

  it('SEC-06 CSV UTF-8 d’Excel : BOM, puis le tableau fictif en UTF-8', () => {
    const bytes = generate()(UTF8);
    expect(hex(bytes.slice(0, 3))).toBe('ef bb bf');
    expect(bytes).toEqual(membersUtf8Bom());
    // « é » sur deux octets en UTF-8.
    expect(hex(bytes)).toContain('5a 6f c3 a9');
  });

  it('SEC-06 CSV Windows-1252 d’Excel : sans BOM, « é » = E9, « ç » = E7, « Œ » = 8C, « ’ » = 92', () => {
    const bytes = generate()(CP1252);
    expect(bytes).toEqual(membersWindows1252());
    const text = hex(bytes);
    expect(text.startsWith('ef bb bf')).toBe(false);
    expect(text).toContain('5a 6f e9'); // Zoé
    expect(text).toContain('6e e7 6f'); // Françoise
    expect(text).toContain('8c 69 6c'); // Œillet
    expect(text).toContain('4c 92 48'); // L’Hôte
  });

  it('EX-30 les deux encodages se lisent en un même tableau, accents justes', () => {
    const read = generate();
    for (const name of [UTF8, CP1252]) {
      const decoded = decodeCsv(read(name));
      expect('text' in decoded && decoded.text.replace(/^﻿/, '')).toBe(MEMBERS_TEXT);
    }
  });

  it('EX-20 la sauvegarde de l’import passe verifyBackup : 0 membre, 2 groupes, 0 séance', async () => {
    generate();
    const result = await verifyBackup(dir.path(IMPORT_BACKUP_FILE), dir.path('verif.db'), {
      files: nodeFiles,
      open: openNode,
      today: TODAY,
    });
    expect(result.ok && result.backup.summary).toEqual({
      members: 0,
      groups: 2,
      recordedSessions: 0,
      backupDate: TODAY,
    });
    // Résumé de « Restaurer ? » que le parcours attend.
    expect(labels.restore.counts(0, 2, 0)).toBe('0 membre · 2 groupes · 0 séance');
  });

  it.each([UTF8, CP1252])(
    'EX-30 %s sur la sauvegarde : aperçu 5 lignes, 5 à importer, puis 5 ajoutés dont 4 inscrits',
    async (name) => {
      const read = generate();
      const db = openNodeDb(dir.path(IMPORT_BACKUP_FILE));
      try {
        const season = await seasonsRepo(db).getActive();
        expect(season?.name).toBe('2026-2027');
        const context = await importContext(db);
        expect(context.groups.map((g) => g.name).sort()).toEqual(['U11', 'U13']);
        const decoded = decodeCsv(read(name));
        if (!('text' in decoded)) throw new Error('CSV refusé');
        const parsed = parseCsv(decoded.text);
        if (!('rows' in parsed)) throw new Error('CSV illisible');
        const rows = keepImportColumns(parsed.rows);
        const preview = previewImport(rows, { ...context, today: TODAY });
        if (!preview.ok) throw new Error('Aperçu refusé');
        expect(preview.preview.counts).toEqual({ rows: 5, toImport: 5, invalid: 0, duplicates: 0 });
        expect(preview.preview.unknownGroups).toEqual([]);
        const { counts } = labels.memberImport;
        expect([
          counts.rows(5),
          counts.toImport(5),
          counts.invalid(0),
          counts.duplicates(0),
        ]).toEqual(['5 lignes', '5 à importer', '0 invalide', '0 doublon']);
        expect(labels.memberImport.importN(5)).toBe('Importer 5 membres');

        const outcome = await importMembers(db, {
          rows,
          preview: preview.preview,
          kept: [],
          today: TODAY,
        });
        if (!outcome.ok) throw new Error('Import refusé');
        expect(labels.memberImport.resultTitle(outcome.result.added)).toBe('5 membres importés');
        expect(labels.memberImport.resultText(outcome.result)).toBe(
          '5 membres ajoutés, dont 4 inscrits à leur groupe.',
        );
        // Ordre de l'écran Membres (même appel que useMembers) : le parcours les cherche ainsi.
        const listed = await membersRepo(db).list({ today: TODAY });
        expect(listed.map((m) => labels.memberForm.fullName(m.firstName, m.lastName))).toEqual([
          'Chloé L’Hôte',
          'Léo Lefèvre',
          'Zoé Martin',
          'Françoise Noël',
          'Maël Œillet',
        ]);
      } finally {
        await db.close();
      }
    },
  );

  it.each([STATS_DAYS.first, TODAY, STATS_DAYS.last])(
    'EX-31 le %s, export « Saison » de la sauvegarde des statistiques : « Exporter (57 lignes) »',
    async (today) => {
      const path = dir.path('stats.db');
      await writeStatsBackup(path, today);
      const db = openNodeDb(path);
      try {
        const season = await seasonsRepo(db).getActive();
        if (season === null) throw new Error('Saison absente');
        const n = await attendanceExportRepo(db).count(seasonPeriod(season, today), null);
        expect(labels.attendanceExport.export(n)).toBe('Exporter (57 lignes)');
      } finally {
        await db.close();
      }
    },
  );

  it('refuse une date mal formée, sans rien écrire', () => {
    const result = run(dir.path(''), '29/11/2026');
    expect(result.status).toBe(2);
    expect(readdirSync(dir.path(''))).toEqual([]);
  });
});
