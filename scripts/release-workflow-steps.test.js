/**
 * @jest-environment node
 */
// SEC-15 (ticket 099, revue de sécurité M1) : les étapes de contrôle, de signature et de
// publication de `.github/workflows/release.yml` sont comparées par égalité exacte, pour qu'aucun
// contrôle ne puisse être neutralisé (`|| true`, condition inversée, chemin élargi) sans qu'un
// test échoue. Changer une de ces étapes demande de changer ce test, donc une relecture.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const lines = readFileSync(
  join(__dirname, '..', '.github', 'workflows', 'release.yml'),
  'utf8',
).split('\n');

/** Texte d'une étape nommée : sa ligne `- name:` et les lignes plus indentées qui la suivent. */
const step = (name) => {
  const start = lines.indexOf(`      - name: ${name}`);
  if (start < 0) return undefined;
  let end = start + 1;
  while (end < lines.length && lines[end].startsWith('        ')) end += 1;
  return lines.slice(start, end).join('\n');
};
const expected = (...body) => body.join('\n');
// « $ » seul, pour écrire `${{ … }}` et `${VAR}` du workflow sans gabarit de chaîne trompeur.
const D = '$';

describe('SEC-15 étapes de la tâche checks, exactes', () => {
  it('SEC-15 refuse un commit de tag qui ne descend pas de main', () => {
    expect(step('Le commit du tag est sur main')).toBe(
      expected(
        '      - name: Le commit du tag est sur main',
        '        run: |',
        '          git fetch --no-tags origin +refs/heads/main:refs/remotes/origin/main',
        '          if ! git merge-base --is-ancestor "$GITHUB_SHA" refs/remotes/origin/main; then',
        '            echo "::error::Le commit du tag ne descend pas de main : release refusée."',
        '            exit 1',
        '          fi',
      ),
    );
  });

  it('Q8 compare le tag à la version d’app.json', () => {
    expect(step('Tag égal à la version d’app.json')).toBe(
      expected(
        '      - name: Tag égal à la version d’app.json',
        '        run: node scripts/version-code.js "$GITHUB_REF_NAME"',
      ),
    );
  });

  it('SEC-15 (C1) valide l’empreinte épinglée avant l’approbation, sans secret', () => {
    expect(step('Empreinte de la clé d’envoi épinglée')).toBe(
      expected(
        '      - name: Empreinte de la clé d’envoi épinglée',
        '        run: node scripts/upload-cert.js --check-file',
      ),
    );
  });

  it('SEC-15 lance la suite de tests complète', () => {
    expect(step('Tests')).toBe(expected('      - name: Tests', '        run: ./scripts/test.sh'));
  });
});

describe('SEC-15 étapes de la tâche build, exactes', () => {
  it('SEC-15 décode la clé sous umask 077, retire le base64 de l’environnement, appelle build.sh', () => {
    expect(step('Build')).toBe(
      expected(
        '      - name: Build',
        '        env:',
        `          KILA_UPLOAD_STORE_BASE64: ${D}{{ secrets.KILA_UPLOAD_STORE_BASE64 }}`,
        `          KILA_UPLOAD_STORE_PASSWORD: ${D}{{ secrets.KILA_UPLOAD_STORE_PASSWORD }}`,
        `          KILA_UPLOAD_KEY_ALIAS: ${D}{{ secrets.KILA_UPLOAD_KEY_ALIAS }}`,
        `          KILA_UPLOAD_KEY_PASSWORD: ${D}{{ secrets.KILA_UPLOAD_KEY_PASSWORD }}`,
        '        run: |',
        '          umask 077',
        '          store="$RUNNER_TEMP/kila-upload.keystore"',
        '          base64 --decode <<<"$KILA_UPLOAD_STORE_BASE64" > "$store"',
        '          unset KILA_UPLOAD_STORE_BASE64',
        '          export KILA_UPLOAD_STORE_FILE="$store"',
        '          ./scripts/build.sh "$GITHUB_REF_NAME"',
      ),
    );
  });

  it('SEC-15 efface la clé même en cas d’échec', () => {
    expect(step('Effacer la clé d’envoi')).toBe(
      expected(
        '      - name: Effacer la clé d’envoi',
        '        if: always()',
        '        run: rm -f -- "$RUNNER_TEMP/kila-upload.keystore"',
      ),
    );
  });

  it('Q8 calcule l’empreinte du seul AAB du tag', () => {
    expect(step('Empreintes SHA-256')).toBe(
      expected(
        '      - name: Empreintes SHA-256',
        '        run: |',
        `          version="${D}{GITHUB_REF_NAME#v}"`,
        '          cd dist',
        '          sha256sum -- "kila-$version.aab" > SHA256SUMS.txt',
        '          cat SHA256SUMS.txt',
      ),
    );
  });

  it('SEC-15 (F2) ne passe en artefact que l’AAB et SHA256SUMS.txt, gardés un jour', () => {
    expect(step('Artefact de l’AAB')).toBe(
      expected(
        '      - name: Artefact de l’AAB',
        '        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2',
        '        with:',
        '          name: kila-aab',
        '          path: |',
        '            dist/kila-*.aab',
        '            dist/SHA256SUMS.txt',
        '          if-no-files-found: error',
        '          retention-days: 1',
      ),
    );
  });
});

