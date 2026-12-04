// Règles du registre des bibliothèques Android (CONFORMITE §7, EX-42), sans archive ni dépôt :
// tables fermées, lecture de l'arbre Gradle, choix de la licence, sources des textes. Modèles SPDX
// (https://spdx.org/licenses/) pour MIT et BSD-3-Clause, titulaire lu dans le POM (décision du
// porteur du 2026-12-04, Q2) ; Android SDK License lue dans la plateforme de compilation du SDK ;
// MPL-2.0 lue dans node_modules/lightningcss. Utilisé par scripts/licences-natives.js.
const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

/** Table fermée : nom de licence d'un POM → identifiant du §7. Tout autre nom est inconnu. */
const NAMES = {
  'apache-2.0': 'Apache-2.0',
  'apache-2': 'Apache-2.0',
  'apache 2.0': 'Apache-2.0',
  'apache license 2.0': 'Apache-2.0',
  'apache license, version 2.0': 'Apache-2.0',
  'the apache license, version 2.0': 'Apache-2.0',
  'the apache software license, version 2.0': 'Apache-2.0',
  mit: 'MIT',
  'mit license': 'MIT',
  'the mit license': 'MIT',
  'bsd-3-clause': 'BSD-3-Clause',
  'android software development kit license': 'Android-SDK-License',
};
/** Noms ambigus, reconnus seulement avec l'adresse de leur texte (Q3 du 097, porteur). */
const NAMES_BY_URL = {
  'bsd license https://github.com/boltsframework/bolts-android/blob/master/license': 'BSD-3-Clause',
};
const REFUSED = /\b(A?GPL|LGPL|GNU|SSPL|MPL|Mozilla|EPL|Eclipse Public|CDDL|EUPL|CC-BY-SA)/i;
/** Licence refusée citée dans le texte d'une NOTICE ou d'un LICENSE : noms complets seulement. */
const REFUSED_TEXT =
  /General Public License|\b[AL]?GPL(v?\d|-\d|\b)|Server Side Public License|\bSSPL\b|Eclipse Public License|\bEPL\b|\bCDDL\b|Common Development and Distribution|\bEUPL\b|CC-BY-SA|Attribution-ShareAlike/i;
/** CONFORMITE §7 : Android SDK License acceptée pour ces 8 bibliothèques et elles seulement. */
const SDK_LICENSED = new Set([
  'com.google.android.gms:play-services-base',
  'com.google.android.gms:play-services-basement',
  'com.google.android.gms:play-services-tasks',
  'com.google.android.gms:play-services-stats',
  'com.google.android.gms:play-services-cloud-messaging',
  'com.google.firebase:firebase-iid-interop',
  'com.google.firebase:firebase-measurement-connector',
  'com.android.installreferrer:installreferrer',
]);
/**
 * Doubles licences connues : bibliothèques dont le POM cite aussi une licence refusée ou inconnue,
 * acceptées sous la licence indiquée. Vide : toute autre double licence fait échouer.
 */
const DUAL_LICENSED = {};
/** Titulaires absents des POM (ni organisation ni développeur, parents compris). */
const HOLDERS = { 'com.facebook.infer.annotation:infer-annotation': 'Facebook' };
/**
 * Fichiers sous une autre licence dans l'archive d'une bibliothèque acceptée : une ligne à part dans
 * le registre. MPL-2.0 acceptée pour ce seul fichier, non modifié (décision du porteur du
 * 2026-12-04, ticket 097, Q1). Une autre mention MPL, ou ce fichier absent : échec.
 */
const EMBEDDED_FILES = [
  {
    library: 'com.squareup.okhttp3:okhttp',
    entry: 'okhttp3/internal/publicsuffix/publicsuffixes.gz',
    license: 'MPL-2.0',
  },
];

const norm = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase();

/** Identifiant du §7 pour une licence de POM, ou null si le nom n'est pas dans la table. */
const licenceIdOf = ({ name, url }) =>
  NAMES[norm(name)] ?? NAMES_BY_URL[`${norm(name)} ${norm(url)}`] ?? null;

/**
 * Licence retenue pour une bibliothèque. Toutes les licences du POM doivent être reconnues, sauf
 * double licence connue (DUAL_LICENSED) ; l'Android SDK License, pour les 8 bibliothèques nommées.
 */
const decide = (coord, licences) => {
  const [group, artifact] = coord.split(':');
  const names = licences.map((l) => l.name).join(' | ') || 'aucune licence déclarée';
  const ids = licences.map(licenceIdOf);
  const dual = DUAL_LICENSED[`${group}:${artifact}`];
  if (dual && ids.includes(dual)) return { id: dual };
  if (licences.some((l) => REFUSED.test(l.name))) return { error: `${coord} : refusée (${names})` };
  if (ids.length === 0 || ids.includes(null)) {
    return { error: `${coord} : licence inconnue (${names})` };
  }
  if (ids[0] === 'Android-SDK-License' && !SDK_LICENSED.has(`${group}:${artifact}`)) {
    return { error: `${coord} : Android SDK License, bibliothèque non nommée au §7` };
  }
  return { id: ids[0] };
};

const tag = (xml, name) => xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1];
const strip = (xml, tags) =>
  tags.reduce((x, t) => x.replace(new RegExp(`<${t}>[\\s\\S]*?</${t}>`, 'g'), ''), xml);
