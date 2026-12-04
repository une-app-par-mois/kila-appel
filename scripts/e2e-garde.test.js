/**
 * @jest-environment node
 */
// Ticket 107a (zone sensible, ABS-05 et données personnelles) : `scripts/e2e.sh` désinstalle
// l'appli avant de la réinstaller. Sur un téléphone où `presence` vient d'un store, cela effacerait
// de vraies données. La garde ne laisse passer qu'un paquet absent ou installé par adb
// (`installer=null`), pour chaque utilisateur Android ; une appli désinstallée en gardant ses
// données ou archivée l'arrête ; avec `--appareil-reel`, tout paquet installé l'arrête.
// Le script est copié dans un dépôt temporaire (ses parcours `.maestro/` à lui) et lancé avec de
// faux `adb`, `maestro` (et `awk` pour un cas) en tête du PATH. Filets de sécurité : ANDROID_SERIAL
// vise un appareil qui n'existe pas, HOME est temporaire, et le test vérifie que `adb` et `maestro`
// sont bien les faux.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');

const REPO = join(__dirname, '..');
const PACKAGE = 'com.jitavision.presence';
const SERIAL = 'emulateur-factice';

// Faux adb : note chaque appel, répond aux questions du script à partir des fichiers du dossier.
// `packages-<id>.txt` : `pm list packages -i` ; `packages-u-<id>.txt` : la même avec -u (à défaut,
// la liste sans -u) ; `dumpsys.txt` : `dumpsys package` (à défaut, déduit de `packages-*.txt`).
const FAKE_ADB = `#!/usr/bin/env bash
dir="$FAKE_ADB_DIR"
printf '%s\\n' "$*" >> "$dir/calls.log"
if [ "$1" = devices ]; then printf 'List of devices attached\\n${SERIAL}\\tdevice\\n\\n'; exit 0; fi
[ "$1" = -s ] && shift 2
user="\${@: -1}"
case "$*" in
  "shell getprop ro.kernel.qemu" | "shell getprop ro.boot.qemu") echo "\${FAKE_QEMU:-1}" ;;
  "shell getprop ro.build.version.sdk") echo 34 ;;
  "shell pm list users") cat "$dir/users.txt" 2>/dev/null || exit 1 ;;
  "shell pm list packages -u -i --user "*)
    f="$dir/packages-u-$user.txt"; [ -f "$f" ] || f="$dir/packages-$user.txt"
    [ -f "$f" ] || exit 1
    cat "$f" ;;
  "shell pm list packages -i --user "*)
    [ -f "$dir/packages-$user.txt" ] || exit 1
    cat "$dir/packages-$user.txt" ;;
  "shell dumpsys package ${PACKAGE}")
    [ -f "$dir/dumpsys-echec" ] && exit 1
    if [ -f "$dir/dumpsys.txt" ]; then cat "$dir/dumpsys.txt"
    elif cat "$dir"/packages-*.txt 2>/dev/null | grep -q '^package:${PACKAGE} '; then
      printf '  Package [${PACKAGE}] (e6bce38):\\n    User 0: ceDataInode=1 installed=true hidden=false\\n'
    else echo 'Unable to find package: ${PACKAGE}'; fi ;;
  "shell date +%F") echo 2026-12-04 ;;
  "shell date +%H:%M") echo 10:00 ;;
esac
exit 0
`;
const FAKE_MAESTRO = `#!/usr/bin/env bash
printf 'maestro %s\\n' "$*" >> "$FAKE_ADB_DIR/calls.log"
`;

const USERS_ONE = 'Users:\n\tUserInfo{0:Utilisateur:c13} running\n';
const USERS_TWO = `${USERS_ONE}\tUserInfo{150:Dossier:1030} running\n`;
const OTHERS =
  'package:com.android.settings  installer=null\npackage:com.example.notes  installer=com.android.vending\n';
const line = (installer) => `package:${PACKAGE}  installer=${installer}\n`;
const dumpsys = (...users) =>
  `  Package [${PACKAGE}] (742e1d1):\n${users.map((u) => `    User ${u}: ceDataInode=1 installed=false hidden=false\n`).join('')}`;

