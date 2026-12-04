/**
 * @jest-environment node
 */
// Tests du registre des bibliothèques Android (EX-42, CONFORMITE §7), sur un arbre Gradle, des POM
// et des archives fictifs écrits dans un dossier temporaire : aucun Gradle, aucun réseau.
const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { crc32 } = require('node:zlib');
const { parseDependencies, licenceIdOf, buildNatives, serialize } = require('./licences-natives');

/** Archive zip minimale (entrées stockées, sans compression), lisible par `unzip`. */
const zip = (entries) => {
  const parts = [];
  const centrals = [];
  let offset = 0;
  for (const [name, text] of Object.entries(entries)) {
    const [nameBuf, data] = [Buffer.from(name), Buffer.from(text)];
    // Champs communs : version, drapeaux, méthode, date, CRC, tailles, longueur du nom.
    const common = Buffer.alloc(26);
    common.writeUInt16LE(10, 0);
    common.writeUInt32LE(crc32(data), 10);
    common.writeUInt32LE(data.length, 14);
    common.writeUInt32LE(data.length, 18);
    common.writeUInt16LE(nameBuf.length, 22);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    parts.push(Buffer.from([0x50, 0x4b, 3, 4]), common, nameBuf, data);
    centrals.push(Buffer.from([0x50, 0x4b, 1, 2, 10, 0]), common, tail, nameBuf);
    offset += 30 + nameBuf.length + data.length;
  }
  const dir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(centrals.length / 4, 8);
  end.writeUInt16LE(centrals.length / 4, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, dir, end]);
};

const pom = ({ licences = [], parent, organization }) =>
  `<?xml version="1.0"?><project>${
    parent
      ? `<parent><groupId>${parent[0]}</groupId><artifactId>${parent[1]}</artifactId><version>${parent[2]}</version></parent>`
      : ''
  }${organization ? `<organization><name>${organization}</name></organization>` : ''}<licenses>${licences
    .map(([name, url = '']) => `<license><name>${name}</name><url>${url}</url></license>`)
    .join('')}</licenses></project>`;

const APACHE = 'Apache License\nVersion 2.0, January 2004\n(texte fictif)';
let root;
let cache;
let maven;

/** Bibliothèque fictive du cache Gradle (dossiers par empreinte) ; `archive` : entrées zip, ou null. */
const inCache = (coord, pomFields, archive = { 'classes.jar': 'x' }) => {
  const [g, a, v] = coord.split(':');
  const pomDir = join(cache, g, a, v, 'aaaa');
  mkdirSync(pomDir, { recursive: true });
  writeFileSync(join(pomDir, `${a}-${v}.pom`), pom(pomFields));
  if (archive) {
    const binDir = join(cache, g, a, v, 'bbbb');
    mkdirSync(binDir, { recursive: true });
    writeFileSync(join(binDir, `${a}-${v}.aar`), zip(archive));
  }
};

/** `embedded` : fichiers sous une autre licence attendus (aucun par défaut, sauf tests MPL). */
const build = (coords, embedded = []) =>
  buildNatives({
    coords,
    repos: [
      { root: cache, layout: 'gradle' },
      { root: maven, layout: 'maven' },
    ],
    sdkText: 'Android Software Development Kit License Agreement (texte fictif)',
    mplText: 'Mozilla Public License Version 2.0 (texte fictif)',
    embedded,
  });

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'kila-natives-'));
  cache = join(root, 'files-2.1');
  maven = join(root, 'local-maven-repo');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('EX-42 arbre des dépendances Gradle', () => {
  it('garde la version retenue, ignore les projets, les contraintes et les doublons', () => {
    const tree = [
      '> Task :app:dependencies',
      'releaseRuntimeClasspath - Runtime classpath of /release.',
      '+--- project :expo',
      '|    +--- androidx.core:core:1.5.0 -> 1.18.0',
      '|    +--- org.jetbrains.kotlin:kotlin-stdlib -> 2.2.20 (*)',
      '|    \\--- com.facebook.react:react-native:+ -> com.facebook.react:react-android:0.88.1',
      '+--- androidx.core:core:1.18.0 (*)',
      '+--- me.leolin:ShortcutBadger:1.1.22',
      '\\--- androidx.collection:collection:1.4.4 (c)',
    ].join('\n');
    expect(parseDependencies(tree)).toEqual([
      'androidx.core:core:1.18.0',
      'com.facebook.react:react-android:0.88.1',
      'me.leolin:ShortcutBadger:1.1.22',
      'org.jetbrains.kotlin:kotlin-stdlib:2.2.20',
    ]);
  });
});

