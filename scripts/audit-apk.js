#!/usr/bin/env node
// Audit du binaire Android construit, pas du manifeste source (SEC-02, ABS-01, ABS-07).
// Usage : node scripts/audit-apk.js <fichier.apk|fichier.aab> (AAB : scripts/audit-aab.js, 098)
// Compare `aapt2 dump permissions` à config/permissions-attendues.txt, son paquet à celui de
// app.json (EX-44, ticket 106b), et vérifie le manifeste
// compilé (allowBackup=false, aucun lien profond, aucun composant Firebase ni datatransport,
// composants gms limités à config/composants-google-attendus.txt, méta-données de la WebView).
// Échoue (code 1) au moindre écart.
const { execFileSync } = require('node:child_process');
const { existsSync, readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { withAuditable } = require('./audit-aab');

const INTERNET = 'android.permission.INTERNET';
const ANDROID_NS = 'http://schemas.android.com/apk/res/android';

/** Liste figée : une permission par ligne ; `#` commente. */
const parseExpected = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));

/** Noms lus sur les lignes `package:` de `aapt2 dump permissions` (une seule attendue). */
const packageLines = (dump) => [...dump.matchAll(/^package: ?(.*)$/gm)].map((m) => m[1].trim());

/** Écarts entre les permissions du binaire et la liste attendue. */
const auditPermissions = (dump, expected) => {
  if (packageLines(dump).length === 0) return ['Sortie aapt2 illisible'];
  const actual = [...dump.matchAll(/^uses-permission(?:-sdk-23)?: name='([^']+)'/gm)].map(
    (m) => m[1],
  );
  if (actual.includes(INTERNET)) return ['INTERNET interdite (ABS-01)'];
  return [
    ...actual.filter((p) => !expected.includes(p)).map((p) => `Permission non attendue : ${p}`),
    ...expected.filter((p) => !actual.includes(p)).map((p) => `Permission attendue absente : ${p}`),
  ];
};

/** Paquet attendu : `expo.android.package` de app.json, jamais une valeur en dur (EX-44). */
const expectedPackage = () =>
  JSON.parse(readFileSync(join(__dirname, '..', 'app.json'), 'utf8')).expo.android.package;

/**
 * EX-44 : le paquet du binaire (ligne `package:` de `aapt2 dump permissions`) doit être le
 * paquet attendu, sinon le binaire ne met pas à jour l'appli publiée. Échec fermé.
 */
const auditPackage = (dump, expected) => {
  if (!expected) return ['Paquet attendu absent (expo.android.package de app.json)'];
  const lines = packageLines(dump);
  if (lines.length > 1) return ['Plusieurs lignes package dans la sortie aapt2'];
  const actual = lines[0];
  if (!actual) return ['Paquet du binaire absent'];
  return actual === expected
    ? []
    : [`Paquet du binaire différent de app.json : ${actual} (attendu ${expected})`];
};

// ABS-01 : composants refusés dans le binaire (décision datée du porteur du 2026-11-27,
// ticket 026). Firebase et datatransport sont retirés par plugins/withoutFirebase.js.
const COMPONENT_TAGS = new Set(['activity', 'activity-alias', 'service', 'receiver', 'provider']);
const FORBIDDEN_PREFIXES = ['com.google.firebase.', 'com.google.android.datatransport.'];
const GMS_PREFIX = 'com.google.android.gms.';
const MESSAGING_ACTIONS = new Set([
  'com.google.firebase.MESSAGING_EVENT',
  'com.google.android.c2dm.intent.RECEIVE',
]);

/**
 * Valeur d'un attribut android: sur une ligne `A:` : littérale ("…") ou référence (@0x7f…).
 * Analyse par comparaison de chaînes, sans motif construit : l'espace de noms est comparé
 * tel quel, ses points ne valent que des points.
 */
const attribute = (line, name) => {
  const prefix = `A: ${ANDROID_NS}:${name}(0x`;
  const text = line.trimStart();
  if (!text.startsWith(prefix)) return undefined;
  const rest = text.slice(prefix.length);
  const close = rest.indexOf(')=');
  if (close < 1 || !/^[0-9a-f]+$/.test(rest.slice(0, close))) return undefined;
  const value = rest.slice(close + 2);
  const end = value.indexOf('"', 1);
  if (value.startsWith('"') && end > 0) return value.slice(1, end);
  const token = value.split(/\s/, 1)[0];
  return token === '' ? undefined : token;
};

// Attributs lus sur un composant ; targetActivity n'existe que sur un activity-alias.
const COMPONENT_ATTRIBUTES = ['name', 'exported', 'targetActivity'];
const isReference = (value) => value?.startsWith('@') === true;

