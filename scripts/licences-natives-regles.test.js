/**
 * @jest-environment node
 */
// Tests des règles du registre des bibliothèques Android (EX-42, CONFORMITE §7) : tables fermées,
// arbre Gradle, choix de la licence, texte de l'Android SDK License dans un SDK fictif.
const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const {
  licenceIdOf,
  decide,
  parseDependencies,
  parseCompileSdk,
  sdkLicenceText,
  holderOf,
  serialize,
  REFUSED_TEXT,
} = require('./licences-natives-regles');

describe('EX-42 arbre des dépendances Gradle', () => {
  it('garde la version retenue, ignore les projets, les contraintes et les doublons', () => {
    const tree = [
      '> Task :app:dependencies',
      'releaseRuntimeClasspath - Runtime classpath of /release.',
      '+--- project :expo',
      '|    +--- androidx.core:core:1.5.0 -> 1.18.0',
      '|    +--- org.jetbrains.kotlin:kotlin-stdlib -> 2.2.20 (*)',
      '|    \\--- com.facebook.react:react-native:+ -> com.facebook.react:react-android:0.88.1',
      '|    \\--- androidx.tracing:tracing:{strictly 1.2.0} -> 1.2.0 (c)',
      '+--- androidx.core:core:1.18.0 (*)',
      '+--- androidx.collection:collection:{strictly 1.4.4}',
      '+--- me.leolin:ShortcutBadger:1.1.22',
      '\\--- androidx.collection:collection-ktx:1.4.4 (c)',
    ].join('\n');
    expect(parseDependencies(tree)).toEqual({
      coords: [
        'androidx.collection:collection:1.4.4',
        'androidx.core:core:1.18.0',
        'com.facebook.react:react-android:0.88.1',
        'me.leolin:ShortcutBadger:1.1.22',
        'org.jetbrains.kotlin:kotlin-stdlib:2.2.20',
      ],
      errors: [],
    });
  });

  it.each([
    '+--- org.example:absente:1.0 FAILED',
    '+--- org.example:etrange:{prefer 1.0} -> 1.0',
    '\\--- org.example:sans-version',
    '+--- org.example:sans-version:+',
  ])('ligne non reconnue : erreur (%s)', (line) => {
    const { coords, errors } = parseDependencies(line);
    expect(coords).toEqual([]);
    expect(errors).toEqual([expect.stringMatching(/ligne de l'arbre non reconnue/)]);
  });

  it('lit la version de compilation affichée par Gradle, couleurs comprises', () => {
    expect(parseCompileSdk('  - compileSdk:  \u001b[32m37\u001b[0m\n')).toBe('37');
    expect(parseCompileSdk('rien')).toBeUndefined();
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

  it('« BSD License » seul est ambigu : reconnu seulement avec l’adresse de Bolts (Q3)', () => {
    expect(licenceIdOf({ name: 'BSD License', url: '' })).toBeNull();
    const url = 'https://github.com/BoltsFramework/Bolts-Android/blob/master/LICENSE';
    expect(licenceIdOf({ name: 'BSD License', url })).toBe('BSD-3-Clause');
  });
});

describe('CONFORMITE §7 plusieurs licences dans un POM', () => {
  const l = (name) => ({ name, url: '' });

  it('deux licences reconnues : la première est retenue', () => {
    expect(decide('o:a:1', [l('MIT'), l('Apache-2.0')])).toEqual({ id: 'MIT' });
  });

  it.each([
    'GNU General Public License',
    'GPL-3.0',
    'AGPL-3.0',
    'LGPL-2.1',
    'SSPL-1.0',
    'MPL-2.0',
    'Mozilla Public License',
    'EPL-2.0',
    'Eclipse Public License',
    'CDDL-1.1',
    'EUPL-1.2',
    'CC-BY-SA-4.0',
  ])('licence copyleft refusée (%s), et pas seulement inconnue', (name) => {
    expect(decide('o:a:1', [l(name)]).error).toMatch(/o:a:1 : refusée/);
  });

  it('une licence refusée ou inconnue à côté d’une acceptée : erreur', () => {
    expect(decide('o:a:1', [l('GPL-2.0'), l('MIT')]).error).toMatch(/o:a:1 : refusée/);
    expect(decide('o:a:1', [l('MIT'), l('Licence maison')]).error).toMatch(/inconnue/);
  });
});

describe('EX-42 titulaire des licences MIT et BSD (Q2 du 097)', () => {
  const developers =
    '<developers><developer><name>Dev</name><organization>Ailleurs</organization></developer></developers>';
  const org = (name) =>
    `<organization><name>${name}</name><url>https://x.example</url></organization>`;
  const parent = '<parent><organization>Parent du parent</organization></parent>';

  it('organisation de premier niveau, enfant puis parents, avant les développeurs', () => {
    const child = `<project>${parent}${developers}</project>`;
    const apache = `<project>${org('The Apache Software Foundation')}</project>`;
    expect(holderOf('o:a:1', [child, apache])).toBe('The Apache Software Foundation');
    expect(holderOf('o:a:1', [child, '<project/>'])).toBe('Dev');
    expect(holderOf('o:a:1', [`<project>${org('Enfant')}</project>`, apache])).toBe('Enfant');
  });

  it('développeurs : leur nom, sinon leur organisation (brotli : « Google »)', () => {
    const devs =
      '<developers><developer><organization>Google</organization></developer></developers>';
    expect(holderOf('org.brotli:dec:0.1.2', [`<project>${devs}</project>`])).toBe('Google');
  });

  it('une adresse n’est jamais un titulaire', () => {
    const url = '<project><organization>https://example.org</organization></project>';
    expect(holderOf('o:a:1', [url])).toBeUndefined();
    const devUrl =
      '<project><developers><developer><name>www.example.org</name></developer></developers></project>';
    expect(holderOf('o:a:1', [devUrl])).toBeUndefined();
  });

  it('table fermée en dernier recours (infer-annotation, sans titulaire dans ses POM)', () => {
    const coord = 'com.facebook.infer.annotation:infer-annotation:0.18.0';
    expect(holderOf(coord, ['<project><developers></developers></project>'])).toBe('Facebook');
  });
});

describe('CONFORMITE §7 licence refusée citée dans une NOTICE ou un LICENSE', () => {
  it.each([
    'GNU General Public License',
    'GNU Lesser General Public License v2.1',
    'GPL-3.0',
    'AGPLv3',
    'Eclipse Public License 2.0',
    'CDDL 1.1',
    'Server Side Public License',
  ])('reconnaît %s', (text) => expect(REFUSED_TEXT.test(text)).toBe(true));

  it('une adresse ou un mot proche ne suffit pas (NOTICE de commons-codec)', () => {
    expect(REFUSED_TEXT.test('Copyright (C) 2002 Kevin Atkinson (kevina@gnu.org)')).toBe(false);
  });
});

describe('CONFORMITE §7 texte de l’Android SDK License (plateforme de compilation)', () => {
  let sdk;
  const platform = (dir, text) => {
    mkdirSync(join(sdk, 'platforms', dir), { recursive: true });
    writeFileSync(
      join(sdk, 'platforms', dir, 'package.xml'),
      `<x><license id="android-sdk-license" type="text">${text} &quot;SDK&quot;</license></x>`,
    );
  };
  beforeEach(() => {
    sdk = mkdtempSync(join(tmpdir(), 'kila-sdk-'));
    platform('android-36', 'Texte 36');
    platform('android-37.0', 'Texte 37');
  });
  afterEach(() => rmSync(sdk, { recursive: true, force: true }));

  it('lit la plateforme de compilation, pas la première par ordre alphabétique', () => {
    expect(sdkLicenceText(sdk, '37')).toBe('Texte 37 "SDK"');
    expect(sdkLicenceText(sdk, '36')).toBe('Texte 36 "SDK"');
  });

  it('plateforme de compilation absente, ou version inconnue : erreur', () => {
    expect(() => sdkLicenceText(sdk, '38')).toThrow(/android-38 absente/);
    expect(() => sdkLicenceText(sdk, undefined)).toThrow(/absente/);
    expect(() => sdkLicenceText(undefined, '37')).toThrow(/absente/);
  });
});

it('sérialisation stable, comparée telle quelle par --check', () => {
  const registry = { licences: { MIT: 'x' }, libraries: [] };
  expect(serialize(registry)).toBe(`${JSON.stringify(registry, null, 2)}\n`);
});
