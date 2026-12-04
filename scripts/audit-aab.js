#!/usr/bin/env node
// SEC-02 sur l'AAB de version (ticket 098). aapt2 ne lit pas un AAB, dont le module `base`
// range son manifeste sous base/manifest/ : il est reconstitué en APK au format protobuf
// (manifeste, resources.pb et res/ à la racine), que `aapt2 dump` sait lire. Outils du système
// seulement (unzip, zip) : pas de bundletool, qui serait une nouvelle dépendance (décision du
// porteur du 2026-12-04, Q5 a). Le dossier temporaire est effacé dans tous les cas.
// Limite : seul le module base est audité ; un AAB qui en contient un autre est refusé.
//
// SEC-14 : `node scripts/audit-aab.js <fichier.aab> <empreinte SHA-256>` vérifie la signature
// (jarsigner) et le signataire (keytool) : un seul, la clé d'envoi, jamais une clé de débogage.
const { execFileSync } = require('node:child_process');
const { mkdtempSync, renameSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

// Entrées du module base utiles à l'audit ; le code (dex) et les bibliothèques n'y servent pas.
const BASE_ENTRIES = ['base/manifest/AndroidManifest.xml', 'base/resources.pb', 'base/res/*'];
// Dossiers de la racine d'un AAB qui ne sont pas des modules.
const NOT_MODULES = new Set(['base', 'BUNDLE-METADATA', 'META-INF']);

/** Lance un outil sans shell ; l'erreur nomme l'étape, stderr de l'outil reste visible. */
const run = (step, tool, args, options = {}) => {
  try {
    return execFileSync(tool, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
      ...options,
    });
  } catch (error) {
    throw new Error(`SEC-02 : échec de ${step} (${tool}, code ${error.status})`);
  }
};

/** Dossiers de la racine de l'AAB autres que base : modules que l'audit ne lit pas. */
const extraModules = (entries) => [
  ...new Set(
    entries
      .filter((e) => e.includes('/'))
      .map((e) => e.slice(0, e.indexOf('/')))
      .filter((dir) => !NOT_MODULES.has(dir)),
  ),
];

/** Reconstitue le module base de l'AAB en APK protobuf dans `dir` ; renvoie son chemin. */
const bundleToApk = (aab, dir) => {
  const entries = run('la liste des entrées de l’AAB', 'unzip', ['-Z1', aab]).split('\n');
  const others = extraModules(entries);
  if (others.length > 0) throw new Error(`SEC-02 : module non audité : ${others.join(', ')}`);
  // unzip échoue si le manifeste ou la table manque.
  run('l’extraction du module base', 'unzip', ['-q', aab, ...BASE_ENTRIES, '-d', dir]);
  const base = join(dir, 'base');
  renameSync(join(base, 'manifest', 'AndroidManifest.xml'), join(base, 'AndroidManifest.xml'));
  const apk = join(dir, 'base.apk');
  const files = ['AndroidManifest.xml', 'resources.pb', 'res'];
  run('la reconstitution de l’APK', 'zip', ['-q', '-r', apk, ...files], { cwd: base });
  return apk;
};

/** Applique `audit` au binaire : un APK tel quel, un AAB par son module base reconstitué. */
const withAuditable = (file, audit) => {
  if (!file.endsWith('.aab')) return audit(file);
  const dir = mkdtempSync(join(tmpdir(), 'kila-aab-'));
  try {
    return audit(bundleToApk(file, dir));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

// SEC-14 : avertissements de jarsigner (sortie anglaise, JDK 17) qui suivent pourtant
// « jar verified. » avec le code 0. Une clé d'envoi est auto-signée : -strict est exclu.
// Libellés relevés avec le jarsigner du JDK 17.0.21 : clé RSA de 1024 bits (« …keysize of 1024
// which is considered a security risk… »), SHA-1 (« …signed with a weak algorithm… »).
const SIGNATURE_WARNINGS = [
  ['unsigned entries', 'Entrées non signées dans l’AAB'],
  ['has expired', 'Certificat de signature expiré'],
  ['not yet valid', 'Certificat de signature pas encore valide'],
  ['security risk', 'Algorithme ou clé de signature faible'],
  ['weak algorithm', 'Algorithme ou clé de signature faible'],
];

/** Écarts de la sortie de `jarsigner -verify`, lue en anglais. */
const signatureProblems = (output) => {
  if (!output.split('\n').some((line) => line.trim() === 'jar verified.')) {
    return ['AAB non signé (« jar verified. » absent)'];
  }
  const found = SIGNATURE_WARNINGS.filter(([text]) => output.includes(text)).map(([, p]) => p);
  return [...new Set(found)];
};

const ENGLISH = ['-J-Duser.language=en', '-J-Duser.country=US'];

/**
 * Écarts du signataire (sortie de `keytool -printcert -jarfile`, en anglais) : un seul signataire,
 * jamais une clé de débogage, empreinte SHA-256 égale à celle de la clé d'envoi (`expected`).
 */
const signerProblems = (aab, expected) => {
  if (!expected) throw new Error('SEC-14 : empreinte attendue de la clé d’envoi absente');
  const certs = run('la lecture des certificats', 'keytool', [
    ...ENGLISH,
    '-printcert',
    '-jarfile',
    aab,
  ]);
  const signers = (certs.match(/^Signer #\d+:/gm) ?? []).length;
  if (signers !== 1) {
    return [`${signers} signataire${signers > 1 ? 's' : ''}, un seul attendu`];
  }
  if (certs.includes('CN=Android Debug'))
    return ['Signé par une clé de débogage (CN=Android Debug)'];
  const signer = certs.match(/^\s*SHA256: ([0-9A-F:]+)$/m)?.[1];
  return signer === expected.toUpperCase() ? [] : ['Signataire différent de la clé d’envoi'];
};

/** Écarts de signature de l'AAB : jarsigner en échec, non signé, ou avertissement refusé. */
const verifySignature = (aab) =>
  signatureProblems(
    run('la vérification de la signature', 'jarsigner', [...ENGLISH, '-verify', aab]),
  );

const main = (aab, expected) => {
  if (!aab?.endsWith('.aab') || !expected) {
    console.error('Usage : node scripts/audit-aab.js <fichier.aab> <empreinte SHA-256 attendue>');
    return 1;
  }
  const problems = [...verifySignature(aab), ...signerProblems(aab, expected)];
  for (const p of problems) console.error(`- ${p}`);
  return problems.length > 0 ? 1 : 0;
};

if (require.main === module) {
  process.exitCode = main(process.argv[2], process.argv[3]);
}

module.exports = {
  bundleToApk,
  extraModules,
  signatureProblems,
  signerProblems,
  verifySignature,
  withAuditable,
};
