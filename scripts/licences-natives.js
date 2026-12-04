#!/usr/bin/env node
// Registre des bibliothèques Android du binaire (EX-42, CONFORMITE §7 et §8), généré, jamais écrit
// à la main : arbre `releaseRuntimeClasspath` de Gradle, licence lue dans les POM (cache Gradle et
// dépôts Maven locaux des modules), fichiers NOTICE et LICENSE lus dans les archives.
// Usage : node scripts/licences-natives.js          écrit src/config/licences-natives.json
//         node scripts/licences-natives.js --check  échoue si le fichier n'est plus à jour (CI)
// Prérequis : projet natif généré (`expo prebuild`) dans android/. Échoue (code 1) sur une ligne de
// l'arbre non reconnue, une licence refusée ou inconnue, une archive ou un titulaire introuvable,
// une Android SDK License hors des 8 bibliothèques nommées, une NOTICE ou un LICENSE qui cite la MPL
// (hors du fichier accepté) ou une licence refusée, et si le fichier accepté disparaît (§7).
// Règles et tables fermées : scripts/licences-natives-regles.js.
// Commandes lancées sans shell (execFileSync), noms d'entrée d'archive filtrés avant `unzip`.
const { execFileSync } = require('node:child_process');
const { existsSync, readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { homedir } = require('node:os');
const {
  REFUSED_TEXT,
  EMBEDDED_FILES,
  TEMPLATES,
  decide,
  holderOf,
  serialize,
  parseDependencies,
  parseCompileSdk,
  sdkLicenceText,
  mplLicenceText,
} = require('./licences-natives-regles');

const ROOT = join(__dirname, '..');
const OUTPUT = join(ROOT, 'src/config/licences-natives.json');

// Entrées d'archive lues, n'importe où dans l'archive (okhttp range sa NOTICE hors de META-INF) :
// caractères sûrs seulement, jamais de « - » en tête, car `unzip` lit un nom d'entrée comme un
// motif ou une option.
const NOTICE_ENTRY = /^(?!-)[\w./-]*(^|\/)NOTICE(\.txt|\.md)?$/i;
const LICENSE_ENTRY = /^(?!-)[\w./-]*(^|\/)(LICEN[CS]E|COPYING)([.-][\w.-]*)?$/i;
const APACHE_TEXT = /Apache License[\s\S]*Version 2\.0, January 2004/;
const MPL_MENTION = /Mozilla Public License|\bMPL\b/i;

const tag = (xml, name) => xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1];
const text = (s) => s?.replace(/<[^>]*>/g, '').trim() || undefined;

/** Dossiers d'une version dans un dépôt : cache Gradle (une empreinte par fichier) ou Maven. */
const versionDirs = ({ root, layout }, [group, artifact, version]) => {
  if (layout === 'maven') {
    const dir = join(root, ...group.split('.'), artifact, version);
    return existsSync(dir) ? [dir] : [];
  }
  const dir = join(root, group, artifact, version);
  return existsSync(dir) ? readdirSync(dir).map((hash) => join(dir, hash)) : [];
};

/** POM de la version (premier dépôt qui l'a) et fichiers de la version dans tous les dépôts. */
const pomOf = (repos, coord) => {
  const parts = coord.split(':');
  const files = repos.flatMap((repo) =>
    versionDirs(repo, parts).flatMap((dir) => readdirSync(dir).map((name) => join(dir, name))),
  );
  const pom = files.find((f) => f.endsWith(`/${parts[1]}-${parts[2]}.pom`));
  if (!pom) return null;
  return { xml: readFileSync(pom, 'utf8').replace(/<!--[\s\S]*?-->/g, ''), files, parts };
};

/** POM de la version puis ceux de ses parents. */
const pomChain = (repos, coord) => {
  const chain = [];
  let found = pomOf(repos, coord);
  while (found && chain.length < 10) {
    chain.push(found);
    const parent = tag(found.xml, 'parent');
    if (!parent) break;
    const up = ['groupId', 'artifactId', 'version'].map((k) => text(tag(parent, k))).join(':');
    found = pomOf(repos, up);
  }
  return chain;
};

