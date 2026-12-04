/**
 * @jest-environment node
 */
// Ticket 107a (zone sensible, ABS-05 et données personnelles) : `scripts/e2e.sh` désinstalle
// l'appli avant de la réinstaller. Sur un téléphone où `presence` vient d'un store, cela effacerait
// de vraies données. La garde ne laisse passer qu'un paquet absent ou installé par adb
// (`installer=null`), pour chaque utilisateur Android ; avec `--appareil-reel`, tout paquet
// installé arrête le script.
// Le script est lancé avec de faux `adb` et `maestro` en tête du PATH. Filet de sécurité :
// ANDROID_SERIAL vise un appareil qui n'existe pas, et le test vérifie que `adb` est bien le faux.
const { spawnSync } = require('node:child_process');
const { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');

const SCRIPT = join(__dirname, 'e2e.sh');
const PACKAGE = 'com.jitavision.presence';
const SERIAL = 'emulateur-factice';

// Faux adb : note chaque appel, répond aux questions du script à partir des fichiers du dossier.
const FAKE_ADB = `#!/usr/bin/env bash
dir="$FAKE_ADB_DIR"
printf '%s\\n' "$*" >> "$dir/calls.log"
if [ "$1" = devices ]; then printf 'List of devices attached\\n${SERIAL}\\tdevice\\n\\n'; exit 0; fi
[ "$1" = -s ] && shift 2
case "$*" in
  "shell getprop ro.kernel.qemu") echo "\${FAKE_QEMU:-1}" ;;
  "shell getprop ro.boot.qemu") echo "\${FAKE_QEMU:-1}" ;;
  "shell getprop ro.build.version.sdk") echo 34 ;;
  "shell pm list users") cat "$dir/users.txt" 2>/dev/null || exit 1 ;;
  "shell pm list packages -i --user "*)
    f="$dir/packages-\${@: -1}.txt"
    [ -f "$f" ] || exit 1
    cat "$f" ;;
  "shell date +%F") echo 2026-12-04 ;;
  "shell date +%H:%M") echo 10:00 ;;
esac
exit 0
`;
const FAKE_MAESTRO = `#!/usr/bin/env bash
printf 'maestro %s\\n' "$*" >> "$FAKE_ADB_DIR/calls.log"
`;

const USERS_ONE = 'Users:\n\tUserInfo{0:Utilisateur:c13} running\n';
const USERS_TWO =
  'Users:\n\tUserInfo{0:Utilisateur:c13} running\n\tUserInfo{150:Dossier:1030} running\n';
const OTHERS =
  'package:com.android.settings  installer=null\npackage:com.example.notes  installer=com.android.vending\n';
const line = (installer) => `package:${PACKAGE}  installer=${installer}\n`;

let dir;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'e2e-garde-'));
  writeFileSync(join(dir, 'adb'), FAKE_ADB);
  writeFileSync(join(dir, 'maestro'), FAKE_MAESTRO);
  chmodSync(join(dir, 'adb'), 0o755);
  chmodSync(join(dir, 'maestro'), 0o755);
  writeFileSync(join(dir, 'app.apk'), 'apk factice');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function env(extra = {}) {
  const base = { ...process.env, ...extra };
  delete base.ANDROID_SERIAL;
  return {
    ...base,
    ANDROID_SERIAL: SERIAL,
    FAKE_ADB_DIR: dir,
    PATH: `${dir}:${dirname(process.execPath)}:/usr/bin:/bin`,
  };
}

function scenario({ users = USERS_ONE, packages = {} }) {
  if (users !== null) writeFileSync(join(dir, 'users.txt'), users);
  for (const [id, text] of Object.entries(packages)) {
    writeFileSync(join(dir, `packages-${id}.txt`), text);
  }
}

function run(args = [], extra = {}) {
  const which = spawnSync('bash', ['-c', 'command -v adb'], { env: env(extra), encoding: 'utf8' });
  if (which.stdout.trim() !== join(dir, 'adb'))
    throw new Error('le faux adb n’est pas en tête du PATH');
  const result = spawnSync('bash', [SCRIPT, ...args, join(dir, 'app.apk')], {
    env: env(extra),
    encoding: 'utf8',
    timeout: 60_000,
  });
  let calls = [];
  try {
    calls = readFileSync(join(dir, 'calls.log'), 'utf8').split('\n').filter(Boolean);
  } catch {}
  const touches = calls.filter((c) => / (uninstall|install|push) /.test(` ${c} `));
  return { status: result.status, stderr: result.stderr, calls, touches };
}

