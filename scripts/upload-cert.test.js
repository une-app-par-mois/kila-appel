/**
 * @jest-environment node
 */
// SEC-15 (ticket 099) : le certificat de la clé d'envoi est épinglé dans le dépôt
// (`config/upload-cert-sha256.txt`) ; build.sh refuse un magasin dont l'empreinte diffère.
// Clés fictives jetables, créées dans un dossier temporaire du test.
const { execFileSync } = require('node:child_process');
const {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { checkUploadCert, parsePinned, PLACEHOLDER } = require('./upload-cert');

const A = 'AB:'.repeat(31).concat('CD');
const B = '12:'.repeat(31).concat('34');

describe('SEC-15 lecture de l’empreinte épinglée', () => {
  it('SEC-15 lit une empreinte au format de keytool, commentaires et lignes vides ignorés', () => {
    expect(parsePinned(`# commentaire\n\n${A}\n`)).toBe(A);
  });

  it('SEC-15 met l’empreinte en majuscules (keytool l’écrit ainsi)', () => {
    expect(parsePinned(A.toLowerCase())).toBe(A);
  });

  it('SEC-15 refuse le marqueur A_REMPLIR : le build échoue tant que le porteur ne l’a pas donnée', () => {
    expect(() => parsePinned(`# à remplir\n${PLACEHOLDER}\n`)).toThrow(/A_REMPLIR/);
  });

  it('SEC-15 refuse un fichier vide, deux empreintes ou un format autre que SHA-256', () => {
    expect(() => parsePinned('# rien\n')).toThrow(/une seule empreinte/);
    expect(() => parsePinned(`${A}\n${B}\n`)).toThrow(/une seule empreinte/);
    expect(() => parsePinned('AB:CD')).toThrow(/format/);
    expect(() => parsePinned(A.replaceAll(':', ''))).toThrow(/format/);
    expect(() => parsePinned(`${A}:EF`)).toThrow(/format/);
  });

  it('SEC-15 le fichier du dépôt contient le marqueur ou une empreinte valide', () => {
    const text = readFileSync(join(__dirname, '..', 'config', 'upload-cert-sha256.txt'), 'utf8');
    let error;
    try {
      parsePinned(text);
    } catch (e) {
      error = e;
    }
    if (error) expect(error.message).toMatch(/A_REMPLIR/);
  });
});

describe('SEC-15 contrôle appelé par build.sh', () => {
  it('SEC-15 build.sh compare la clé d’envoi à l’empreinte épinglée avant de construire', () => {
    const build = readFileSync(join(__dirname, 'build.sh'), 'utf8');
    const call =
      /^node scripts\/upload-cert\.js "\$upload_sha256" \|\|\n {2}fail "SEC-15 : [^"\n]+"$/m;
    expect(build).toMatch(call);
    const check = build.search(call);
    expect(check).toBeGreaterThan(build.indexOf('upload_sha256="$('));
    expect(check).toBeLessThan(build.indexOf('expo prebuild'));
    expect(build.match(/upload-cert\.js/g)).toHaveLength(1);
  });
});

// Le script est exécuté tel quel, copié avec un fichier d'empreinte fictif dans un dossier
// temporaire (même arborescence scripts/ et config/) : seul son code de sortie compte.
describe('SEC-15 code de sortie de scripts/upload-cert.js', () => {
  let work;
  beforeEach(() => {
    work = mkdtempSync(join(tmpdir(), 'kila-cert-cli-'));
    mkdirSync(join(work, 'scripts'));
    mkdirSync(join(work, 'config'));
    copyFileSync(join(__dirname, 'upload-cert.js'), join(work, 'scripts', 'upload-cert.js'));
  });
  afterEach(() => rmSync(work, { recursive: true, force: true }));

  /** Code de sortie du script, avec `pinned` comme contenu du fichier épinglé. */
  const exitCode = (pinned, ...args) => {
    writeFileSync(join(work, 'config', 'upload-cert-sha256.txt'), pinned);
    try {
      execFileSync('node', [join(work, 'scripts', 'upload-cert.js'), ...args], { stdio: 'pipe' });
      return 0;
    } catch (error) {
      return error.status;
    }
  };

  it('SEC-15 sort en 1 sur le marqueur A_REMPLIR, en 1 sur une autre empreinte', () => {
    expect(exitCode(`# fictif\n${PLACEHOLDER}\n`, A)).toBe(1);
    expect(exitCode(`${B}\n`, A)).toBe(1);
    expect(exitCode(`${A}\n`)).toBe(1);
  });

  it('SEC-15 sort en 0 sur l’empreinte épinglée', () => {
    expect(exitCode(`${A}\n`, A)).toBe(0);
    expect(exitCode(`${A.toLowerCase()}\n`, A)).toBe(0);
  });

  it('SEC-15 (C1) --check-file valide le seul fichier : marqueur et mauvais format en 1', () => {
    expect(exitCode(`${PLACEHOLDER}\n`, '--check-file')).toBe(1);
    expect(exitCode('AB:CD\n', '--check-file')).toBe(1);
    expect(exitCode(`${A}\n`, '--check-file')).toBe(0);
    expect(exitCode(`${A}\n`, '--check-file', A)).toBe(1);
  });
});

describe('SEC-15 comparaison au certificat de la clé d’envoi', () => {
  let work;
  beforeEach(() => {
    work = mkdtempSync(join(tmpdir(), 'kila-cert-test-'));
  });
  afterEach(() => rmSync(work, { recursive: true, force: true }));

  const env = { ...process.env, KILA_TEST_STOREPASS: 'fictif-jetable' };
  const STOREPASS = ['-storepass:env', 'KILA_TEST_STOREPASS'];
  /** Empreinte SHA-256 d'une clé fictive jetable, lue comme build.sh la lit. */
  const throwawayFingerprint = (name) => {
    const store = join(work, `${name}.p12`);
    const keytool = (args) => execFileSync('keytool', args, { env, encoding: 'utf8' });
    keytool([
      ...['-genkeypair', '-keystore', store, '-storetype', 'PKCS12', '-alias', 'fictive'],
      ...['-keyalg', 'RSA', '-keysize', '2048', '-dname', `CN=${name}`, '-validity', '2'],
      ...STOREPASS,
    ]);
    return keytool([
      ...['-J-Duser.language=en', '-list', '-v', '-keystore', store, '-alias', 'fictive'],
      ...STOREPASS,
    ]).match(/SHA256: (\S+)/)[1];
  };

  it('SEC-15 accepte la clé dont l’empreinte est épinglée', () => {
    const fingerprint = throwawayFingerprint('envoi');
    expect(() => checkUploadCert(fingerprint, parsePinned(fingerprint))).not.toThrow();
  });

  it('SEC-15 refuse une autre clé que celle épinglée', () => {
    const pinned = parsePinned(throwawayFingerprint('envoi'));
    const other = throwawayFingerprint('autre');
    expect(() => checkUploadCert(other, pinned)).toThrow(/différente de l’empreinte épinglée/);
  });

  it('SEC-15 refuse une empreinte lue vide', () => {
    expect(() => checkUploadCert('', A)).toThrow(/différente/);
  });
});
