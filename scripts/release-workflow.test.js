/**
 * @jest-environment node
 */
// SEC-15 (ticket 099) : invariants de la chaîne de publication, lus dans le texte de
// `.github/workflows/release.yml` (aucun analyseur YAML : pas de dépendance nouvelle). Le workflow
// ne tourne qu'au tag ; ces contrôles empêchent qu'une modification l'affaiblisse en silence.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const raw = readFileSync(join(__dirname, '..', '.github', 'workflows', 'release.yml'), 'utf8');
// Structure lue sans les commentaires (lignes entières et fins de ligne « # … ») ; les motifs
// interdits sont cherchés dans le texte brut, commentaires compris.
const text = raw
  .split('\n')
  .filter((line) => !/^\s*#/.test(line))
  .map((line) => line.replace(/ +# .*$/, ''))
  .join('\n');

/** Blocs des tâches, par nom (clés à deux espaces sous `jobs:`). */
const jobs = Object.fromEntries(
  text
    .slice(text.indexOf('\njobs:\n'))
    .split(/^ {2}(?=[a-z-]+:$)/m)
    .slice(1)
    .map((block) => [block.slice(0, block.indexOf(':')), block]),
);
/** Étapes d'une tâche (éléments de `steps:` à six espaces). */
const steps = (job) => jobs[job].split(/^ {6}- /m).slice(1);
const stepNamed = (job, name) => steps(job).find((s) => s.startsWith(`name: ${name}\n`));
const head = text.slice(0, text.indexOf('\njobs:\n'));

describe('SEC-15 déclenchement et permissions du workflow de publication', () => {
  it('SEC-15 ne part que d’un tag vX.Y.Z : ni workflow_dispatch, ni branche, ni PR', () => {
    expect(head).toMatch(/^on:\n {2}push:\n {4}tags: \["v\*\.\*\.\*"\]\n/m);
    expect(raw).not.toMatch(/workflow_dispatch|pull_request|branches:|schedule:/);
  });

  it('SEC-15 n’accorde aucune permission par défaut et ne s’annule jamais en cours', () => {
    expect(head).toMatch(/^permissions: \{\}$/m);
    expect(head).toMatch(/^concurrency:\n {2}group: release\n {2}cancel-in-progress: false$/m);
  });

  it('SEC-15 a trois tâches, enchaînées, gardées sur le dépôt et bornées dans le temps', () => {
    expect(Object.keys(jobs)).toEqual(['checks', 'build', 'publish']);
    expect(jobs.build).toMatch(/^ {4}needs: checks$/m);
    expect(jobs.publish).toMatch(/^ {4}needs: build$/m);
    for (const job of Object.values(jobs)) {
      expect(job).toMatch(/^ {4}if: github\.repository == 'une-app-par-mois\/kila-appel'$/m);
      expect(job).toMatch(/^ {4}timeout-minutes: \d+$/m);
    }
  });

  it('SEC-15 donne à chaque tâche ses seules permissions', () => {
    const permissions = (job) => jobs[job].match(/^ {4}permissions:\n((?: {6}.+\n)+)/m)[1];
    expect(permissions('checks')).toBe('      contents: read\n');
    expect(permissions('build')).toBe('      contents: read\n');
    expect(permissions('publish')).toBe(
      '      contents: write\n      id-token: write\n      attestations: write\n',
    );
  });

  it('SEC-04 épingle chaque action par l’empreinte de son commit', () => {
    const uses = text.match(/uses: \S+/g);
    expect(uses.length).toBeGreaterThan(0);
    for (const u of uses) expect(u).toMatch(/^uses: [\w.-]+\/[\w.-]+@[0-9a-f]{40}$/);
  });

  it('SEC-04 (C2) ne garde aucun cache : setup-node le désactive, aucun autre cache', () => {
    const setupNodes = raw.split(/^ {6}- /m).filter((s) => s.includes('actions/setup-node@'));
    expect(setupNodes.length).toBe(2);
    for (const s of setupNodes) expect(s).toMatch(/^ {10}package-manager-cache: false$/m);
    const others = raw.replaceAll('\n          package-manager-cache: false\n', '\n');
    expect(others).not.toMatch(/cache|\.gradle/i);
  });

  it('SEC-04 (C2) package.json n’a pas de champ packageManager (cache automatique de setup-node)', () => {
    const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8'));
    expect(Object.hasOwn(pkg, 'packageManager')).toBe(false);
    expect(Object.hasOwn(pkg.devEngines ?? {}, 'packageManager')).toBe(false);
  });

  it('SEC-15 enchaîne exactement ces étapes, dans cet ordre', () => {
    const first = (job) => steps(job).map((s) => s.slice(0, s.indexOf('\n')));
    expect(first('checks')).toEqual([
      'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
      'name: Le commit du tag est sur main',
      'uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1',
      'uses: actions/setup-java@d1374f8ac74474200d16ef8ecee22c7ae7a51880',
      'name: Tag égal à la version d’app.json',
      'name: Empreinte de la clé d’envoi épinglée',
      'name: Installation',
      'name: Tests',
    ]);
    expect(first('build')).toEqual([
      'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
      'uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1',
      'uses: actions/setup-java@d1374f8ac74474200d16ef8ecee22c7ae7a51880',
      'name: Installation',
      'name: Build',
      'name: Effacer la clé d’envoi',
      'name: Empreintes SHA-256',
      'name: Artefact de l’AAB',
    ]);
    expect(first('publish')).toEqual([
      'name: Téléchargement de l’artefact',
      'name: Contenu de la release',
      'name: Attestation de provenance',
      'name: Release en brouillon',
    ]);
  });
});

describe('SEC-15 secrets et clé d’envoi', () => {
  it('SEC-15 seule l’étape Build de la tâche de l’environnement release lit des secrets', () => {
    expect(text.match(/environment:.*/g)).toEqual(['environment: release']);
    expect(jobs.build).toMatch(/^ {4}environment: release$/m);
    const readers = Object.keys(jobs).flatMap((job) =>
      steps(job)
        .filter((s) => s.includes('secrets.'))
        .map((s) => `${job}/${s.slice(0, s.indexOf('\n'))}`),
    );
    expect(readers).toEqual(['build/name: Build']);
    expect(stepNamed('build', 'Build').match(/secrets\.\w+/g)).toEqual([
      'secrets.KILA_UPLOAD_STORE_BASE64',
      'secrets.KILA_UPLOAD_STORE_PASSWORD',
      'secrets.KILA_UPLOAD_KEY_ALIAS',
      'secrets.KILA_UPLOAD_KEY_PASSWORD',
    ]);
  });

  it('SEC-15 décode la clé sous umask 077 dans $RUNNER_TEMP, puis appelle build.sh', () => {
    const build = stepNamed('build', 'Build');
    const order = ['umask 077', '"$RUNNER_TEMP/', 'base64 --decode', './scripts/build.sh'];
    const at = order.map((s) => build.indexOf(s));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(build).toMatch(/export KILA_UPLOAD_STORE_FILE=/);
  });

  it('SEC-15 efface la clé dans une étape lancée même en cas d’échec', () => {
    const erase = stepNamed('build', 'Effacer la clé d’envoi');
    expect(erase).toMatch(/^ {8}if: always\(\)$/m);
    expect(erase).toMatch(/rm -f -- "\$RUNNER_TEMP\/kila-upload\.keystore"/);
    expect(stepNamed('build', 'Build')).toMatch(/"\$RUNNER_TEMP\/kila-upload\.keystore"/);
  });

  it('SEC-15 n’affiche rien : ni trace du shell, ni mode débogage, ni echo d’une variable', () => {
    expect(raw).not.toMatch(/set -x|bash -x|-o xtrace|--debug|--scan|--info|ACTIONS_STEP_DEBUG/);
    for (const line of raw.split('\n').filter((l) => /\becho\b/.test(l))) {
      expect(line).not.toMatch(/\$/);
    }
    expect(raw).not.toMatch(/\b(printf|echo|cat)\b[^\n]*(KILA_|secrets\.)/);
  });

  it('SEC-15 n’écrit jamais dans GITHUB_ENV, GITHUB_OUTPUT ou GITHUB_PATH, n’ignore aucun échec', () => {
    expect(raw).not.toMatch(/GITHUB_ENV|GITHUB_OUTPUT|GITHUB_PATH|GITHUB_STATE/);
    expect(raw).not.toMatch(/\|\| *true|\|\| *:|continue-on-error|set \+e/);
  });

  it('SEC-15 n’écrit d’expression que dans une valeur d’env (jamais dans run, ni ref_name)', () => {
    const lines = raw.split('\n').filter((l) => l.includes('${{'));
    for (const line of lines) {
      expect(line).toMatch(/^ {10}[A-Z0-9_]+: \$\{\{ (secrets\.[A-Z0-9_]+|github\.token) \}\}$/);
    }
    expect(raw).not.toMatch(/ref_name|head_ref|github\.event/);
  });

  it('SEC-15 ne garde jamais les identifiants de checkout', () => {
    const checkouts = text.split(/^ {6}- /m).filter((s) => s.includes('actions/checkout@'));
    expect(checkouts.length).toBe(2);
    for (const c of checkouts) expect(c).toMatch(/^ {10}persist-credentials: false$/m);
  });
});

describe('SEC-15 contrôles avant le build et contenu de la release', () => {
  it('Q8 contrôle tag, version d’app.json, origine du commit et tests avant le build', () => {
    expect(jobs.checks).not.toMatch(/secrets\.|environment:/);
    expect(jobs.checks).toMatch(
      /git merge-base --is-ancestor "\$GITHUB_SHA" refs\/remotes\/origin\/main/,
    );
    expect(jobs.checks).toMatch(/node scripts\/version-code\.js "\$GITHUB_REF_NAME"/);
    expect(jobs.checks).toMatch(/\.\/scripts\/test\.sh/);
    expect(jobs.checks).toMatch(/node-version: "22"/);
    expect(jobs.checks).toMatch(/java-version: "17"/);
  });

  it('Q8 publie exactement l’AAB et SHA256SUMS.txt, revérifiés, sans APK, en brouillon', () => {
    expect(raw).not.toMatch(/\.apk/);
    const publish = jobs.publish;
    expect(publish).not.toMatch(/secrets\.|environment:|actions\/checkout/);
    expect(publish).toMatch(/uses: actions\/download-artifact@/);
    expect(publish).toMatch(/sha256sum --strict --check SHA256SUMS\.txt/);
    expect(publish).toMatch(/uses: actions\/attest-build-provenance@/);
    expect(publish).toMatch(
      /gh release create "\$GITHUB_REF_NAME" "dist\/kila-\$version\.aab" dist\/SHA256SUMS\.txt/,
    );
    for (const flag of ['--verify-tag', '--draft', '--generate-notes']) {
      expect(publish).toContain(flag);
    }
  });

  it('Q8 refuse un dist/ qui contient autre chose que l’AAB du tag et SHA256SUMS.txt', () => {
    const content = stepNamed('publish', 'Contenu de la release');
    expect(content).toMatch(/version="\$\{GITHUB_REF_NAME#v\}"/);
    expect(content).toMatch(/find dist -mindepth 1 -printf '%P\\n' \| sort/);
    expect(content).toMatch(/printf '%s\\n' SHA256SUMS\.txt "kila-\$version\.aab" \| sort/);
  });
});