const expectStopped = (r, reason) => {
  expect(r.touches).toEqual([]);
  expect(r.calls.some((c) => c.startsWith('maestro'))).toBe(false);
  expect(r.status).not.toBe(0);
  expect(r.stderr).toMatch(reason);
};

describe('107a garde de e2e.sh : jamais sur une appli installée hors adb', () => {
  it('107a s’arrête sans rien désinstaller quand le paquet vient d’un store', () => {
    scenario({ packages: { 0: OTHERS + line('com.android.vending') } });
    const r = run();
    expectStopped(r, /installé par « com\.android\.vending » \(utilisateur Android 0\)/);
    expect(r.stderr).toMatch(/désinstaller à la main/);
  });

  it('107a s’arrête quand le paquet vient d’un autre installateur (gestionnaire de fichiers)', () => {
    scenario({ packages: { 0: OTHERS + line('com.google.android.documentsui') } });
    expectStopped(run(), /installé par « com\.google\.android\.documentsui »/);
  });

  it('107a s’arrête sur une sortie de pm illisible ou vide', () => {
    scenario({ packages: { 0: 'Error: java.lang.SecurityException\n' } });
    expectStopped(run(), /vide ou illisible/);
    scenario({ packages: { 0: '' } });
    expectStopped(run(), /vide ou illisible/);
  });

  it('107a s’arrête quand pm échoue ou que la liste des utilisateurs est illisible', () => {
    scenario({ packages: {} });
    expectStopped(run(), /paquets de l.utilisateur Android 0 illisible \(échec de pm\)/);
    scenario({ users: 'Error\n', packages: { 0: OTHERS } });
    expectStopped(run(), /utilisateurs Android illisible\. Arrêt/);
    rmSync(join(dir, 'users.txt'));
    expectStopped(run(), /utilisateurs Android illisible \(échec de pm\)/);
  });

  it('107a lit chaque utilisateur Android : un store dans le second (Dossier sécurisé) arrête', () => {
    scenario({
      users: USERS_TWO,
      packages: { 0: OTHERS, 150: OTHERS + line('com.android.vending') },
    });
    const r = run();
    expectStopped(r, /utilisateur Android 150/);
    expect(r.calls).toContain(`-s ${SERIAL} shell pm list packages -i --user 150`);
  });

  it('107a ne confond pas un paquet voisin avec celui de l’appli', () => {
    scenario({
      packages: { 0: `${OTHERS}package:${PACKAGE}.autre  installer=com.android.vending\n` },
    });
    const r = run();
    expect(r.calls).toContain(`-s ${SERIAL} install ${join(dir, 'app.apk')}`);
  });

  it('107a avec --appareil-reel, s’arrête dès que le paquet est installé, même par adb', () => {
    scenario({ packages: { 0: OTHERS + line('null') } });
    expectStopped(run(['--appareil-reel']), /--appareil-reel est demandé/);
    expectStopped(run(['--appareil-reel'], { FAKE_QEMU: '0' }), /--appareil-reel est demandé/);
  });

  it('107a continue quand le paquet est installé par adb sur un émulateur (sortie en CRLF)', () => {
    scenario({
      users: USERS_TWO.replaceAll('\n', '\r\n'),
      packages: { 0: (OTHERS + line('null')).replaceAll('\n', '\r\n'), 150: OTHERS },
    });
    const r = run();
    expect(r.calls).toContain(`-s ${SERIAL} uninstall ${PACKAGE}`);
    expect(r.calls).toContain(`-s ${SERIAL} install ${join(dir, 'app.apk')}`);
  });

  it('107a continue quand le paquet est absent, y compris avec --appareil-reel', () => {
    scenario({ packages: { 0: OTHERS } });
    const r = run(['--appareil-reel'], { FAKE_QEMU: '0' });
    expect(r.status).toBe(0);
    expect(r.calls).toContain(`-s ${SERIAL} install ${join(dir, 'app.apk')}`);
    expect(r.calls.some((c) => c.startsWith('maestro'))).toBe(true);
  });

  it('107a ne touche plus à l’ancien paquet com.jitavision.kila', () => {
    scenario({ packages: { 0: OTHERS } });
    const r = run();
    expect(r.calls.filter((c) => c.includes('com.jitavision.kila'))).toEqual([]);
  });
});
