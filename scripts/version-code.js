#!/usr/bin/env node
// Q8 (ticket 098) : versionCode Android tiré du tag de version `vX.Y.Z` = X*10000 + Y*100 + Z.
// Usage : node scripts/version-code.js [tag] ; sans argument, lit GITHUB_REF_NAME.
// Affiche le versionCode ; échoue (code 1) si le tag est mal formé, si une partie dépasse 99
// ou si la version d'app.json (seule source de la version) diffère de celle du tag.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

/** versionCode du tag ; lève une erreur au moindre écart. */
const versionCodeFromTag = (tag) => {
  const match = typeof tag === 'string' && tag.length <= 32 ? tag.match(TAG) : null;
  if (!match) throw new Error('Tag de version mal formé : vX.Y.Z attendu (ex. v1.0.0).');
  const [x, y, z] = match.slice(1).map(Number);
  if ([x, y, z].some((part) => part > 99)) {
    throw new Error('Tag de version : chaque partie doit valoir 99 au plus.');
  }
  const code = x * 10000 + y * 100 + z;
  if (code < 1) throw new Error('Tag de version : le versionCode doit valoir au moins 1.');
  return code;
};

/** versionCode du tag, après avoir vérifié qu'il désigne la version d'app.json. */
const checkRelease = (tag, appVersion) => {
  const code = versionCodeFromTag(tag);
  if (tag !== `v${appVersion}`) {
    throw new Error(`Tag ${tag} différent de la version d'app.json (${appVersion}).`);
  }
  return code;
};

const main = (tag) => {
  const app = JSON.parse(readFileSync(join(__dirname, '..', 'app.json'), 'utf8'));
  try {
    console.log(checkRelease(tag, app.expo.version));
    return 0;
  } catch (error) {
    console.error(error.message);
    return 1;
  }
};

if (require.main === module) {
  process.exitCode = main(process.argv[2] || process.env.GITHUB_REF_NAME);
}

module.exports = { checkRelease, versionCodeFromTag };
