/**
 * @jest-environment node
 */
// SEC-02 sur l'AAB (ticket 098) : le module base est reconstitué en APK protobuf, lu par aapt2.
// Les AAB sont fictifs, construits par `zip` dans un dossier temporaire ; aapt2 est simulé.
const { execFileSync } = require('node:child_process');
const { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { bundleToApk, withAuditable } = require('./audit-aab');
const { auditBinary } = require('./audit-apk');

let work;
beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), 'kila-aab-test-'));
});
afterEach(() => rmSync(work, { recursive: true, force: true }));

/** AAB fictif : manifeste, table de ressources et une ressource du module base, plus du bruit. */
const fakeBundle = () => {
  const src = join(work, 'src');
  for (const dir of ['base/manifest', 'base/res/values', 'base/dex', 'BUNDLE-METADATA']) {
    mkdirSync(join(src, dir), { recursive: true });
  }
  writeFileSync(join(src, 'base/manifest/AndroidManifest.xml'), 'manifeste fictif');
  writeFileSync(join(src, 'base/resources.pb'), 'table fictive');
  writeFileSync(join(src, 'base/res/values/strings.xml'), 'ressource fictive');
  writeFileSync(join(src, 'base/dex/classes.dex'), 'code fictif');
  writeFileSync(join(src, 'BUNDLE-METADATA/x'), 'méta fictive');
  writeFileSync(join(src, 'BundleConfig.pb'), 'config fictive');
  const aab = join(work, 'app-release.aab');
  execFileSync('zip', ['-q', '-r', aab, '.'], { cwd: src });
  return aab;
};

const entries = (zipFile) =>
  execFileSync('unzip', ['-Z1', zipFile], { encoding: 'utf8' })
    .split('\n')
    .filter((e) => e !== '' && !e.endsWith('/'))
    .sort();

describe('SEC-02 AAB reconstitué en APK pour aapt2', () => {
  it('SEC-02 place le manifeste et les ressources du module base à la racine', () => {
    const out = join(work, 'out');
    mkdirSync(out);
    const apk = bundleToApk(fakeBundle(), out);
    expect(entries(apk)).toEqual(['AndroidManifest.xml', 'res/values/strings.xml', 'resources.pb']);
  });

  it('SEC-02 échoue si le module base n’a pas de manifeste', () => {
    const src = join(work, 'vide');
    mkdirSync(join(src, 'base'), { recursive: true });
    writeFileSync(join(src, 'base/resources.pb'), 'table fictive');
    const aab = join(work, 'sans-manifeste.aab');
    execFileSync('zip', ['-q', '-r', aab, '.'], { cwd: src });
    const out = join(work, 'out');
    mkdirSync(out);
    expect(() => bundleToApk(aab, out)).toThrow();
  });

  it('SEC-02 passe un APK tel quel, sans dossier temporaire', () => {
    expect(withAuditable('/chemin/app-release.apk', (f) => f)).toBe('/chemin/app-release.apk');
  });

  it('SEC-02 efface le dossier temporaire de l’AAB, même après un échec', () => {
    let seen;
    expect(() =>
      withAuditable(fakeBundle(), (apk) => {
        seen = apk;
        throw new Error('audit fictif');
      }),
    ).toThrow('audit fictif');
    expect(seen).toMatch(/base\.apk$/);
    expect(existsSync(seen)).toBe(false);
  });
});

describe('SEC-02 audit d’un AAB fictif', () => {
  const ANDROID = 'http://schemas.android.com/apk/res/android';
  const xmltree = [
    'E: manifest (line=2)',
    '  E: application (line=10)',
    `    A: ${ANDROID}:allowBackup(0x01010280)=false`,
  ].join('\n');
  const lists = { 'permissions-attendues.txt': [], 'composants-google-attendus.txt': [] };

  /** aapt2 simulé : ne lit que l'APK reconstitué, jamais le .aab. */
  const fakeAapt2 =
    (permissions) =>
    (...args) => {
      expect(args[args.length - 1]).toMatch(/base\.apk$/);
      if (args[1] === 'xmltree') return xmltree;
      const lines = permissions.map((p) => `uses-permission: name='${p}'`);
      return ['package: com.jitavision.kila', ...lines].join('\n');
    };
  const audit = (permissions) =>
    withAuditable(fakeBundle(), (apk) => auditBinary(apk, fakeAapt2(permissions), (f) => lists[f]))
      .problems;

  it('ABS-01 refuse un AAB dont le manifeste déclare INTERNET', () => {
    expect(audit(['android.permission.INTERNET'])).toContain('INTERNET interdite (ABS-01)');
  });

  it('SEC-02 ne relève que les méta-données WebView absentes sur un AAB sans permission', () => {
    expect(audit([]).every((p) => p.startsWith('Méta-donnée WebView absente'))).toBe(true);
  });
});
