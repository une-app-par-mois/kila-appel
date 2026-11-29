// Fichiers fictifs de la campagne du jalon 3 (ticket 042), lancés par scripts/e2e.sh :
//   node --experimental-transform-types scripts/e2e/csv-fictifs.mjs <dossier> [AAAA-MM-JJ]
// Écrit dans <dossier> les deux CSV de l'import (`kila-e2e-import-utf8.csv`, BOM puis UTF-8, et
// `kila-e2e-import-1252.csv`, Windows-1252), octets de src/__fixtures__/csvFiles.ts, et la petite
// sauvegarde qui porte les groupes U11 et U13 (`writeImportBackup` de e2eBackup.ts).
// Même crochet que sauvegarde-fictive.mjs : Node 22 traduit le TypeScript de src/, et ce crochet
// de résolution traduit l'alias « @/ » vers src/. Aucune dépendance ; aucun fichier versionné
// (SEC-13). Node 22.15 au moins (module.registerHooks).
import { existsSync, writeFileSync } from 'node:fs';
import * as nodeModule from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');

// Import en espace de noms : un Node plus ancien atteint ce message au lieu d'une erreur de liaison.
if (typeof nodeModule.registerHooks !== 'function') {
  console.error(
    `Node 22.15 ou plus récent est nécessaire (version actuelle : ${process.version}).`,
  );
  process.exit(1);
}

nodeModule.registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.startsWith('@/')) return next(specifier, context);
    const base = join(SRC, specifier.slice(2));
    const file = [`${base}.ts`, join(base, 'index.ts')].find((path) => existsSync(path));
    if (file === undefined) return next(specifier, context);
    return { url: pathToFileURL(file).href, format: 'module-typescript', shortCircuit: true };
  },
});

const [target, date] = process.argv.slice(2);
if (target === undefined) {
  console.error('Usage : node scripts/e2e/csv-fictifs.mjs <dossier> [AAAA-MM-JJ]');
  process.exit(2);
}
// Sans date : le jour local de la machine. Une date donnée (même vide) doit être AAAA-MM-JJ.
const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const today =
  date === undefined
    ? `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    : date;
if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) {
  console.error(`Date invalide : « ${today} » (attendu : AAAA-MM-JJ).`);
  process.exit(2);
}

const { membersUtf8Bom, membersWindows1252 } = await import('@/__fixtures__/csvFiles');
const { IMPORT_BACKUP_FILE, writeImportBackup } = await import('@/__fixtures__/e2eBackup');
const dir = resolve(target);
// « wx » : jamais d'écrasement, comme la sauvegarde (fichier neuf à chaque lancement).
const csv = {
  'kila-e2e-import-utf8.csv': membersUtf8Bom(),
  'kila-e2e-import-1252.csv': membersWindows1252(),
};
for (const [name, bytes] of Object.entries(csv))
  writeFileSync(join(dir, name), bytes, { flag: 'wx' });
await writeImportBackup(join(dir, IMPORT_BACKUP_FILE), today);
console.log(`Fichiers de l'import écrits dans ${target} (${today}) :`);
for (const name of [...Object.keys(csv), IMPORT_BACKUP_FILE]) console.log(`  ${name}`);
