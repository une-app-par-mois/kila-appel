/**
 * @jest-environment node
 */
// SEC-02 sur l'AAB (ticket 098) : le module base est reconstitué en APK protobuf, lu par aapt2.
// Les AAB sont fictifs, construits par `zip` dans un dossier temporaire ; aapt2 est simulé.
const { execFileSync } = require('node:child_process');
const { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const {
  bundleToApk,
  extraModules,
  signatureProblems,
  signerProblems,
  verifySignature,
  withAuditable,
} = require('./audit-aab');
const { auditBinary } = require('./audit-apk');

let work;
beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), 'kila-aab-test-'));
});
afterEach(() => rmSync(work, { recursive: true, force: true }));

/** AAB fictif : manifeste, table de ressources et une ressource du module base, plus du bruit. */
const BASE_FILES = {
  'base/manifest/AndroidManifest.xml': 'manifeste fictif',
  'base/resources.pb': 'table fictive',
  'base/res/values/strings.xml': 'ressource fictive',
  'base/dex/classes.dex': 'code fictif',
  'BUNDLE-METADATA/x': 'méta fictive',
  'BundleConfig.pb': 'config fictive',
};

/** Ajoute des fichiers fictifs (chemin → contenu) à une archive, créée au besoin. */
const addFiles = (zipFile, files) => {
  const src = mkdtempSync(join(work, 'src-'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(src, path, '..'), { recursive: true });
    writeFileSync(join(src, path), content);
  }
  execFileSync('zip', ['-q', '-r', zipFile, '.'], { cwd: src });
  return zipFile;
};

/** AAB fictif : manifeste, table de ressources et une ressource du module base, plus du bruit. */
const fakeBundle = (extra = {}) =>
  addFiles(join(work, 'app-release.aab'), { ...BASE_FILES, ...extra });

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

  it('SEC-02 refuse un AAB qui contient un autre module que base (non audité)', () => {
    const out = join(work, 'out');
    mkdirSync(out);
    const aab = fakeBundle({ 'feature/manifest/AndroidManifest.xml': 'module fictif' });
    expect(() => bundleToApk(aab, out)).toThrow(/module non audité : feature/);
  });

  it('SEC-02 accepte base, BUNDLE-METADATA, META-INF et les fichiers de la racine', () => {
    expect(
      extraModules([
        'BundleConfig.pb',
        'base/resources.pb',
        'BUNDLE-METADATA/x',
        'META-INF/MANIFEST.MF',
        'base/',
      ]),
    ).toEqual([]);
    expect(extraModules(['base/a', 'dyn/b', 'dyn/c', 'asset_pack/d'])).toEqual([
      'dyn',
      'asset_pack',
    ]);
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
    withAuditable(fakeBundle(), (apk) =>
      auditBinary(apk, fakeAapt2(permissions), (f) => lists[f], 'com.jitavision.kila'),
    ).problems;

  it('ABS-01 refuse un AAB dont le manifeste déclare INTERNET', () => {
    expect(audit(['android.permission.INTERNET'])).toContain('INTERNET interdite (ABS-01)');
  });

  it('SEC-02 ne relève que les méta-données WebView absentes sur un AAB sans permission', () => {
    expect(audit([]).every((p) => p.startsWith('Méta-donnée WebView absente'))).toBe(true);
  });
});

