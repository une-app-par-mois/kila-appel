/**
 * @jest-environment node
 */
// Ticket 101 (décision du porteur du 2026-12-04) : `scripts/store-android.sh telephone|tablette`
// désinstalle l'appli avant de jouer le parcours des captures. Sa garde, propre au script,
// n'accepte qu'un émulateur (`ro.kernel.qemu` = 1 et un numéro `emulator-<port>`), sans option
// pour un appareil réel, et reprend les contrôles de `scripts/e2e.sh` : installateur adb
// (`installer=null`) pour chaque utilisateur Android, listes avec et sans -u, puis `dumpsys`.
// L'écran (taille, densité, barre d'état, Ne pas déranger) est remis comme il était.
// Le script est copié dans un dépôt temporaire et lancé avec de faux `adb` et `maestro` en tête du
// PATH, comme `scripts/e2e-garde.test.js`. Filets : HOME temporaire, faux outils vérifiés.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');

const REPO = join(__dirname, '..');
const PACKAGE = 'com.jitavision.presence';
const SERIAL = 'emulator-5590';

// Faux adb. `packages-<id>.txt` : `pm list packages -i` ; `packages-u-<id>.txt` : avec -u (à
// défaut, la liste sans -u) ; `dumpsys.txt` (à défaut, déduit des listes) ; FAKE_* : réglages lus.
const FAKE_ADB = `#!/usr/bin/env bash
dir="$FAKE_ADB_DIR"
printf '%s\\n' "$*" >> "$dir/calls.log"
[ "$1" = -s ] && shift 2
user="\${@: -1}"
case "$*" in
  "shell getprop ro.kernel.qemu") echo "\${FAKE_QEMU-1}" ;;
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
      printf '  Package [${PACKAGE}] (e6bce38):\\n    User 0: ceDataInode=1 installed=true\\n'
    else echo 'Unable to find package: ${PACKAGE}'; fi ;;
  "shell date +%F") echo "\${FAKE_DATE-2026-12-04}" ;;
  "shell date +%H:%M") echo 14:07 ;;
  "shell wm size") printf "\${FAKE_WM_SIZE-Physical size: 1080x2400\\nOverride size: 411x914}\\n" ;;
  "shell wm density") printf "\${FAKE_WM_DENSITY-Physical density: 420\\nOverride density: 160}\\n" ;;
  "shell settings get global sysui_demo_allowed") echo "\${FAKE_DEMO-null}" ;;
  "shell settings get global zen_mode") echo "\${FAKE_ZEN-0}" ;;
esac
exit 0
`;
// Faux maestro : note l'appel et écrit, comme le vrai parcours, <PREFIXE>-1-essai.png (avec alpha).
const FAKE_MAESTRO = `#!/usr/bin/env bash
printf 'maestro %s\\n' "$*" >> "$FAKE_ADB_DIR/calls.log"
while [ "$#" -gt 0 ]; do
  case "$1" in
    --test-output-dir) out="$2"; shift ;;
    PREFIXE=*) prefix="\${1#PREFIXE=}" ;;
  esac
  shift
done
mkdir -p "$out"
magick -size 9x16 xc:'#1F3A9380' "PNG32:$out/$prefix-1-essai.png"
exit "\${FAKE_MAESTRO_CODE:-0}"
`;

const USERS = 'Users:\n\tUserInfo{0:Utilisateur:c13} running\n';
const USERS_TWO = `${USERS}\tUserInfo{10:Profil:1030} running\n`;
const OTHERS =
  'package:com.android.settings  installer=null\npackage:com.example.notes  installer=com.android.vending\n';
const line = (installer) => `package:${PACKAGE}  installer=${installer}\n`;
const dumpsys = (user) =>
  `  Package [${PACKAGE}] (742e1d1):\n    User ${user}: ceDataInode=1 installed=false\n`;