describe('CONFORMITE §7 noms de licence ramenés aux identifiants (table fermée)', () => {
  it.each([
    ['The Apache Software License, Version 2.0', 'Apache-2.0'],
    ['APACHE-2', 'Apache-2.0'],
    ['MIT license', 'MIT'],
    ['BSD-3-Clause', 'BSD-3-Clause'],
    ['Android Software Development Kit License', 'Android-SDK-License'],
  ])('%s → %s', (name, id) => expect(licenceIdOf({ name, url: '' })).toBe(id));

  it('« BSD License » seul est ambigu : reconnu seulement avec l’adresse de Bolts', () => {
    expect(licenceIdOf({ name: 'BSD License', url: '' })).toBeNull();
    expect(
      licenceIdOf({
        name: 'BSD License',
        url: 'https://github.com/BoltsFramework/Bolts-Android/blob/master/LICENSE',
      }),
    ).toBe('BSD-3-Clause');
  });
});

describe('CONFORMITE §7 refus', () => {
  it('licence refusée (copyleft) : erreur', () => {
    inCache('org.example:copyleft:1.0', { licences: [['GNU General Public License v3']] });
    const { errors } = build(['org.example:copyleft:1.0']);
    expect(errors).toEqual([expect.stringMatching(/org\.example:copyleft:1\.0.*refusée/)]);
  });

  it('licence inconnue, ou aucune ni dans le POM ni chez ses parents : erreur', () => {
    inCache('org.example:etrange:1.0', { licences: [['Licence maison']] });
    inCache('org.example:muet:1.0', {});
    expect(build(['org.example:etrange:1.0', 'org.example:muet:1.0']).errors).toEqual([
      expect.stringMatching(/org\.example:etrange:1\.0.*inconnue/),
      expect.stringMatching(/org\.example:muet:1\.0.*inconnue/),
    ]);
  });

  it('POM introuvable : erreur', () => {
    expect(build(['org.example:fantome:1.0']).errors).toEqual([
      expect.stringMatching(/org\.example:fantome:1\.0.*POM introuvable/),
    ]);
  });

  it('double licence : acceptée si l’une l’est', () => {
    inCache('org.example:double:1.0', { licences: [['GPL-2.0'], ['MIT']] });
    const { registry, errors } = build(['org.example:double:1.0']);
    expect(errors).toEqual([]);
    expect(registry.libraries[0].license).toBe('MIT');
  });
});

describe('CONFORMITE §7 Android SDK License : les 8 bibliothèques nommées seulement', () => {
  const SDK = [['Android Software Development Kit License']];

  it('une bibliothèque nommée est acceptée, avec le texte de la licence', () => {
    inCache('com.google.android.gms:play-services-base:18.1.0', { licences: SDK });
    const { registry, errors } = build(['com.google.android.gms:play-services-base:18.1.0']);
    expect(errors).toEqual([]);
    expect(registry.libraries[0].license).toBe('Android-SDK-License');
    expect(registry.licences['Android-SDK-License']).toMatch(/texte fictif/);
  });

  it('une bibliothèque non nommée fait échouer', () => {
    inCache('com.google.android.gms:play-services-ads:23.0.0', { licences: SDK });
    expect(build(['com.google.android.gms:play-services-ads:23.0.0']).errors).toEqual([
      expect.stringMatching(/play-services-ads:23\.0\.0.*non nommée/),
    ]);
  });
});

