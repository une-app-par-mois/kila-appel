#!/usr/bin/env node
// Registre des bibliothèques Android du binaire (EX-42, CONFORMITE §7 et §8), généré, jamais écrit
// à la main : arbre `releaseRuntimeClasspath` de Gradle, licence lue dans les POM (cache Gradle et
// dépôts Maven locaux des modules), fichiers NOTICE lus dans les archives.
// Usage : node scripts/licences-natives.js          écrit src/config/licences-natives.json
//         node scripts/licences-natives.js --check  échoue si le fichier n'est plus à jour (CI)
// Prérequis : projet natif généré (`expo prebuild`) dans android/. Échoue (code 1) sur une licence
// refusée ou inconnue, et sur une Android SDK License hors des 8 bibliothèques nommées au §7.
// Commandes lancées sans shell (execFileSync), noms d'entrée d'archive filtrés avant `unzip`.
const { execFileSync } = require('node:child_process');
const { existsSync, readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { homedir } = require('node:os');
const { TEMPLATES } = require('./licences-textes');

const ROOT = join(__dirname, '..');
const OUTPUT = join(ROOT, 'src/config/licences-natives.json');

/** Table fermée : nom de licence d'un POM → identifiant du §7. Tout autre nom est inconnu. */
const NAMES = {
  'apache-2.0': 'Apache-2.0',
  'apache-2': 'Apache-2.0',
  'apache 2.0': 'Apache-2.0',
  'apache license 2.0': 'Apache-2.0',
  'apache license, version 2.0': 'Apache-2.0',
  'the apache license, version 2.0': 'Apache-2.0',
  'the apache software license, version 2.0': 'Apache-2.0',
  mit: 'MIT',
  'mit license': 'MIT',
  'the mit license': 'MIT',
  'bsd-3-clause': 'BSD-3-Clause',
  'android software development kit license': 'Android-SDK-License',
};
/** Noms ambigus, reconnus seulement avec l'adresse de leur texte (vérifiée à la main). */
const NAMES_BY_URL = {
  'bsd license https://github.com/boltsframework/bolts-android/blob/master/license': 'BSD-3-Clause',
};
const REFUSED = /\b(A?GPL|LGPL|GNU|SSPL|MPL|Mozilla|EPL|Eclipse Public|CDDL|EUPL|CC-BY-SA)/i;
/** CONFORMITE §7 : Android SDK License acceptée pour ces 8 bibliothèques et elles seulement. */
const SDK_LICENSED = new Set([
  'com.google.android.gms:play-services-base',
  'com.google.android.gms:play-services-basement',
  'com.google.android.gms:play-services-tasks',
  'com.google.android.gms:play-services-stats',
  'com.google.android.gms:play-services-cloud-messaging',
  'com.google.firebase:firebase-iid-interop',
  'com.google.firebase:firebase-measurement-connector',
  'com.android.installreferrer:installreferrer',
]);
// Entrées d'archive lues : NOTICE partout (okhttp en range une hors de META-INF), LICENSE dans
// META-INF ; caractères sûrs seulement, car `unzip` lit un nom d'entrée comme un motif.
const NOTICE_ENTRY = /^[\w./-]*(^|\/)NOTICE(\.txt|\.md)?$/i;
const LICENSE_ENTRY = /^META-INF\/[\w./-]*LICEN[CS]E(\.txt)?$/i;
const APACHE_TEXT = /Apache License[\s\S]*Version 2\.0, January 2004/;

/** Coordonnées « groupe:artefact:version » retenues par Gradle, triées, sans projet ni contrainte. */
const parseDependencies = (tree) => {
  const coords = new Set();
  for (const line of tree.split('\n')) {
    const match = line.match(/[+\\]--- (\S+)(?: -> (\S+))?(?: \((\*|c|n)\))?\s*$/);
    if (!match || match[1] === 'project' || match[3] === 'c' || match[3] === 'n') continue;
    const [requested, target] = [match[1], match[2]];
    const [group, artifact] = requested.split(':');
    if (!target) coords.add(requested);
    else if (target.includes(':')) coords.add(target);
    else coords.add(`${group}:${artifact}:${target}`);
  }
  return [...coords].sort();
};

const norm = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase();

/** Identifiant du §7 pour une licence de POM, ou null si le nom n'est pas dans la table. */
const licenceIdOf = ({ name, url }) =>
  NAMES[norm(name)] ?? NAMES_BY_URL[`${norm(name)} ${norm(url)}`] ?? null;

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

/** Fichiers de la version : premier dépôt qui contient son POM. */
const filesOf = (repos, coord) => {
  const parts = coord.split(':');
  for (const repo of repos) {
    const files = versionDirs(repo, parts).flatMap((dir) =>
      readdirSync(dir).map((name) => join(dir, name)),
    );
    const pom = files.find((f) => f.endsWith(`${parts[1]}-${parts[2]}.pom`));
    if (pom) return { pom, files };
  }
  return null;
};

/** Licences et titulaire d'un POM, ceux du parent quand le POM n'en déclare pas. */
const pomInfo = (repos, coord, depth = 0) => {
  const found = filesOf(repos, coord);
  if (!found) return null;
  const xml = readFileSync(found.pom, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const licences = [...(tag(xml, 'licenses') ?? '').matchAll(/<license>([\s\S]*?)<\/license>/g)]
    .map(([, l]) => ({ name: text(tag(l, 'name')) ?? '', url: text(tag(l, 'url')) ?? '' }))
    .filter((l) => l.name !== '');
  const organization = tag(xml, 'organization');
  const developers = [...(tag(xml, 'developers') ?? '').matchAll(/<name>([^<]*)<\/name>/g)];
  const holder =
    text(tag(organization ?? '', 'name') ?? organization) ??
    ([...new Set(developers.map(([, n]) => n.trim()))].join(', ') || undefined);
  const parent = tag(xml, 'parent');
  if ((licences.length === 0 || !holder) && parent && depth < 10) {
    const up = pomInfo(
      repos,
      ['groupId', 'artifactId', 'version'].map((k) => text(tag(parent, k))).join(':'),
      depth + 1,
    );
    if (up) {
      return {
        licences: licences.length > 0 ? licences : up.licences,
        holder: holder ?? up.holder,
        files: found.files,
      };
    }
  }
  return { licences, holder, files: found.files };
};

/** Archives embarquées de la version (ni sources, ni documentation, ni variante de débogage). */
const archivesOf = (files) =>
  files
    .filter((f) => /\.(aar|jar)$/.test(f) && !/-(sources|javadoc|debug)\.(aar|jar)$/.test(f))
    .sort();

const unzip = (args) => execFileSync('unzip', args, { encoding: 'utf8', maxBuffer: 1 << 26 });

/** Textes des entrées d'archive qui vérifient le motif, triées par chemin. */
const entriesMatching = (archive, pattern) =>
  unzip(['-Z1', archive])
    .split('\n')
    .filter((entry) => pattern.test(entry))
    .sort()
    .map((entry) => unzip(['-p', archive, entry]).replace(/\r\n?/g, '\n').trim());

/** Identifiant retenu parmi les licences du POM (une double licence passe si l'une passe). */
const decide = (coord, licences) => {
  const ids = licences.map(licenceIdOf);
  const accepted = ids.find((id) => id !== null);
  if (accepted) {
    const [group, artifact] = coord.split(':');
    if (accepted === 'Android-SDK-License' && !SDK_LICENSED.has(`${group}:${artifact}`)) {
      return { error: `${coord} : Android SDK License, bibliothèque non nommée au §7` };
    }
    return { id: accepted };
  }
  const names = licences.map((l) => l.name).join(' | ') || 'aucune licence déclarée';
  if (licences.some((l) => REFUSED.test(l.name))) return { error: `${coord} : refusée (${names})` };
  return { error: `${coord} : licence inconnue (${names})` };
};

/** Registre { licences: texte par identifiant, libraries } et erreurs, sur des dépôts donnés. */
const buildNatives = ({ coords, repos, sdkText }) => {
  const errors = [];
  const libraries = [];
  const licences = {};
  for (const coord of coords) {
    const info = pomInfo(repos, coord);
    if (!info) {
      errors.push(`${coord} : POM introuvable`);
      continue;
    }
    const archives = archivesOf(info.files);
    if (archives.length === 0) continue; // plateforme Maven (BOM) : aucun code embarqué
    const { id, error } = decide(coord, info.licences);
    if (error) {
      errors.push(error);
      continue;
    }
    const [group, artifact, version] = coord.split(':');
    const notice = archives.flatMap((a) => entriesMatching(a, NOTICE_ENTRY)).join('\n\n');
    if (id === 'Apache-2.0' && licences[id] === undefined) {
      const found = archives
        .flatMap((a) => entriesMatching(a, LICENSE_ENTRY))
        .find((t) => APACHE_TEXT.test(t));
      if (found) licences[id] = found;
    }
    if (id === 'Android-SDK-License') licences[id] = sdkText;
    if (TEMPLATES[id]) licences[id] = TEMPLATES[id];
    libraries.push({
      name: `${group}:${artifact}`,
      version,
      license: id,
      ...(info.holder ? { holder: info.holder } : {}),
      ...(notice ? { notice } : {}),
    });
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

/** Contenu du fichier : comparé tel quel par --check. */
const serialize = (registry) => `${JSON.stringify(registry, null, 2)}\n`;

/** Texte de l'Android SDK License, lu dans le SDK installé (fiche d'une plateforme). */
const sdkLicenceText = () => {
  const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
  const platforms = sdk ? join(sdk, 'platforms') : '';
  for (const name of existsSync(platforms) ? readdirSync(platforms).sort() : []) {
    const file = join(platforms, name, 'package.xml');
    if (!existsSync(file)) continue;
    const xml = readFileSync(file, 'utf8');
    const found = xml.match(/<license id="android-sdk-license"[^>]*>([\s\S]*?)<\/license>/)?.[1];
    if (found) {
      const entities = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
      return found.replace(/&(lt|gt|quot|apos|amp);/g, (_, e) => entities[e]).trim();
    }
  }
  return undefined;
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

const main = (check) => {
  const android = join(ROOT, 'android');
  const tree = execFileSync(
    join(android, 'gradlew'),
    [':app:dependencies', '--configuration', 'releaseRuntimeClasspath', '--no-daemon', '-q'],
    { cwd: android, encoding: 'utf8', maxBuffer: 1 << 26 },
  );
  const coords = parseDependencies(tree);
  const { registry, errors } = buildNatives({
    coords,
    repos: repositories(),
    sdkText: sdkLicenceText(),
  });
  if (coords.length === 0) errors.push('arbre des dépendances vide');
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
    console.log(`Registre des bibliothèques Android à jour : ${count} bibliothèques`);
    return 0;
  }
  writeFileSync(OUTPUT, json);
  console.log(`Registre des bibliothèques Android écrit : ${count} bibliothèques`);
  return 0;
};

if (require.main === module) {
  process.exitCode = main(process.argv.includes('--check'));
}

module.exports = { parseDependencies, licenceIdOf, buildNatives, serialize };
