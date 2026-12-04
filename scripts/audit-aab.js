// SEC-02 sur l'AAB de version (ticket 098). aapt2 ne lit pas un AAB, dont le module `base`
// range son manifeste sous base/manifest/ : il est reconstitué en APK au format protobuf
// (manifeste, resources.pb et res/ à la racine), que `aapt2 dump` sait lire. Outils du système
// seulement (unzip, zip) : pas de bundletool, qui serait une nouvelle dépendance (décision du
// porteur du 2026-12-04). Le dossier temporaire est effacé dans tous les cas.
const { execFileSync } = require('node:child_process');
const { mkdtempSync, renameSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

// Entrées du module base utiles à l'audit ; le code (dex) et les bibliothèques n'y servent pas.
const BASE_ENTRIES = ['base/manifest/AndroidManifest.xml', 'base/resources.pb', 'base/res/*'];

/** Reconstitue le module base de l'AAB en APK protobuf dans `dir` ; renvoie son chemin. */
const bundleToApk = (aab, dir) => {
  // Arguments passés sans shell ; unzip échoue si le manifeste ou la table manque.
  execFileSync('unzip', ['-q', aab, ...BASE_ENTRIES, '-d', dir], { stdio: 'ignore' });
  const base = join(dir, 'base');
  renameSync(join(base, 'manifest', 'AndroidManifest.xml'), join(base, 'AndroidManifest.xml'));
  const apk = join(dir, 'base.apk');
  execFileSync('zip', ['-q', '-r', apk, 'AndroidManifest.xml', 'resources.pb', 'res'], {
    cwd: base,
    stdio: 'ignore',
  });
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

module.exports = { bundleToApk, withAuditable };
