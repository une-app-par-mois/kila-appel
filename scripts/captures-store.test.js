/**
 * @jest-environment node
 */
// Ticket 101 (décision du porteur du 2026-12-04) : `scripts/captures-store.sh` désinstalle l'appli
// avant de jouer le parcours des captures. Sa garde, propre au script, n'accepte qu'un émulateur
// (`ro.kernel.qemu` = 1 et un numéro `emulator-*`), sans option pour un appareil réel, et s'arrête
// si `com.jitavision.presence` est installé par un autre installateur que adb (`installer=null`).
// Le script est copié dans un dépôt temporaire et lancé avec de faux `adb` et `maestro` en tête du
// PATH, comme `scripts/e2e-garde.test.js`. Filets : HOME temporaire, faux outils vérifiés.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');

const REPO = join(__dirname, '..');
const PACKAGE = 'com.jitavision.presence';
const SERIAL = 'emulator-5590';

// Faux adb : note chaque appel, répond aux questions du script à partir des fichiers du dossier.
// `packages-<id>.txt` : `pm list packages -u -i --user <id>` ; absent : échec de pm.
const FAKE_ADB = `#!/usr/bin/env bash
dir="$FAKE_ADB_DIR"
printf '%s\\n' "$*" >> "$dir/calls.log"
[ "$1" = -s ] && shift 2
user="\${@: -1}"
case "$*" in
  "shell getprop ro.kernel.qemu") echo "\${FAKE_QEMU-1}" ;;
  "shell pm list users") cat "$dir/users.txt" 2>/dev/null || exit 1 ;;
  "shell pm list packages -u -i --user "*)
    [ -f "$dir/packages-$user.txt" ] || exit 1
    cat "$dir/packages-$user.txt" ;;
  "shell date +%F") echo 2026-12-04 ;;
esac
exit 0
`;
// Faux maestro : note l'appel et, comme le vrai parcours, écrit une capture <PREFIXE>-1-essai.png
// (avec alpha) dans le dossier de sortie.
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
const OTHERS =
  'package:com.android.settings  installer=null\npackage:com.example.notes  installer=com.android.vending\n';
const line = (installer) => `package:${PACKAGE}  installer=${installer}\n`;

