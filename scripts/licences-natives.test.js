/**
 * @jest-environment node
 */
// Tests du registre des bibliothèques Android (EX-42, CONFORMITE §7), sur un arbre Gradle, des POM
// et des archives fictifs écrits dans un dossier temporaire : aucun Gradle, aucun réseau.
const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { crc32 } = require('node:zlib');
const { buildNatives } = require('./licences-natives');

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

/** POM fictif ; `extra` : XML ajouté tel quel (packaging, développeurs…). */
const pom = ({ licences = [], parent, organization, extra = '' }) =>
  `<?xml version="1.0"?><project>${extra}${
    parent
      ? `<parent><groupId>${parent[0]}</groupId><artifactId>${parent[1]}</artifactId><version>${parent[2]}</version></parent>`
      : ''
  }${organization ? `<organization><name>${organization}</name></organization>` : ''}<licenses>${licences
    .map(([name, url = '']) => `<license><name>${name}</name><url>${url}</url></license>`)
    .join('')}</licenses></project>`;

const APACHE = 'Apache License\nVersion 2.0, January 2004\n(texte fictif)';
let [root, cache, maven] = [];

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

  it('plateforme sans archive (packaging pom, ou .module qui redirige) : absente de la liste', () => {
    const bom = { licences: [['Apache-2.0']], extra: '<packaging>pom</packaging>' };
    inCache('org.jetbrains.kotlin:kotlin-bom:1.8.22', bom, null);
    inCache('androidx.collection:collection:1.4.4', { licences: [['Apache-2.0']] }, null);
    const module = { variants: [{ name: 'a', 'available-at': { url: '../collection-jvm' } }] };
    const dir = join(cache, 'androidx.collection', 'collection', '1.4.4', 'cccc');
    mkdirSync(dir);
    writeFileSync(join(dir, 'collection-1.4.4.module'), JSON.stringify(module));
    const coords = [
      'androidx.collection:collection:1.4.4',
      'org.jetbrains.kotlin:kotlin-bom:1.8.22',
    ];
    expect(build(coords)).toEqual({ registry: { licences: {}, libraries: [] }, errors: [] });
  });

  it('bibliothèque sans archive dans aucun dépôt : erreur', () => {
    inCache('org.example:vide:1.0', { licences: [['Apache-2.0']] }, null);
    expect(build(['org.example:vide:1.0']).errors).toEqual([
      'archive introuvable : org.example:vide:1.0',
    ]);
  });

  it('archive dans un autre dépôt que le POM : lue', () => {
    inCache('org.example:ailleurs:1.0', { licences: [['MIT']], organization: 'Ex' }, null);
    const dir = join(maven, 'org', 'example', 'ailleurs', '1.0');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'ailleurs-1.0.aar'), zip({ NOTICE: 'Avis fictif' }));
    const { registry, errors } = build(['org.example:ailleurs:1.0']);
    expect(errors).toEqual([]);
    expect(registry.libraries[0].notice).toBe('Avis fictif');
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

  it('entrée d’archive qui commence par « - » : jamais passée à unzip', () => {
    inCache(
      'org.example:tiret:1.0',
      { licences: [['MIT']], organization: 'Ex' },
      { '-x/NOTICE': 'Non', '-y/COPYING': 'GPL-3.0' },
    );
    const { registry, errors } = build(['org.example:tiret:1.0']);
    expect([registry.libraries[0].notice, errors]).toEqual([undefined, []]);
  });
});

describe('EX-42 titulaire des licences MIT et BSD (Q2 du 097)', () => {
  it('une adresse n’est jamais un titulaire ; sans titulaire, une licence MIT échoue', () => {
    inCache('com.example:url:1', { licences: [['MIT']], organization: 'https://example.org' });
    expect(build(['com.example:url:1']).errors).toEqual([
      expect.stringMatching(/com\.example:url:1 : titulaire introuvable/),
    ]);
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

  it('un LICENSE qui cite la MPL (même chez okhttp, hors du dossier accepté) ou une licence refusée : erreur', () => {
    inCache('org.example:lic:1.0', apache, {
      'META-INF/LICENSE': APACHE,
      'lib/COPYING': 'GNU GPL',
    });
    inCache(OKHTTP, apache, { ...archive, 'a/LICENSE.txt': 'Mozilla Public License 2.0' });
    expect(build(['org.example:lic:1.0', OKHTTP], EMBEDDED).errors).toEqual([
      expect.stringMatching(/org\.example:lic:1\.0 : lib\/COPYING cite une licence refusée/),
      expect.stringMatching(/okhttp:4\.9\.2 : a\/LICENSE\.txt cite la MPL/),
    ]);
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