/** Écarts d'un nom de classe : préfixes refusés, composant gms hors liste ou exporté. */
const classProblems = (className, exported, allowedGoogle) => {
  if (FORBIDDEN_PREFIXES.some((prefix) => className.startsWith(prefix))) {
    return [`Composant Firebase ou datatransport : ${className}`];
  }
  if (!className.startsWith(GMS_PREFIX)) return [];
  if (!allowedGoogle.includes(className)) {
    return [`Composant Google Play services non attendu : ${className}`];
  }
  return exported === 'true' ? [`Composant Google Play services exporté : ${className}`] : [];
};

/**
 * Écarts des composants déclarés. Une référence de ressource (@0x…) ne se lit pas sans la
 * table des ressources : elle est refusée (échec fermé).
 */
const componentProblems = (components, allowedGoogle) =>
  components.flatMap((component) => {
    const { tag, name, exported, targetActivity } = component;
    const owner = name === undefined || isReference(name) ? `d’un ${tag}` : `de ${name}`;
    const references = COMPONENT_ATTRIBUTES.filter((a) => isReference(component[a])).map(
      (a) => `Référence de ressource refusée : android:${a} ${owner}`,
    );
    const classes = [name, targetActivity].filter((c) => c !== undefined && !isReference(c));
    return [...references, ...classes.flatMap((c) => classProblems(c, exported, allowedGoogle))];
  });

/**
 * Écarts du manifeste compilé (`aapt2 dump xmltree --file AndroidManifest.xml`).
 * `allowedGoogle` : composants gms permis (config/composants-google-attendus.txt).
 */
const auditManifest = (xmltree, allowedGoogle = []) => {
  const problems = [];
  // Sauvegarde système : seul l'attribut porté par <application> compte ; absent, l'audit échoue.
  let allowBackup;
  // Un lien profond entrant est un android:scheme sous un intent-filter. Celui d'un bloc
  // <queries> sert seulement à voir les navigateurs installés : il n'ouvre aucune entrée.
  const stack = [];
  const components = [];
  for (const line of xmltree.split('\n')) {
    const depth = line.length - line.trimStart().length;
    const element = line.match(/^\s*E: ([\w-]+)/);
    if (element) {
      while (stack.length > 0 && stack[stack.length - 1].depth >= depth) stack.pop();
      const entry = { depth, element: element[1] };
      stack.push(entry);
      if (COMPONENT_TAGS.has(entry.element)) {
        entry.component = { tag: entry.element };
        components.push(entry.component);
      }
      continue;
    }
    // Un attribut appartient au dernier élément ouvert.
    const top = stack[stack.length - 1];
    if (top?.element === 'application') {
      allowBackup = attribute(line, 'allowBackup') ?? allowBackup;
    }
    const inIntentFilter = stack.some((e) => e.element === 'intent-filter');
    const scheme = attribute(line, 'scheme');
    if (scheme !== undefined && inIntentFilter) problems.push(`Lien profond déclaré : ${scheme}`);
    if (top?.component) {
      for (const a of COMPONENT_ATTRIBUTES)
        top.component[a] = attribute(line, a) ?? top.component[a];
    }
    const name = attribute(line, 'name');
    if (top?.element === 'action' && inIntentFilter && MESSAGING_ACTIONS.has(name)) {
      problems.push(`Intent-filter de messagerie : ${name}`);
    }
  }
  if (allowBackup !== 'false') problems.unshift('allowBackup doit valoir false');
  return [...problems, ...componentProblems(components, allowedGoogle)];
};

// ABS-01 : méta-données de la WebView d'Android posées par plugins/withoutWebViewMetrics.js
// (décision du porteur du 2026-11-28, ticket 038). Valeur attendue : booléen littéral.
const WEBVIEW_METADATA = [
  { name: 'android.webkit.WebView.MetricsOptOut', value: 'true' },
  { name: 'android.webkit.WebView.EnableSafeBrowsing', value: 'false' },
];

/** Valeur d'un attribut sans guillemets (booléen, entier, référence) ; une chaîne garde les siens. */
const typedValue = (line, name) => {
  const value = attribute(line, name);
  if (value === undefined) return undefined;
  const text = line.trimStart();
  return text.slice(text.indexOf(')=') + 2).startsWith('"') ? `"${value}"` : value;
};

/**
 * Écarts des méta-données WebView : chacune présente une seule fois, enfant direct de
 * <application>, de valeur booléenne littérale ; une chaîne "true", une référence ou un entier
 * sont refusés. Une meta-data nommée par référence ne se lit pas : refusée (échec fermé).
 */