describe('SEC-15 étapes de la tâche publish, exactes', () => {
  it('Q8 refuse un dist/ autre que l’AAB du tag et SHA256SUMS.txt, puis revérifie l’empreinte', () => {
    expect(step('Contenu de la release')).toBe(
      expected(
        '      - name: Contenu de la release',
        '        run: |',
        `          version="${D}{GITHUB_REF_NAME#v}"`,
        '          expected="$(printf \'%s\\n\' SHA256SUMS.txt "kila-$version.aab" | sort)"',
        '          actual="$(find dist -mindepth 1 -printf \'%P\\n\' | sort)"',
        '          if [ "$actual" != "$expected" ]; then',
        '            echo "::error::dist/ doit contenir exactement l\'AAB du tag et SHA256SUMS.txt."',
        '            exit 1',
        '          fi',
        '          listed="$(cut -d \' \' -f 3- dist/SHA256SUMS.txt)"',
        '          if [ "$listed" != "kila-$version.aab" ]; then',
        '            echo "::error::SHA256SUMS.txt doit lister le seul AAB du tag."',
        '            exit 1',
        '          fi',
        '          cd dist',
        '          sha256sum --strict --check SHA256SUMS.txt',
      ),
    );
  });

  it('SEC-15 atteste la provenance de l’AAB', () => {
    expect(step('Attestation de provenance')).toBe(
      expected(
        '      - name: Attestation de provenance',
        '        uses: actions/attest-build-provenance@4d101475d8b20a2381f78447822ac1eab6504dd8 # v4.2.2',
        '        with:',
        '          subject-path: "dist/kila-*.aab"',
      ),
    );
  });

  it('SEC-15 (M2) refuse un tag déplacé, puis crée la release en brouillon', () => {
    expect(step('Release en brouillon')).toBe(
      expected(
        '      - name: Release en brouillon',
        '        env:',
        `          GH_TOKEN: ${D}{{ github.token }}`,
        '        run: |',
        '          tag_sha="$(gh api "repos/$GITHUB_REPOSITORY/commits/$GITHUB_REF_NAME" --jq .sha)"',
        '          if [ "$tag_sha" != "$GITHUB_SHA" ]; then',
        '            echo "::error::Le tag ne désigne plus le commit construit : release refusée."',
        '            exit 1',
        '          fi',
        `          version="${D}{GITHUB_REF_NAME#v}"`,
        '          gh release create "$GITHUB_REF_NAME" "dist/kila-$version.aab" dist/SHA256SUMS.txt \\',
        '            --repo "$GITHUB_REPOSITORY" --title "$GITHUB_REF_NAME" \\',
        '            --verify-tag --draft --generate-notes',
      ),
    );
  });
});