describe('EX-42 textes de licence et NOTICE', () => {
  it('NOTICE lue dans l’archive (fins de ligne unifiées) ; texte Apache stocké une seule fois', () => {
    const apache = [['The Apache Software License, Version 2.0']];
    inCache(
      'commons-io:commons-io:2.6',
      { licences: apache },
      {
        'META-INF/LICENSE.txt': APACHE,
        'META-INF/NOTICE.txt': 'Apache Commons IO\r\nCopyright fictif\r\n',
      },
    );
    inCache('androidx.core:core:1.18.0', { licences: apache }, { 'classes.jar': 'x' });
    const { registry, errors } = build(['androidx.core:core:1.18.0', 'commons-io:commons-io:2.6']);
    expect(errors).toEqual([]);
    expect(Object.keys(registry.licences)).toEqual(['Apache-2.0']);
    expect(registry.licences['Apache-2.0']).toBe(APACHE);
    expect(registry.libraries).toEqual([
      { name: 'androidx.core:core', version: '1.18.0', license: 'Apache-2.0' },
      {
        name: 'commons-io:commons-io',
        version: '2.6',
        license: 'Apache-2.0',
        notice: 'Apache Commons IO\nCopyright fictif',
      },
    ]);
  });

  it('texte Apache introuvable dans les archives : erreur', () => {
    inCache('androidx.core:core:1.18.0', { licences: [['Apache-2.0']] });
    expect(build(['androidx.core:core:1.18.0']).errors).toEqual([
      expect.stringMatching(/Apache-2\.0.*texte introuvable/),
    ]);
  });

  it('licence héritée du POM parent, titulaire tiré de l’organisation', () => {
    inCache('com.example:parent:1', { licences: [['MIT']], organization: 'Exemple SA' }, null);
    inCache('com.example:enfant:2.0', { parent: ['com.example', 'parent', '1'] });
    const { registry, errors } = build(['com.example:enfant:2.0']);
    expect(errors).toEqual([]);
    expect(registry.libraries).toEqual([
      { name: 'com.example:enfant', version: '2.0', license: 'MIT', holder: 'Exemple SA' },
    ]);
    expect(registry.licences.MIT).toMatch(/Permission is hereby granted/);
  });

  it('plateforme Maven (BOM) sans archive : rien d’embarqué, absente de la liste', () => {
    inCache('org.jetbrains.kotlin:kotlin-bom:1.8.22', { licences: [['Apache-2.0']] }, null);
    const { registry, errors } = build(['org.jetbrains.kotlin:kotlin-bom:1.8.22']);
    expect(errors).toEqual([]);
    expect(registry.libraries).toEqual([]);
  });

  it('dépôt Maven local d’un module (node_modules/…/local-maven-repo)', () => {
    const dir = join(maven, 'host', 'exp', 'exponent', 'expo.modules.print', '58.0.9');
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, 'expo.modules.print-58.0.9.pom'),
      pom({ licences: [['MIT License']], organization: 'Expo' }),
    );
    writeFileSync(join(dir, 'expo.modules.print-58.0.9.aar'), zip({ 'classes.jar': 'x' }));
    const { registry, errors } = build(['host.exp.exponent:expo.modules.print:58.0.9']);
    expect(errors).toEqual([]);
    expect(registry.libraries[0]).toEqual({
      name: 'host.exp.exponent:expo.modules.print',
      version: '58.0.9',
      license: 'MIT',
      holder: 'Expo',
    });
  });

  it('sérialisation stable, comparée telle quelle par --check', () => {
    const registry = { licences: { MIT: 'x' }, libraries: [] };
    expect(serialize(registry)).toBe(`${JSON.stringify(registry, null, 2)}\n`);
  });
});

describe('CONFORMITE §7 MPL-2.0 : publicsuffixes.gz d’okhttp seul (porteur, 2026-12-04)', () => {
  const OKHTTP = 'com.squareup.okhttp3:okhttp:4.9.2';
  const FILE = 'okhttp3/internal/publicsuffix/publicsuffixes.gz';
  const EMBEDDED = [{ library: 'com.squareup.okhttp3:okhttp', entry: FILE, license: 'MPL-2.0' }];
  const MPL_NOTICE = 'Public Suffix List\nMozilla Public License, v. 2.0';
  const apache = { licences: [['Apache-2.0']] };
  const archive = {
    'META-INF/LICENSE.txt': APACHE,
    [FILE]: 'x',
    'okhttp3/internal/publicsuffix/NOTICE': MPL_NOTICE,
  };

  it('le fichier accepté figure sur une ligne à part, sous MPL-2.0, avec son texte', () => {
    inCache(OKHTTP, apache, archive);
    const { registry, errors } = build([OKHTTP], EMBEDDED);
    expect(errors).toEqual([]);
    expect(registry.libraries.map((l) => [l.name, l.version, l.license])).toEqual([
      ['com.squareup.okhttp3:okhttp', '4.9.2', 'Apache-2.0'],
      [`com.squareup.okhttp3:okhttp/${FILE}`, '4.9.2', 'MPL-2.0'],
    ]);
    expect(registry.licences['MPL-2.0']).toMatch(/Mozilla Public License Version 2\.0/);
  });

  it('une NOTICE MPL dans une autre bibliothèque fait échouer', () => {
    inCache('org.example:autre:1.0', apache, { 'NOTICE.txt': MPL_NOTICE });
    const { errors } = build(['org.example:autre:1.0'], EMBEDDED);
    expect(errors).toContainEqual(expect.stringMatching(/org\.example:autre:1\.0.*MPL/));
  });

  it('le fichier accepté disparaît de l’archive : échec', () => {
    const { [FILE]: _gone, ...without } = archive;
    inCache(OKHTTP, apache, without);
    expect(build([OKHTTP], EMBEDDED).errors).toContainEqual(
      expect.stringMatching(/publicsuffixes\.gz.*absent/),
    );
  });

  it('okhttp disparaît de l’arbre : échec', () => {
    expect(build([], EMBEDDED).errors).toEqual([
      expect.stringMatching(/publicsuffixes\.gz.*absent/),
    ]);
  });
});