// SEC-14 : jarsigner (JDK 17) écrit « jar verified. » et sort en 0 même avec des entrées non
// signées, un certificat expiré, une clé trop courte ou plusieurs signataires : ces cas font
// échouer le contrôle. Clés fictives jetables, créées dans le dossier temporaire du test.
describe('SEC-14 signature de l’AAB vérifiée par jarsigner et keytool', () => {
  const env = { ...process.env, KILA_TEST_STOREPASS: 'fictif-jetable' };
  const java = (tool, args) => execFileSync(tool, args, { env, encoding: 'utf8' });
  const STOREPASS = ['-storepass:env', 'KILA_TEST_STOREPASS'];

  /** Clé fictive dans un magasin PKCS12 ; renvoie le chemin du magasin. */
  const makeKey = (name, { dname = `CN=${name}`, size = '2048', options = [] } = {}) => {
    const store = join(work, `${name}.p12`);
    java('keytool', [
      ...['-genkeypair', '-keystore', store, '-storetype', 'PKCS12', '-alias', 'fictive'],
      ...['-keyalg', 'RSA', '-keysize', size, '-dname', dname, ...STOREPASS],
      ...(options.length > 0 ? options : ['-validity', '2']),
    ]);
    return store;
  };
  const sign = (aab, store, sigfile = 'FICTIVE') =>
    java('jarsigner', ['-keystore', store, ...STOREPASS, '-sigfile', sigfile, aab, 'fictive']);
  /** Empreinte SHA-256 du certificat, comme build.sh la lit. */
  const fingerprint = (store) =>
    java('keytool', [
      '-J-Duser.language=en',
      ...['-list', '-v', '-keystore', store, '-alias', 'fictive', ...STOREPASS],
    ]).match(/SHA256: (\S+)/)[1];
  const signedBundle = (store) => {
    const aab = fakeBundle();
    sign(aab, store);
    return aab;
  };

  it('SEC-14 accepte un AAB signé et intact par la clé d’envoi', () => {
    const store = makeKey('envoi');
    const aab = signedBundle(store);
    expect(verifySignature(aab)).toEqual([]);
    expect(signerProblems(aab, fingerprint(store))).toEqual([]);
  });

  it('SEC-14 refuse un AAB signé auquel on a ajouté une entrée non signée', () => {
    const aab = addFiles(signedBundle(makeKey('envoi')), { 'base/ajout.txt': 'ajout fictif' });
    expect(verifySignature(aab)).toEqual(['Entrées non signées dans l’AAB']);
  });

  it('SEC-14 refuse un AAB signé par un certificat expiré', () => {
    const store = makeKey('expiree', { options: ['-startdate', '2020/01/01', '-validity', '2'] });
    expect(verifySignature(signedBundle(store))).toEqual(['Certificat de signature expiré']);
  });

  it('SEC-14 refuse une clé RSA trop courte (1024 bits, « security risk »)', () => {
    const aab = signedBundle(makeKey('courte', { size: '1024' }));
    expect(verifySignature(aab)).toEqual(['Algorithme ou clé de signature faible']);
  });

  it('SEC-14 refuse un AAB non signé', () => {
    expect(verifySignature(fakeBundle())).toEqual(['AAB non signé (« jar verified. » absent)']);
  });

  it('SEC-14 refuse un AAB signé par une autre clé que la clé d’envoi', () => {
    const aab = signedBundle(makeKey('autre'));
    expect(signerProblems(aab, fingerprint(makeKey('envoi')))).toEqual([
      'Signataire différent de la clé d’envoi',
    ]);
  });

  it('SEC-14 refuse un AAB signé par une clé de débogage, même attendue', () => {
    const store = makeKey('debogage', { dname: 'CN=Android Debug,O=Android,C=US' });
    expect(signerProblems(signedBundle(store), fingerprint(store))).toEqual([
      'Signé par une clé de débogage (CN=Android Debug)',
    ]);
  });

  it('SEC-14 refuse un AAB qui a deux signataires, dont la clé d’envoi', () => {
    const store = makeKey('envoi');
    const aab = signedBundle(store);
    sign(aab, makeKey('intrus'), 'INTRUS');
    expect(verifySignature(aab)).toEqual([]);
    expect(signerProblems(aab, fingerprint(store))).toEqual(['2 signataires, un seul attendu']);
  });

  it('SEC-14 refuse un AAB sans signataire et une empreinte attendue vide', () => {
    expect(signerProblems(fakeBundle(), 'AB:CD')).toEqual(['0 signataire, un seul attendu']);
    expect(() => signerProblems(fakeBundle(), '')).toThrow(/empreinte/);
  });

  it('SEC-14 lit chaque avertissement refusé dans la sortie anglaise', () => {
    const out = (...lines) => ['', 'jar verified.', '', 'Warning: ', ...lines].join('\n');
    expect(signatureProblems(out())).toEqual([]);
    const notYet = 'This jar contains entries whose signer certificate is not yet valid. ';
    expect(signatureProblems(out(notYet))).toEqual(['Certificat de signature pas encore valide']);
    const weak = 'The jar will be treated as unsigned, because it is signed with a weak algorithm';
    expect(signatureProblems(out(weak))).toEqual(['Algorithme ou clé de signature faible']);
    expect(signatureProblems('jar is unsigned.')).toEqual([
      'AAB non signé (« jar verified. » absent)',
    ]);
  });
});
