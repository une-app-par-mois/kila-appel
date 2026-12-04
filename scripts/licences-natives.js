#!/usr/bin/env node
// Registre des bibliothèques Android du binaire (EX-42, CONFORMITE §7 et §8), généré, jamais écrit
// à la main : arbre `releaseRuntimeClasspath` de Gradle, licence lue dans les POM (cache Gradle et
// dépôts Maven locaux des modules), fichiers NOTICE lus dans les archives.
// Usage : node scripts/licences-natives.js          écrit src/config/licences-natives.json
//         node scripts/licences-natives.js --check  échoue si le fichier n'est plus à jour (CI)
// Prérequis : projet natif généré (`expo prebuild`) dans android/. Échoue (code 1) sur une licence
// refusée ou inconnue, sur une Android SDK License hors des 8 bibliothèques nommées au §7, sur une
// NOTICE qui cite la MPL hors du fichier accepté, et si ce fichier disparaît (§7).
// Commandes lancées sans shell (execFileSync), noms d'entrée d'archive filtrés avant `unzip`.
const { execFileSync } = require('node:child_process');
const { existsSync, readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { homedir } = require('node:os');
const {
  NAMES,
  NAMES_BY_URL,
  REFUSED,
  SDK_LICENSED,
  EMBEDDED_FILES,
  TEMPLATES,
  sdkLicenceText,
  mplLicenceText,
} = require('./licences-textes');

const ROOT = join(__dirname, '..');
const OUTPUT = join(ROOT, 'src/config/licences-natives.json');

// Entrées d'archive lues : NOTICE partout (okhttp en range une hors de META-INF), LICENSE dans
// META-INF ; caractères sûrs seulement, car `unzip` lit un nom d'entrée comme un motif.
const NOTICE_ENTRY = /^[\w./-]*(^|\/)NOTICE(\.txt|\.md)?$/i;
const LICENSE_ENTRY = /^META-INF\/[\w./-]*LICEN[CS]E(\.txt)?$/i;
const APACHE_TEXT = /Apache License[\s\S]*Version 2\.0, January 2004/;
const MPL_MENTION = /Mozilla Public License|\bMPL\b/i;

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
const buildNatives = ({ coords, repos, sdkText, mplText, embedded = EMBEDDED_FILES }) => {
  const errors = [];
  const libraries = [];
  const licences = {};
  const seen = new Set();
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
    const notices = archives.flatMap((a) => entriesMatching(a, NOTICE_ENTRY));
    const notice = notices.map((n) => n.text).join('\n\n');
    // Fichiers sous une autre licence (§7, Q1 du 097) : attendus présents, seuls cités par une NOTICE.
    const expected = embedded.filter((f) => f.library === `${group}:${artifact}`);
    for (const n of notices.filter((x) => MPL_MENTION.test(x.text))) {
      const listed = expected.some(
        (f) => f.license === 'MPL-2.0' && dirOf(f.entry) === dirOf(n.entry),
      );
      if (!listed) errors.push(`${coord} : ${n.entry} cite la MPL, fichier non accepté au §7`);
    }
    const entries = expected.length > 0 ? archives.flatMap(listing) : [];
    for (const f of expected.filter((x) => entries.includes(x.entry))) {
      seen.add(f);
      libraries.push({ name: `${group}:${artifact}/${f.entry}`, version, license: f.license });
      if (f.license === 'MPL-2.0') licences[f.license] = mplText;
    }
    if (id === 'Apache-2.0' && licences[id] === undefined) {
      const found = archives
        .flatMap((a) => entriesMatching(a, LICENSE_ENTRY))
        .find((t) => APACHE_TEXT.test(t.text));
      if (found) licences[id] = found.text;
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

/** Contenu du fichier : comparé tel quel par --check. */
const serialize = (registry) => `${JSON.stringify(registry, null, 2)}\n`;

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
    mplText: mplLicenceText(),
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
