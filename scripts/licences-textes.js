// Tables fermées du registre des bibliothèques Android (CONFORMITE §7), et textes de référence SPDX
// (https://spdx.org/licenses/) des licences dont les bibliothèques ne livrent pas le texte (EX-42) :
// MIT et BSD-3-Clause, avec le titulaire lu dans le POM (décision du porteur du 2026-12-04, Q2).
// Apache-2.0 est lue dans les archives, l'Android SDK License dans le SDK installé, MPL-2.0 dans
// node_modules/lightningcss (scripts/licences-natives.js).

const { existsSync, readdirSync, readFileSync } = require('node:fs');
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
/** Noms ambigus, reconnus seulement avec l'adresse de leur texte (vérifiée à la main). */
const NAMES_BY_URL = {
  'bsd license https://github.com/boltsframework/bolts-android/blob/master/license': 'BSD-3-Clause',
};
const REFUSED = /\b(A?GPL|LGPL|GNU|SSPL|MPL|Mozilla|EPL|Eclipse Public|CDDL|EUPL|CC-BY-SA)/i;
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

/** Texte de l'Android SDK License, lu dans le SDK installé (fiche d'une plateforme). */
const sdkLicenceText = () => {
  const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
  const platforms = sdk ? join(sdk, 'platforms') : '';
  for (const name of existsSync(platforms) ? readdirSync(platforms).sort() : []) {
    const file = join(platforms, name, 'package.xml');
    if (!existsSync(file)) continue;
    const xml = readFileSync(file, 'utf8');
    const found = xml.match(/<license id="android-sdk-license"[^>]*>([\s\S]*?)<\/license>/)?.[1];
    if (found) {
      const entities = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
      return found.replace(/&(lt|gt|quot|apos|amp);/g, (_, e) => entities[e]).trim();
    }
  }
  return undefined;
};

/** Texte de MPL-2.0, lu dans un paquet npm installé sous cette licence (lightningcss). */
const mplLicenceText = () => {
  const file = join(__dirname, '..', 'node_modules/lightningcss/LICENSE');
  const found = existsSync(file) ? readFileSync(file, 'utf8').trim() : '';
  return /^Mozilla Public License Version 2\.0\n/.test(found) ? found : undefined;
};

module.exports = {
  sdkLicenceText,
  mplLicenceText,
  NAMES,
  NAMES_BY_URL,
  REFUSED,
  SDK_LICENSED,
  EMBEDDED_FILES,
  TEMPLATES: { MIT, 'BSD-3-Clause': BSD_3_CLAUSE },
};