let root;
let bin;
const write = (name, text, mode) => {
  fs.writeFileSync(join(bin, name), text);
  if (mode) fs.chmodSync(join(bin, name), mode);
};
beforeEach(() => {
  root = fs.mkdtempSync(join(tmpdir(), 'store-garde-'));
  bin = join(root, 'bin');
  fs.mkdirSync(bin);
  fs.mkdirSync(join(root, 'scripts'));
  fs.copyFileSync(
    join(REPO, 'scripts', 'store-android.sh'),
    join(root, 'scripts', 'store-android.sh'),
  );
  fs.symlinkSync(join(REPO, 'scripts', 'e2e'), join(root, 'scripts', 'e2e'));
  for (const name of ['node_modules', 'src']) fs.symlinkSync(join(REPO, name), join(root, name));
  fs.mkdirSync(join(root, '.maestro', 'captures'), { recursive: true });
  fs.writeFileSync(
    join(root, '.maestro', 'captures', 'captures-store.yaml'),
    `appId: ${PACKAGE}\n---\n`,
  );
  write('adb', FAKE_ADB, 0o755);
  write('maestro', FAKE_MAESTRO, 0o755);
  write('app.apk', 'apk factice');
  write('users.txt', USERS);
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

function env(extra) {
  const all = {
    ...process.env,
    ANDROID_SERIAL: SERIAL,
    FAKE_ADB_DIR: bin,
    HOME: root,
    PATH: `${bin}:${dirname(process.execPath)}:/usr/bin:/bin`,
    ...extra,
  };
  for (const key of Object.keys(all)) if (all[key] === undefined) delete all[key];
  return all;
}

function run({ args = ['telephone'], extra = {}, packages = { 0: OTHERS }, files = {} } = {}) {
  for (const [id, text] of Object.entries(packages)) write(`packages-${id}.txt`, text);
  for (const [name, text] of Object.entries(files)) write(name, text);
  for (const tool of ['adb', 'maestro']) {
    const which = spawnSync('bash', ['-c', `command -v ${tool}`], { env: env(extra) });
    if (String(which.stdout).trim() !== join(bin, tool))
      throw new Error(`le faux ${tool} n’est pas en tête du PATH`);
  }
  fs.rmSync(join(bin, 'calls.log'), { force: true });
  const apk = join(bin, 'app.apk');
  const result = spawnSync('bash', [join(root, 'scripts', 'store-android.sh'), ...args, apk], {
    env: env(extra),
    encoding: 'utf8',
    timeout: 60_000,
  });
  let calls = [];
  try {
    calls = fs.readFileSync(join(bin, 'calls.log'), 'utf8').split('\n').filter(Boolean);
  } catch {}
  const touches = calls.filter((c) =>
    / (uninstall|install|push|wm size \S|wm density \S|settings put|settings delete|cmd) /.test(
      ` ${c} `,
    ),
  );
  return { status: result.status, stderr: result.stderr, calls, touches, apk };
}
const adb = (command) => `-s ${SERIAL} shell ${command}`;

const expectStopped = (r, reason) => {
  expect(r.touches).toEqual([]);
  expect(r.calls.some((c) => c.startsWith('maestro'))).toBe(false);
  expect(r.status).not.toBe(0);
  expect(r.stderr).toMatch(reason);
};

describe('101 garde de store-android.sh : émulateur seulement, jamais une appli d’un store', () => {
  it.each([
    'R5CX12345',
    'localhost:5555',
    '',
    'emulator-',
    'emulator-5554x',
    'x-emulator-5554',
    'emulator-5554 ',
  ])('101 refuse le numéro de série « %s », même avec qemu à 1', (serial) => {
    const r = run({ extra: { ANDROID_SERIAL: serial } });
    expectStopped(r, /ANDROID_SERIAL/);
    expect(r.calls).toEqual([]);
  });

  it('101 refuse sans ANDROID_SERIAL, ou sans qemu à 1, sans option pour passer outre', () => {
    expectStopped(run({ extra: { ANDROID_SERIAL: undefined } }), /ANDROID_SERIAL/);
    for (const qemu of ['0', '']) expectStopped(run({ extra: { FAKE_QEMU: qemu } }), /émulateur/);
    expectStopped(run({ args: ['--appareil-reel', 'telephone'] }), /Usage/);
    expectStopped(run({ args: ['montre'] }), /Usage/);
  });

  it('101 contrôles préalables : date de l’appareil illisible', () => {
    expectStopped(run({ extra: { FAKE_DATE: 'jeudi' } }), /Date de l'appareil illisible/);
  });

  it.each(['com.android.vending', 'com.sec.android.easyMover', ''])(
    '101 s’arrête sans rien désinstaller quand presence est installé par « %s »',
    (installer) => {
      expectStopped(run({ packages: { 0: OTHERS + line(installer) } }), /pas par adb/);
    },
  );

  it('101 lit chaque utilisateur : presence venue de Play dans le profil 10 seulement arrête', () => {
    write('users.txt', USERS_TWO);
    const r = run({ packages: { 0: OTHERS, 10: OTHERS + line('com.android.vending') } });
    expectStopped(r, /utilisateur Android 10/);
  });

  it('101 s’arrête sur une liste vide ou illisible, ou un échec de pm', () => {
    expectStopped(run({ packages: { 0: '' } }), /illisible/);
    expectStopped(run({ packages: { 0: 'Error: java.lang.SecurityException\n' } }), /illisible/);
    write('users.txt', '');
    expectStopped(run(), /utilisateurs Android illisible/);
    fs.rmSync(join(bin, 'users.txt'));
    expectStopped(run(), /utilisateurs Android illisible \(échec de pm\)/);
    write('users.txt', USERS);
    fs.rmSync(join(bin, 'packages-0.txt'));
    expectStopped(run({ packages: {} }), /illisible \(échec de pm\)/);
  });

  it('101 appli désinstallée en gardant ses données, ou archivée : vue seulement avec -u', () => {
    const r = run({
      packages: { 0: OTHERS, 'u-0': OTHERS + line('null') },
      files: { 'dumpsys.txt': dumpsys(0) },
    });
    expectStopped(r, /désinstallé en gardant ses données, ou archivé/);
  });

  it('101 second regard de dumpsys : paquet inconnu des listes, installed=false, échec', () => {
    expectStopped(run({ files: { 'dumpsys.txt': dumpsys(0) } }), /absent des listes de pm/);
    write('users.txt', USERS_TWO);
    const shown = { 0: OTHERS + line('null'), 10: OTHERS };
    expectStopped(
      run({
        packages: shown,
        files: { 'dumpsys.txt': `${dumpsys(10)}    User 0: installed=true\n` },
      }),
      /pas installé pour un utilisateur Android/,
    );
    fs.rmSync(join(bin, 'dumpsys.txt'));
    expectStopped(run({ files: { 'dumpsys-echec': '' } }), /échec de dumpsys/);
    fs.rmSync(join(bin, 'dumpsys-echec'));
    expectStopped(run({ files: { 'dumpsys.txt': '' } }), /illisible \(dumpsys\)/);
  });

  it('101 ne confond pas un paquet voisin avec celui de l’appli', () => {
    const next = `${OTHERS}package:${PACKAGE}.autre  installer=com.android.vending\n`;
    const r = run({ packages: { 0: next } });
    expect(r.calls).toContain(`-s ${SERIAL} install ${r.apk}`);
  });
});

describe('101 écran de store-android.sh : remis comme il était', () => {
  it('101 téléphone : 1080x1920 pour le parcours, puis la taille et la densité lues avant', () => {
    const r = run({
      packages: { 0: OTHERS + line('null') },
      extra: { FAKE_DEMO: '0', FAKE_ZEN: '1' },
    });
    expect(r.status).toBe(0);
    expect(r.calls).toContain(`-s ${SERIAL} install ${r.apk}`);
    const flow = r.calls.findIndex((c) => c.startsWith('maestro'));
    expect(r.calls.indexOf(adb('wm size 1080x1920'))).toBeLessThan(flow);
    expect(r.calls.indexOf(adb('cmd notification set_dnd off'))).toBeLessThan(flow);
    expect(r.calls[flow]).toContain(`--device ${SERIAL}`);
    expect(r.calls[flow]).toContain('.maestro/captures/captures-store.yaml');
    expect(r.calls.slice(flow)).toEqual(
      expect.arrayContaining([
        adb('wm size 411x914'),
        adb('wm density 160'),
        adb('settings put global sysui_demo_allowed 0'),
        adb('cmd notification set_dnd priority'),
      ]),
    );
    const shot = fs.readFileSync(
      join(root, 'store', 'android', 'captures', 'telephone-1-essai.png'),
    );
    expect(shot[25]).toBe(2);
  });

  it('101 tablette sans réglage forcé : 1440x2560, puis reset ; démonstration non réglée : effacée', () => {
    const r = run({
      args: ['tablette'],
      extra: { FAKE_WM_SIZE: 'Physical size: 1600x2560', FAKE_WM_DENSITY: 'Physical density: 320' },
    });
    expect(r.status).toBe(0);
    expect(r.calls).toContain(adb('wm size 1440x2560'));
    expect(r.calls).toContain(adb('wm size reset'));
    expect(r.calls).toContain(adb('wm density reset'));
    expect(r.calls).toContain(adb('settings delete global sysui_demo_allowed'));
    expect(r.calls.filter((c) => c.includes('set_dnd'))).toEqual([]);
  });

  it('101 remet l’écran même quand le parcours échoue', () => {
    const r = run({ extra: { FAKE_MAESTRO_CODE: '1' } });
    expect(r.status).not.toBe(0);
    expect(r.calls).toContain(adb('wm size 411x914'));
    expect(r.calls).toContain(adb('wm density 160'));
  });

  it('101 ne touche à rien de l’écran tant que wm n’a pas été réglé', () => {
    const r = run({ files: { 'dumpsys-echec': '' } });
    expect(r.status).not.toBe(0);
    expect(r.touches).toEqual([]);
  });
});