/** Texte d'un champ, sauf une adresse (jamais un titulaire). */
const plain = (value) => {
  const found = value
    ?.replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return found && !/:\/\/|^www\./i.test(found) ? found : undefined;
};

/**
 * Titulaire, dans les POM de l'enfant puis de ses parents : d'abord l'organisation de premier
 * niveau, puis les développeurs (leur nom, sinon leur organisation), enfin la table HOLDERS.
 */
const holderOf = (coord, xmls) => {
  for (const xml of xmls) {
    const org = strip(xml, ['developers', 'contributors', 'parent']).match(
      /<organization>([\s\S]*?)<\/organization>/,
    )?.[1];
    const name = plain(org?.match(/<name>([\s\S]*?)<\/name>/)?.[1] ?? org);
    if (name) return name;
  }
  for (const xml of xmls) {
    const devs = xml.match(/<developers>([\s\S]*?)<\/developers>/)?.[1] ?? '';
    const names = [...devs.matchAll(/<developer>([\s\S]*?)<\/developer>/g)].map(
      ([, d]) => plain(d.match(/<name>([^<]*)<\/name>/)?.[1]) ?? plain(tag(d, 'organization')),
    );
    const kept = [...new Set(names.filter(Boolean))];
    if (kept.length > 0) return kept.join(', ');
  }
  const [group, artifact] = coord.split(':');
  return HOLDERS[`${group}:${artifact}`];
};

/** Contenu du fichier : comparé tel quel par --check. */
const serialize = (registry) => `${JSON.stringify(registry, null, 2)}\n`;

const COORD = /^[\w.-]+:[\w.-]+(:[\w.+-]+)?$/;
const VERSION = /^[\w.+-]+$/;

/**
 * Coordonnées « groupe:artefact:version » retenues par Gradle, triées, sans projet ni contrainte ;
 * toute ligne de dépendance non reconnue (FAILED, forme inconnue) est une erreur.
 */
const parseDependencies = (tree) => {
  const coords = new Set();
  const errors = [];
  for (const line of tree.split('\n')) {
    const rest = line.match(/[+\\]--- (.*)$/)?.[1]?.replace(/\{strictly ([\w.+-]+)\}/g, '$1');
    if (rest === undefined || rest.startsWith('project ')) continue;
    const match = rest.match(/^(\S+)(?: -> (\S+))?(?: \((\*|c|n)\))?$/);
    const [, requested, target, mark] = match ?? [];
    if (mark === 'c' || mark === 'n') continue;
    const [group, artifact, version] = (requested ?? '').split(':');
    const ok =
      match &&
      COORD.test(requested) &&
      (target ? COORD.test(target) || VERSION.test(target) : version && version !== '+');
    if (!ok) errors.push(`ligne de l'arbre non reconnue : ${rest.trim()}`);
    else if (!target) coords.add(requested);
    else if (target.includes(':')) coords.add(target);
    else coords.add(`${group}:${artifact}:${target}`);
  }
  return { coords: [...coords].sort(), errors };
};

const ANSI_COLOR = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');

/** Version de compilation affichée par Gradle (« compileSdk: 37 »), couleurs retirées. */
const parseCompileSdk = (tree) =>
  tree.replace(ANSI_COLOR, '').match(/^\s*- compileSdk:\s+(\d+)\s*$/m)?.[1];

const MIT = `MIT License

Copyright (c) <year> <copyright holders>

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

const BSD_3_CLAUSE = `BSD 3-Clause License

Copyright (c) <year> <copyright holder>.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`;

/**
 * Texte de l'Android SDK License, lu dans la plateforme de compilation du projet
 * (`platforms/android-<n>`, ou `android-<n>.0` pour les plateformes récentes). Absente : erreur.
 */
const sdkLicenceText = (sdk, compileSdk) => {
  const dirs = [`android-${compileSdk}`, `android-${compileSdk}.0`];
  const file = dirs
    .map((dir) => join(sdk ?? '', 'platforms', dir, 'package.xml'))
    .find((f) => sdk && compileSdk && existsSync(f));
  if (!file) throw new Error(`plateforme android-${compileSdk} absente du SDK (${sdk})`);
  const xml = readFileSync(file, 'utf8');
  const found = xml.match(/<license id="android-sdk-license"[^>]*>([\s\S]*?)<\/license>/)?.[1];
  if (!found) throw new Error(`Android SDK License absente de ${file}`);
  const entities = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
  return found.replace(/&(lt|gt|quot|apos|amp);/g, (_, e) => entities[e]).trim();
};

/** Texte de MPL-2.0, lu dans un paquet npm installé sous cette licence (lightningcss). */
const mplLicenceText = (root) => {
  const file = join(root, 'node_modules/lightningcss/LICENSE');
  const found = existsSync(file) ? readFileSync(file, 'utf8').trim() : '';
  return /^Mozilla Public License Version 2\.0\n/.test(found) ? found : undefined;
};

module.exports = {
  REFUSED_TEXT,
  EMBEDDED_FILES,
  TEMPLATES: { MIT, 'BSD-3-Clause': BSD_3_CLAUSE },
  licenceIdOf,
  decide,
  holderOf,
  serialize,
  parseDependencies,
  parseCompileSdk,
  sdkLicenceText,
  mplLicenceText,
};