const auditWebViewMetadata = (xmltree) => {
  const stack = [];
  const entries = [];
  for (const line of xmltree.split('\n')) {
    const depth = line.length - line.trimStart().length;
    const element = line.match(/^\s*E: ([\w-]+)/);
    if (element) {
      while (stack.length > 0 && stack[stack.length - 1].depth >= depth) stack.pop();
      const parent = stack[stack.length - 1]?.element;
      const entry = { depth, element: element[1] };
      if (entry.element === 'meta-data') {
        entry.meta = { parent };
        entries.push(entry.meta);
      }
      stack.push(entry);
      continue;
    }
    // Un attribut appartient au dernier élément ouvert.
    const meta = stack[stack.length - 1]?.meta;
    if (meta) {
      meta.name = attribute(line, 'name') ?? meta.name;
      meta.value = typedValue(line, 'value') ?? meta.value;
    }
  }
  const references = entries
    .filter((m) => isReference(m.name))
    .map(() => 'Référence de ressource refusée : android:name d’une meta-data');
  return [
    ...references,
    ...WEBVIEW_METADATA.flatMap(({ name, value }) => {
      const found = entries.filter((m) => m.name === name);
      if (found.length === 0) return [`Méta-donnée WebView absente : ${name}`];
      return [
        ...(found.length > 1 ? [`Méta-donnée WebView en double : ${name}`] : []),
        ...(found.some((m) => m.parent !== 'application')
          ? [`Méta-donnée WebView hors de application : ${name}`]
          : []),
        ...(found.some((m) => m.value !== value)
          ? [`Méta-donnée WebView : ${name} doit valoir le booléen ${value}`]
          : []),
      ];
    }),
  ];
};

/** Plus haute version stable (x.y.z), en ordre numérique ; les rc et autres dossiers sont ignorés. */
const latestVersion = (names) =>
  names
    .filter((n) => /^\d+\.\d+\.\d+$/.test(n))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .pop();

/** aapt2 : variable AAPT2, sinon la version la plus récente des build-tools du SDK Android. */
const findAapt2 = () => {
  if (process.env.AAPT2) return process.env.AAPT2;
  const tools = join(process.env.ANDROID_HOME ?? '', 'build-tools');
  const latest = latestVersion(existsSync(tools) ? readdirSync(tools) : []);
  if (!latest) throw new Error('aapt2 introuvable : définir AAPT2 ou ANDROID_HOME');
  return join(tools, latest, 'aapt2');
};

/**
 * Écarts d'un APK lu par `run` (aapt2) ; `readList` donne une liste figée de config/,
 * `packageName` le paquet attendu (app.json par défaut). Renvoie aussi la sortie des
 * permissions, affichée par le journal du build.
 */
const auditBinary = (apk, run, readList, packageName = expectedPackage()) => {
  const dump = run('dump', 'permissions', apk);
  const xmltree = run('dump', 'xmltree', '--file', 'AndroidManifest.xml', apk);
  const problems = [
    ...auditPackage(dump, packageName),
    ...auditPermissions(dump, readList('permissions-attendues.txt')),
    ...auditManifest(xmltree, readList('composants-google-attendus.txt')),
    ...auditWebViewMetadata(xmltree),
  ];
  return { dump, problems };
};

const main = (binary) => {
  if (!binary || !existsSync(binary)) {
    console.error('Usage : node scripts/audit-apk.js <fichier.apk|fichier.aab>');
    return 1;
  }
  const aapt2 = findAapt2();
  // Arguments passés sans shell : aucun risque d'injection par le nom du fichier.
  const run = (...args) => execFileSync(aapt2, args, { encoding: 'utf8' });
  const readList = (file) =>
    parseExpected(readFileSync(join(__dirname, '..', 'config', file), 'utf8'));
  const { dump, problems } = withAuditable(binary, (apk) => auditBinary(apk, run, readList));
  console.log(dump);
  if (problems.length > 0) {
    console.error(`Audit du binaire : ${problems.length} écart(s)`);
    for (const p of problems) console.error(`- ${p}`);
    return 1;
  }
  console.log('Audit du binaire : conforme (SEC-02)');
  return 0;
};

if (require.main === module) {
  process.exitCode = main(process.argv[2]);
}

module.exports = {
  auditBinary,
  auditManifest,
  auditPackage,
  auditPermissions,
  auditWebViewMetadata,
  expectedPackage,
  latestVersion,
  parseExpected,
};
