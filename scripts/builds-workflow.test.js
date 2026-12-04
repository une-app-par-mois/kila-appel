/**
 * @jest-environment node
 */
// Ticket 106b : l'artefact APK de `.github/workflows/builds.yml` contient un APK du paquet de
// app.json signé avec la clé de débogage. Son nom doit le dire : un nom d'« appli de test »
// pousserait à désinstaller l'appli publiée, et à effacer ses données, pour l'installer.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const text = readFileSync(join(__dirname, '..', '.github', 'workflows', 'builds.yml'), 'utf8');
const appName = require('../app.json').expo.android.package.split('.').pop();
const artifacts = [...text.matchAll(/^\s+name: (\S+)\s*$/gm)]
  .map((m) => m[1])
  .filter((name) => name.includes('apk'));

describe('106b nom de l’artefact APK de la CI', () => {
  it('106b refuse l’ancien nom kila-apk-test', () => {
    expect(text).not.toMatch(/kila-apk-test/);
  });

  it('106b nomme l’appli de app.json et avertit de ne pas l’installer à côté', () => {
    expect(artifacts).toEqual([`${appName}-apk-test-jamais-sur-un-telephone-avec-${appName}`]);
  });
});