const licencesOf = (xml) =>
  [...(tag(xml, 'licenses') ?? '').matchAll(/<license>([\s\S]*?)<\/license>/g)]
    .map(([, l]) => ({ name: text(tag(l, 'name')) ?? '', url: text(tag(l, 'url')) ?? '' }))
    .filter((l) => l.name !== '');

/** Archives embarquées de la version (ni sources, ni documentation, ni variante de débogage). */
const archivesOf = (files) =>
  files
    .filter((f) => /\.(aar|jar)$/.test(f) && !/-(sources|javadoc|debug)\.(aar|jar)$/.test(f))
    .sort();

/** Plateforme sans code : POM `packaging pom`, ou métadonnées Gradle qui redirigent (KMP). */
const isPlatform = ({ xml, files, parts }) => {
  if (/<packaging>\s*pom\s*<\/packaging>/.test(xml.replace(/<parent>[\s\S]*?<\/parent>/, ''))) {
    return true;
  }
  const module = files.find((f) => f.endsWith(`/${parts[1]}-${parts[2]}.module`));
  try {
    const variants = module ? JSON.parse(readFileSync(module, 'utf8')).variants : [];
    return Array.isArray(variants) && variants.some((v) => v?.['available-at']);
  } catch {
    return false;
  }
};

const unzip = (args) => execFileSync('unzip', args, { encoding: 'utf8', maxBuffer: 1 << 26 });

const listing = (archive) => unzip(['-Z1', archive]).split('\n');

/** Entrées d'archive qui vérifient le motif, triées par chemin, avec leur texte. */
const entriesMatching = (archive, pattern) =>
  listing(archive)
    .filter((entry) => pattern.test(entry))
    .sort()
    .map((entry) => ({
      entry,
      text: unzip(['-p', archive, entry]).replace(/\r\n?/g, '\n').trim(),
    }));

/** Dossier d'une entrée d'archive (« a/b/NOTICE » → « a/b/ »). */
const dirOf = (entry) => entry.slice(0, entry.lastIndexOf('/') + 1);

/** NOTICE et LICENSE qui citent la MPL (hors du fichier accepté) ou une licence refusée (§7). */
const scanDocuments = (coord, documents, expected) =>
  documents.flatMap(({ entry, text: body }) => {
    if (MPL_MENTION.test(body)) {
      const accepted = expected.some(
        (f) => f.license === 'MPL-2.0' && dirOf(f.entry) === dirOf(entry),
      );
      return accepted ? [] : [`${coord} : ${entry} cite la MPL, fichier non accepté au §7`];
    }
    return REFUSED_TEXT.test(body) ? [`${coord} : ${entry} cite une licence refusée (§7)`] : [];
  });

/** Registre { licences: texte par identifiant, libraries } et erreurs, sur des dépôts donnés. */
const buildNatives = ({ coords, repos, sdkText, mplText, embedded = EMBEDDED_FILES }) => {
  const errors = [];
  const libraries = [];
  const licences = {};
  const seen = new Set();
  for (const coord of coords) {
    const chain = pomChain(repos, coord);
    if (chain.length === 0) {
      errors.push(`${coord} : POM introuvable`);
      continue;
    }
    const archives = archivesOf(chain[0].files);
    if (archives.length === 0) {
      if (!isPlatform(chain[0])) errors.push(`archive introuvable : ${coord}`);
      continue;
    }
    const { id, error } = decide(
      coord,
      licencesOf(chain.find((p) => licencesOf(p.xml).length)?.xml ?? ''),
    );
    if (error) {
      errors.push(error);
      continue;
    }
    const [group, artifact, version] = coord.split(':');
    const holder = holderOf(
      coord,
      chain.map((p) => p.xml),
    );
    if (TEMPLATES[id] && !holder) errors.push(`${coord} : titulaire introuvable (${id})`);
    const notices = archives.flatMap((a) => entriesMatching(a, NOTICE_ENTRY));
    const licenceFiles = archives.flatMap((a) => entriesMatching(a, LICENSE_ENTRY));
    const notice = notices.map((n) => n.text).join('\n\n');
    // Fichiers sous une autre licence (§7, Q1 du 097) : attendus présents, seuls cités.
    const expected = embedded.filter((f) => f.library === `${group}:${artifact}`);
    errors.push(...scanDocuments(coord, [...notices, ...licenceFiles], expected));
    const entries = expected.length > 0 ? archives.flatMap(listing) : [];
    for (const f of expected.filter((x) => entries.includes(x.entry))) {
      seen.add(f);
      libraries.push({ name: `${group}:${artifact}/${f.entry}`, version, license: f.license });
      if (f.license === 'MPL-2.0') licences[f.license] = mplText;
    }
    const apache = licenceFiles.find((t) => APACHE_TEXT.test(t.text));
    if (id === 'Apache-2.0' && licences[id] === undefined && apache) licences[id] = apache.text;
    if (id === 'Android-SDK-License') licences[id] = sdkText;
    if (TEMPLATES[id]) licences[id] = TEMPLATES[id];
    libraries.push({
      name: `${group}:${artifact}`,
      version,
      license: id,
      ...(holder ? { holder } : {}),
      ...(notice ? { notice } : {}),
    });
  }
  for (const f of embedded.filter((x) => !seen.has(x))) {
    errors.push(`${f.library}/${f.entry} : fichier accepté (${f.license}) absent`);
  }
  for (const id of new Set(libraries.map((l) => l.license))) {
    if (!licences[id]) errors.push(`${id} : texte introuvable`);
  }
  libraries.sort(
    (a, b) => a.name.localeCompare(b.name, 'en') || a.version.localeCompare(b.version),
  );
  const sorted = Object.fromEntries(
    Object.entries(licences).sort(([a], [b]) => a.localeCompare(b)),
  );
  return { registry: { licences: sorted, libraries }, errors };
};