let root;
let bin;
const write = (name, text, mode) => {
  fs.writeFileSync(join(bin, name), text);
  if (mode) fs.chmodSync(join(bin, name), mode);
};
beforeEach(() => {
  root = fs.mkdtempSync(join(tmpdir(), 'e2e-garde-'));
  bin = join(root, 'bin');
  fs.mkdirSync(bin);
  fs.mkdirSync(join(root, 'scripts'));
  fs.copyFileSync(join(REPO, 'scripts', 'e2e.sh'), join(root, 'scripts', 'e2e.sh'));
  fs.symlinkSync(join(REPO, 'scripts', 'e2e'), join(root, 'scripts', 'e2e'));
  for (const name of ['node_modules', 'src']) fs.symlinkSync(join(REPO, name), join(root, name));
  fs.mkdirSync(join(root, '.maestro', 'sous-parcours'), { recursive: true });
  fs.writeFileSync(join(root, '.maestro', 'config.yaml'), 'flows:\n  - "*"\n');
  fs.writeFileSync(join(root, '.maestro', 'parcours.yaml'), `appId: ${PACKAGE}\n---\n`);
  fs.writeFileSync(
    join(root, '.maestro', 'sous-parcours', 'sous.yaml'),
    `appId: ${PACKAGE}\n---\n`,
  );
  write('adb', FAKE_ADB, 0o755);
  write('maestro', FAKE_MAESTRO, 0o755);
  write('app.apk', 'apk factice');
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

function env(extra = {}) {
  const base = { ...process.env, ...extra };
  delete base.ANDROID_SERIAL;
  return {
    ...base,
    ANDROID_SERIAL: SERIAL,
    FAKE_ADB_DIR: bin,
    HOME: root,
    PATH: `${bin}:${dirname(process.execPath)}:/usr/bin:/bin`,
  };
}

function scenario({ users = USERS_ONE, packages = {}, files = {} }) {
  if (users !== null) write('users.txt', users);
  for (const [id, text] of Object.entries(packages)) write(`packages-${id}.txt`, text);
  for (const [name, text] of Object.entries(files)) write(name, text);
}

function run(args = [], extra = {}) {
  for (const tool of ['adb', 'maestro']) {
    const which = spawnSync('bash', ['-c', `command -v ${tool}`], {
      env: env(extra),
      encoding: 'utf8',
    });
    if (which.stdout.trim() !== join(bin, tool))
      throw new Error(`le faux ${tool} n’est pas en tête du PATH`);
  }
  fs.rmSync(join(bin, 'calls.log'), { force: true });
  const apk = join(bin, 'app.apk');
  const result = spawnSync('bash', [join(root, 'scripts', 'e2e.sh'), ...args, apk], {
    env: env(extra),
    encoding: 'utf8',
    timeout: 60_000,
  });
  let calls = [];
  try {
    calls = fs.readFileSync(join(bin, 'calls.log'), 'utf8').split('\n').filter(Boolean);
  } catch {}
  const touches = calls.filter((c) => / (uninstall|install|push) /.test(` ${c} `));
  return { status: result.status, stderr: result.stderr, calls, touches, apk };
}

const expectStopped = (r, reason) => {
  expect(r.touches).toEqual([]);
  expect(r.calls.some((c) => c.startsWith('maestro'))).toBe(false);
  expect(r.status).toBe(1);
  expect(r.stderr).toMatch(reason);
};
const expectInstalled = (r) => expect(r.calls).toContain(`-s ${SERIAL} install ${r.apk}`);

describe('ABS-05 107a garde de e2e.sh : jamais sur une appli installée hors adb', () => {
  it('ABS-05 s’arrête sans rien désinstaller quand le paquet vient d’un store', () => {
    scenario({ packages: { 0: OTHERS + line('com.android.vending') } });
    const r = run();
    expectStopped(r, /installé par « com\.android\.vending » \(utilisateur Android 0\)/);
    expect(r.stderr).toMatch(/désinstaller à la main/);
  });

  it.each(['com.google.android.documentsui', 'com.sec.android.easyMover', 'com.android.shell'])(
    'ABS-05 liste blanche : l’installateur %s arrête le script',
    (installer) => {
      scenario({ packages: { 0: OTHERS + line(installer) } });
      expectStopped(run(), new RegExp(`installé par « ${installer.replaceAll('.', '\\.')} »`));
    },
  );

  it('ABS-05 liste blanche : une ligne sans champ installer=, ou avec installer= vide, arrête', () => {
    scenario({ packages: { 0: `${OTHERS}package:${PACKAGE}\n` } });
    expectStopped(run(), /installé par « inconnu »/);
    scenario({ packages: { 0: OTHERS + line('') } });
    expectStopped(run(), /installé par « inconnu »/);
  });

  it('ABS-05 s’arrête sur une sortie de pm illisible ou vide', () => {
    scenario({ packages: { 0: 'Error: java.lang.SecurityException\n' } });
    expectStopped(run(), /vide ou illisible/);
    scenario({ packages: { 0: '' } });
    expectStopped(run(), /vide ou illisible/);
  });

  it('ABS-05 s’arrête quand pm échoue ou que la liste des utilisateurs est illisible', () => {
    scenario({ packages: {} });
    expectStopped(run(), /paquets de l.utilisateur Android 0 illisible \(échec de pm\)/);
    scenario({ users: 'Error\n', packages: { 0: OTHERS } });
    expectStopped(run(), /utilisateurs Android illisible\. Arrêt/);
    fs.rmSync(join(bin, 'users.txt'));
    expectStopped(run(), /utilisateurs Android illisible \(échec de pm\)/);
  });

  it('ABS-05 lit chaque utilisateur Android : un store dans le second (Dossier sécurisé) arrête', () => {
    scenario({
      users: USERS_TWO,
      packages: { 0: OTHERS, 150: OTHERS + line('com.android.vending') },
    });
    const r = run();
    expectStopped(r, /utilisateur Android 150/);
    expect(r.calls).toContain(`-s ${SERIAL} shell pm list packages -u -i --user 150`);
  });

  it('ABS-05 appli désinstallée en gardant ses données (pm uninstall -k), vue seulement avec -u', () => {
    scenario({
      packages: { 0: OTHERS, 'u-0': OTHERS + line('null') },
      files: { 'dumpsys.txt': dumpsys(0) },
    });
    expectStopped(
      run(),
      /désinstallé en gardant ses données, ou archivé \(utilisateur Android 0\)/,
    );
  });

  it('ABS-05 appli archivée par le store (Android 15), vue seulement avec -u', () => {
    scenario({
      packages: { 0: OTHERS, 'u-0': OTHERS + line('com.android.vending') },
      files: { 'dumpsys.txt': dumpsys(0) },
    });
    expectStopped(run(), /désinstallé en gardant ses données, ou archivé/);
  });

  it('ABS-05 dumpsys montre le paquet que les listes de pm ne voient pas', () => {
    scenario({ packages: { 0: OTHERS }, files: { 'dumpsys.txt': dumpsys(0) } });
    expectStopped(run(), /connu du système mais absent des listes de pm/);
  });

  it('ABS-05 dumpsys montre installed=false pour un autre utilisateur Android', () => {
    scenario({
      users: USERS_TWO,
      packages: { 0: OTHERS + line('null'), 150: OTHERS },
      files: { 'dumpsys.txt': `${dumpsys(150)}    User 0: ceDataInode=2 installed=true\n` },
    });
    expectStopped(run(), /n'est pas installé pour un utilisateur Android/);
  });

  it('ABS-05 dumpsys qui échoue, illisible, ou qui ne voit pas le paquet vu par pm, arrête', () => {
    scenario({ packages: { 0: OTHERS }, files: { 'dumpsys-echec': '' } });
    expectStopped(run(), /échec de dumpsys/);
    fs.rmSync(join(bin, 'dumpsys-echec'));
    scenario({ packages: { 0: OTHERS }, files: { 'dumpsys.txt': '' } });
    expectStopped(run(), /illisible \(dumpsys\)/);
    scenario({
      packages: { 0: OTHERS + line('null') },
      files: { 'dumpsys.txt': `Unable to find package: ${PACKAGE}\n` },
    });
    expectStopped(run(), /vu par pm mais pas par dumpsys/);
  });

  it('ABS-05 un échec d’analyse de la liste (awk, code 2) arrête, il ne vaut pas « absent »', () => {
    scenario({ packages: { 0: OTHERS } });
    write('awk', '#!/bin/sh\nexit 2\n', 0o755);
    expectStopped(run(), /Analyse de la liste de pm impossible/);
  });

  it('ABS-05 s’arrête avant tout appel adb si un parcours vise un autre appId', () => {
    scenario({ packages: { 0: OTHERS } });
    fs.writeFileSync(
      join(root, '.maestro', 'sous-parcours', 'vieux.yaml'),
      'appId: com.jitavision.kila\n---\n',
    );
    const r = run();
    expectStopped(
      r,
      /appId n'est pas com\.jitavision\.presence : \.maestro\/sous-parcours\/vieux\.yaml/,
    );
    expect(r.calls).toEqual([]);
  });

  it('ABS-05 ne confond pas un paquet voisin avec celui de l’appli', () => {
    scenario({
      packages: { 0: `${OTHERS}package:${PACKAGE}.autre  installer=com.android.vending\n` },
    });
    expectInstalled(run());
  });

  it('ABS-05 avec --appareil-reel, s’arrête dès que le paquet est installé, même par adb', () => {
    scenario({ packages: { 0: OTHERS + line('null') } });
    expectStopped(run(['--appareil-reel']), /--appareil-reel est demandé/);
    expectStopped(run(['--appareil-reel'], { FAKE_QEMU: '0' }), /--appareil-reel est demandé/);
  });

  it('ABS-05 continue quand le paquet est installé par adb sur un émulateur (sortie en CRLF)', () => {
    const crlf = (text) => text.replaceAll('\n', '\r\n');
    scenario({ users: crlf(USERS_TWO), packages: { 0: crlf(OTHERS + line('null')), 150: OTHERS } });
    const r = run();
    expect(r.calls).toContain(`-s ${SERIAL} uninstall ${PACKAGE}`);
    expectInstalled(r);
  });

  it('ABS-05 continue quand le paquet est absent, y compris avec --appareil-reel', () => {
    scenario({ packages: { 0: OTHERS } });
    const r = run(['--appareil-reel'], { FAKE_QEMU: '0' });
    expect(r.status).toBe(0);
    expectInstalled(r);
    expect(r.calls.some((c) => c.startsWith('maestro'))).toBe(true);
    expect(r.calls.filter((c) => c.includes('com.jitavision.kila'))).toEqual([]);
  });
});
