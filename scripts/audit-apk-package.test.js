/**
 * @jest-environment node
 */
// EX-44, SEC-02 (ticket 106b) : le paquet du binaire (APK, ou module base de l'AAB) doit être
// celui de app.json (`expo.android.package`). Sorties aapt2 et AAB fictifs ; aapt2 est simulé.
const { execFileSync } = require('node:child_process');
const { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { withAuditable } = require('./audit-aab');
const { auditBinary, auditPackage, expectedPackage, parseExpected } = require('./audit-apk');

const PRESENCE = 'com.jitavision.presence';
const dump = (line) => [line, "uses-permission: name='android.permission.VIBRATE'"].join('\n');

describe('EX-44 SEC-02 auditPackage : paquet du binaire = paquet attendu', () => {
  it('EX-44 accepte le paquet attendu', () => {
    expect(auditPackage(dump(`package: ${PRESENCE}`), PRESENCE)).toEqual([]);
  });

  it('EX-44 refuse un binaire com.jitavision.kila', () => {
    expect(auditPackage(dump('package: com.jitavision.kila'), PRESENCE)).toEqual([
      `Paquet du binaire différent de app.json : com.jitavision.kila (attendu ${PRESENCE})`,
    ]);
  });

  it('EX-44 refuse un paquet vide', () => {
    expect(auditPackage(dump('package: '), PRESENCE)).toEqual(['Paquet du binaire absent']);
  });

  it('EX-44 refuse une sortie sans ligne package', () => {
    expect(auditPackage(dump(''), PRESENCE)).toEqual(['Paquet du binaire absent']);
  });

  it('EX-44 refuse un nom suivi d’autre chose sur la ligne', () => {
    expect(auditPackage(dump(`package: ${PRESENCE} x`), PRESENCE)).toHaveLength(1);
  });

  it('EX-44 refuse un préfixe du paquet attendu (égalité exacte)', () => {
    expect(auditPackage(dump('package: com.jitavision'), PRESENCE)).toEqual([
      `Paquet du binaire différent de app.json : com.jitavision (attendu ${PRESENCE})`,
    ]);
  });

  it('EX-44 refuse une sortie qui contient plusieurs lignes package', () => {
    const text = `package: ${PRESENCE}\n${dump('package: com.jitavision.kila')}`;
    expect(auditPackage(text, PRESENCE)).toEqual(['Plusieurs lignes package dans la sortie aapt2']);
  });

  it('EX-44 échoue fermé sans paquet attendu', () => {
    expect(auditPackage(dump(`package: ${PRESENCE}`), '')).toEqual([
      'Paquet attendu absent (expo.android.package de app.json)',
    ]);
  });
});

describe('EX-44 paquet attendu lu dans app.json', () => {
  it('EX-44 lit expo.android.package, sans valeur en dur', () => {
    const appJson = require('../app.json');
    expect(expectedPackage()).toBe(appJson.expo.android.package);
  });

  it('EX-44 aucun paquet en dur dans les scripts d’audit', () => {
    const appJson = require('../app.json');
    for (const file of ['audit-apk.js', 'audit-aab.js']) {
      expect(readFileSync(join(__dirname, file), 'utf8')).not.toContain(
        appJson.expo.android.package,
      );
    }
  });
});

describe('EX-44 SEC-02 paquet de l’APK et du module base de l’AAB', () => {
  const ANDROID = 'http://schemas.android.com/apk/res/android';
  const xmltree = [
    'E: manifest (line=2)',
    '  E: application (line=10)',
    `    A: ${ANDROID}:allowBackup(0x01010280)=false`,
  ].join('\n');
  const lists = { 'permissions-attendues.txt': [], 'composants-google-attendus.txt': [] };
  const fakeAapt2 =
    (packageLine) =>
    (...args) =>
      args[1] === 'xmltree' ? xmltree : packageLine;
  const packageProblems = (problems) => problems.filter((p) => p.startsWith('Paquet'));

  let work;
  beforeEach(() => {
    work = mkdtempSync(join(tmpdir(), 'kila-paquet-test-'));
  });
  afterEach(() => rmSync(work, { recursive: true, force: true }));

  /** AAB fictif : manifeste et table de ressources du module base. */
  const fakeBundle = () => {
    const src = join(work, 'src');
    mkdirSync(join(src, 'base', 'manifest'), { recursive: true });
    writeFileSync(join(src, 'base', 'manifest', 'AndroidManifest.xml'), 'manifeste fictif');
    writeFileSync(join(src, 'base', 'resources.pb'), 'table fictive');
    mkdirSync(join(src, 'base', 'res'));
    writeFileSync(join(src, 'base', 'res', 'fictif.xml'), 'ressource fictive');
    const aab = join(work, 'app-release.aab');
    execFileSync('zip', ['-q', '-r', aab, '.'], { cwd: src });
    return aab;
  };

  const cases = [
    ['com.jitavision.kila', `package: com.jitavision.kila`, 1],
    ['com.jitavision.presence', `package: ${PRESENCE}`, 0],
    ['vide', 'package: ', 1],
    ['absent', '', 1],
  ];

  // Chemin de production : sans 4e argument, le paquet attendu est celui de app.json.
  it('EX-44 sans paquet en paramètre, refuse com.jitavision.kila', () => {
    const run = fakeAapt2('package: com.jitavision.kila');
    const { problems } = auditBinary(join(work, 'a.apk'), run, (f) => lists[f]);
    expect(packageProblems(problems)).toHaveLength(1);
  });

  it('EX-44 sans paquet en paramètre, accepte le paquet de app.json', () => {
    const run = fakeAapt2(`package: ${require('../app.json').expo.android.package}`);
    const { problems } = auditBinary(join(work, 'a.apk'), run, (f) => lists[f]);
    expect(packageProblems(problems)).toEqual([]);
  });

  for (const kind of ['APK', 'AAB']) {
    for (const [label, line, count] of cases) {
      it(`EX-44 ${kind} au paquet ${label} : ${count === 0 ? 'accepté' : 'refusé'}`, () => {
        const file = kind === 'AAB' ? fakeBundle() : join(work, 'app-release.apk');
        const { problems } = withAuditable(file, (apk) =>
          auditBinary(apk, fakeAapt2(line), (f) => lists[f], PRESENCE),
        );
        expect(packageProblems(problems)).toHaveLength(count);
      });
    }
  }
});

// Le vrai script, lancé comme par builds.yml et build.sh, avec un faux aapt2 (variable AAPT2)
// dont la sortie est conforme en tout, sauf peut-être le paquet.
describe('EX-44 SEC-02 script audit-apk.js de bout en bout', () => {
  const ANDROID = 'http://schemas.android.com/apk/res/android';
  const script = join(__dirname, 'audit-apk.js');
  let work;
  beforeEach(() => {
    work = mkdtempSync(join(tmpdir(), 'kila-paquet-main-'));
  });
  afterEach(() => rmSync(work, { recursive: true, force: true }));

  /** Lance le script sur un APK fictif ; renvoie le code de sortie et stderr. */
  const runAudit = (packageName) => {
    const permissions = parseExpected(
      readFileSync(join(__dirname, '..', 'config', 'permissions-attendues.txt'), 'utf8'),
    ).map((p) => `uses-permission: name='${p}'`);
    writeFileSync(
      join(work, 'permissions.txt'),
      [`package: ${packageName}`, ...permissions].join('\n'),
    );
    const meta = (name, value) => [
      '    E: meta-data (line=20)',
      `      A: ${ANDROID}:name(0x01010003)="${name}"`,
      `      A: ${ANDROID}:value(0x01010024)=${value}`,
    ];
    writeFileSync(
      join(work, 'xmltree.txt'),
      [
        'E: manifest (line=2)',
        '  E: application (line=10)',
        `    A: ${ANDROID}:allowBackup(0x01010280)=false`,
        ...meta('android.webkit.WebView.MetricsOptOut', 'true'),
        ...meta('android.webkit.WebView.EnableSafeBrowsing', 'false'),
      ].join('\n'),
    );
    const aapt2 = join(work, 'aapt2');
    writeFileSync(
      aapt2,
      `#!/bin/sh\nif [ "$2" = xmltree ]; then cat "${work}/xmltree.txt"; else cat "${work}/permissions.txt"; fi\n`,
      { mode: 0o755 },
    );
    const apk = join(work, 'app-release.apk');
    writeFileSync(apk, 'apk fictif');
    try {
      execFileSync('node', [script, apk], { env: { ...process.env, AAPT2: aapt2 }, stdio: 'pipe' });
      return { code: 0, stderr: '' };
    } catch (error) {
      return { code: error.status, stderr: String(error.stderr) };
    }
  };

  it('EX-44 sort en 1 sur un binaire com.jitavision.kila', () => {
    const { code, stderr } = runAudit('com.jitavision.kila');
    expect(code).toBe(1);
    expect(stderr).toContain('Paquet du binaire différent de app.json : com.jitavision.kila');
  });

  it('EX-44 sort en 0 sur un binaire au paquet de app.json', () => {
    expect(runAudit(require('../app.json').expo.android.package)).toEqual({ code: 0, stderr: '' });
  });
});