let root;
let bin;
const write = (name, text, mode) => {
  fs.writeFileSync(join(bin, name), text);
  if (mode) fs.chmodSync(join(bin, name), mode);
};
beforeEach(() => {
  root = fs.mkdtempSync(join(tmpdir(), 'captures-garde-'));
  bin = join(root, 'bin');
  fs.mkdirSync(bin);
  fs.mkdirSync(join(root, 'scripts'));
  fs.copyFileSync(
    join(REPO, 'scripts', 'captures-store.sh'),
    join(root, 'scripts', 'captures-store.sh'),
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
  const base = { ...process.env };
  delete base.ANDROID_SERIAL;
  const all = {
    ...base,
    ANDROID_SERIAL: SERIAL,
    FAKE_ADB_DIR: bin,
    HOME: root,
    PATH: `${bin}:${dirname(process.execPath)}:/usr/bin:/bin`,
    ...extra,
  };
  for (const key of Object.keys(all)) if (all[key] === undefined) delete all[key];
  return all;
}

function run({ args = ['telephone'], extra = {}, packages = OTHERS } = {}) {
  if (packages !== null) write('packages-0.txt', packages);
  for (const tool of ['adb', 'maestro']) {
    const which = spawnSync('bash', ['-c', `command -v ${tool}`], { env: env(extra) });
    if (String(which.stdout).trim() !== join(bin, tool))
      throw new Error(`le faux ${tool} n’est pas en tête du PATH`);
  }
  fs.rmSync(join(bin, 'calls.log'), { force: true });
  const apk = join(bin, 'app.apk');
  const result = spawnSync('bash', [join(root, 'scripts', 'captures-store.sh'), ...args, apk], {
    env: env(extra),
    encoding: 'utf8',
    timeout: 60_000,
  });
  let calls = [];
  try {
    calls = fs.readFileSync(join(bin, 'calls.log'), 'utf8').split('\n').filter(Boolean);
  } catch {}
  const touches = calls.filter((c) => / (uninstall|install|push|wm) /.test(` ${c} `));
  return { status: result.status, stderr: result.stderr, calls, touches, apk };
}

const expectStopped = (r, reason) => {
  expect(r.touches).toEqual([]);
  expect(r.calls.some((c) => c.startsWith('maestro'))).toBe(false);
  expect(r.status).not.toBe(0);
  expect(r.stderr).toMatch(reason);
};

describe('101 garde de captures-store.sh : émulateur seulement, jamais une appli d’un store', () => {
  it('101 refuse un numéro de série qui n’est pas emulator-*, même avec qemu à 1', () => {
    for (const serial of ['R5CX12345', 'localhost:5555', '']) {
      const r = run({ extra: { ANDROID_SERIAL: serial } });
      expectStopped(r, /émulateur|ANDROID_SERIAL/);
      expect(r.calls).toEqual([]);
    }
  });

  it('101 refuse sans ANDROID_SERIAL : jamais de choix d’appareil implicite', () => {
    const r = run({ extra: { ANDROID_SERIAL: undefined } });
    expectStopped(r, /ANDROID_SERIAL/);
    expect(r.calls).toEqual([]);
  });

  it('101 refuse un appareil dont ro.kernel.qemu n’est pas 1, sans option pour passer outre', () => {
    for (const qemu of ['0', '']) expectStopped(run({ extra: { FAKE_QEMU: qemu } }), /émulateur/);
    expectStopped(run({ args: ['--appareil-reel', 'telephone'] }), /Usage/);
  });

  it('101 refuse un mode autre que telephone ou tablette', () => {
    expectStopped(run({ args: ['montre'] }), /Usage/);
  });

  it.each(['com.android.vending', 'com.sec.android.easyMover', ''])(
    '101 s’arrête sans rien désinstaller quand presence est installé par « %s »',
    (installer) => {
      expectStopped(run({ packages: OTHERS + line(installer) }), /pas par adb/);
    },
  );

  it('101 s’arrête sur une sortie de pm vide, illisible, ou un échec de pm', () => {
    expectStopped(run({ packages: '' }), /illisible/);
    expectStopped(run({ packages: 'Error: java.lang.SecurityException\n' }), /illisible/);
    expectStopped(run({ packages: null }), /illisible/);
    fs.rmSync(join(bin, 'users.txt'));
    expectStopped(run(), /utilisateurs Android illisible/);
  });

  it('101 ne confond pas un paquet voisin avec celui de l’appli', () => {
    const r = run({
      packages: `${OTHERS}package:${PACKAGE}.autre  installer=com.android.vending\n`,
    });
    expect(r.calls).toContain(`-s ${SERIAL} install ${r.apk}`);
  });

  it('101 téléphone : installe, règle 1080x1920, joue le parcours, remet 411x914 densité 160', () => {
    const r = run({ packages: OTHERS + line('null') });
    expect(r.status).toBe(0);
    expect(r.calls).toContain(`-s ${SERIAL} uninstall ${PACKAGE}`);
    expect(r.calls).toContain(`-s ${SERIAL} install ${r.apk}`);
    const size = r.calls.indexOf(`-s ${SERIAL} shell wm size 1080x1920`);
    const flow = r.calls.findIndex((c) => c.startsWith('maestro'));
    expect(size).toBeGreaterThan(-1);
    expect(flow).toBeGreaterThan(size);
    expect(r.calls[flow]).toContain(`--device ${SERIAL}`);
    expect(r.calls[flow]).toContain('.maestro/captures/captures-store.yaml');
    expect(r.calls.slice(flow)).toEqual(
      expect.arrayContaining([
        `-s ${SERIAL} shell wm size 411x914`,
        `-s ${SERIAL} shell wm density 160`,
      ]),
    );
    const shot = fs.readFileSync(
      join(root, 'store', 'android', 'captures', 'telephone-1-essai.png'),
    );
    expect(shot[25]).toBe(2);
  });

  it('101 remet l’émulateur à 411x914 même quand le parcours échoue', () => {
    const r = run({ extra: { FAKE_MAESTRO_CODE: '1' } });
    expect(r.status).not.toBe(0);
    expect(r.calls).toContain(`-s ${SERIAL} shell wm size 411x914`);
    expect(r.calls).toContain(`-s ${SERIAL} shell wm density 160`);
  });

  it('101 tablette : 1440x2560 (9:16), puis taille et densité d’origine', () => {
    const r = run({ args: ['tablette'] });
    expect(r.status).toBe(0);
    expect(r.calls).toContain(`-s ${SERIAL} shell wm size 1440x2560`);
    expect(r.calls).toContain(`-s ${SERIAL} shell wm size reset`);
    expect(r.calls).toContain(`-s ${SERIAL} shell wm density reset`);
  });
});