/** Dépôts : cache Gradle, puis dépôts Maven embarqués par les modules (node_modules). */
const repositories = () => {
  const gradleHome = process.env.GRADLE_USER_HOME ?? join(homedir(), '.gradle');
  const repos = [{ root: join(gradleHome, 'caches/modules-2/files-2.1'), layout: 'gradle' }];
  const modules = join(ROOT, 'node_modules');
  for (const name of readdirSync(modules).sort()) {
    const dirs = name.startsWith('@')
      ? readdirSync(join(modules, name)).map((sub) => join(modules, name, sub))
      : [join(modules, name)];
    for (const dir of dirs) {
      const repo = join(dir, 'local-maven-repo');
      if (existsSync(repo)) repos.push({ root: repo, layout: 'maven' });
    }
  }
  return repos;
};

/** Texte de l'Android SDK License de la plateforme de compilation, ou l'erreur. */
const sdkTextFor = (tree) => {
  try {
    const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
    return { sdkText: sdkLicenceText(sdk, parseCompileSdk(tree)) };
  } catch (error) {
    return { sdkError: error.message };
  }
};

const main = (check) => {
  const android = join(ROOT, 'android');
  const tree = execFileSync(
    join(android, 'gradlew'),
    [':app:dependencies', '--configuration', 'releaseRuntimeClasspath', '--no-daemon', '-q'],
    { cwd: android, encoding: 'utf8', maxBuffer: 1 << 26 },
  );
  const parsed = parseDependencies(tree);
  const { sdkText, sdkError } = sdkTextFor(tree);
  const { registry, errors } = buildNatives({
    coords: parsed.coords,
    repos: repositories(),
    sdkText,
    mplText: mplLicenceText(ROOT),
  });
  errors.unshift(...parsed.errors, ...(sdkError ? [sdkError] : []));
  if (parsed.coords.length === 0) errors.push('arbre des dépendances vide');
  if (errors.length > 0) {
    console.error(
      `Bibliothèques Android refusées ou incomplètes (CONFORMITE §7) : ${errors.length}`,
    );
    for (const e of errors) console.error(`- ${e}`);
    return 1;
  }
  const json = serialize(registry);
  const count = registry.libraries.length;
  if (check) {
    if (!existsSync(OUTPUT) || readFileSync(OUTPUT, 'utf8') !== json) {
      console.error(
        'src/config/licences-natives.json n’est plus à jour : node scripts/licences-natives.js',
      );
      return 1;
    }
    console.log(`Registre des bibliothèques Android à jour : ${count} lignes`);
    return 0;
  }
  writeFileSync(OUTPUT, json);
  console.log(`Registre des bibliothèques Android écrit : ${count} lignes`);
  return 0;
};

if (require.main === module) {
  process.exitCode = main(process.argv.includes('--check'));
}

module.exports = { buildNatives };
