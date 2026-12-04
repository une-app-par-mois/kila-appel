// SEC-14 : signature de version par la clé d'envoi (Play App Signing, décision du porteur Q7,
// ticket 098). Le Gradle produit par `expo prebuild` lit la clé et le versionCode dans
// l'environnement (System.getenv) : aucune valeur n'est écrite dans android/ ni dans le dépôt.
// Sans les variables, l'APK de test (assembleRelease) garde la clé de débogage publique ;
// l'AAB (bundleRelease), destiné au store, échoue.
const { withAppBuildGradle } = require('expo/config-plugins');

const SIGNING_ENV = [
  'KILA_UPLOAD_STORE_FILE',
  'KILA_UPLOAD_STORE_PASSWORD',
  'KILA_UPLOAD_KEY_ALIAS',
  'KILA_UPLOAD_KEY_PASSWORD',
];
const VERSION_CODE_ENV = 'KILA_VERSION_CODE';
const MARKER = '// SEC-14 (plugins/withReleaseSigning.js)';

// Tâches qui produisent, empaquettent ou signent un AAB de version (toute saveur comprise) :
// bundle…Release, …Release…Bundle. Comparé au nom entier (Groovy `==~`).
const BUNDLE_TASK_PATTERN = String.raw`bundle\w*Release|\w*Release\w*Bundle`;

// Une variable vide vaut absente (`!` en Groovy) ; le versionCode est un entier de 1 à 9 chiffres,
// vérifié avant toInteger() pour échouer avec un message clair.
const PREAMBLE = `${MARKER} : clé d'envoi et versionCode lus dans l'environnement.
def kilaUploadReady = [${SIGNING_ENV.map((v) => `'${v}'`).join(', ')}].every { System.getenv(it) }
def kilaVersionCodeEnv = System.getenv('${VERSION_CODE_ENV}')
if (kilaVersionCodeEnv && !(kilaVersionCodeEnv ==~ /[1-9]\\d{0,8}/)) {
    throw new GradleException("SEC-14 : KILA_VERSION_CODE doit être un entier positif.")
}
def kilaVersionCode = (kilaVersionCodeEnv ?: '1').toInteger()
gradle.taskGraph.whenReady { graph ->
    def bundling = graph.allTasks.any { it.project == project && it.name ==~ /${BUNDLE_TASK_PATTERN}/ }
    if (bundling && (!kilaUploadReady || !kilaVersionCodeEnv)) {
        throw new GradleException("SEC-14 : l'AAB exige la clé d'envoi (KILA_UPLOAD_*) et KILA_VERSION_CODE ; jamais de clé de débogage.")
    }
}

`;

const RELEASE_SIGNING = `    signingConfigs {
        release {
            if (kilaUploadReady) {
                storeFile file(System.getenv('${SIGNING_ENV[0]}'))
                storePassword System.getenv('${SIGNING_ENV[1]}')
                keyAlias System.getenv('${SIGNING_ENV[2]}')
                keyPassword System.getenv('${SIGNING_ENV[3]}')
            }
        }`;

/** Remplace une seule occurrence attendue (motif global : compte toutes les occurrences) ; sinon le
 * gabarit a changé : échec fermé. */
const replaceOnce = (text, search, replacement, what) => {
  const count =
    typeof search === 'string' ? text.split(search).length - 1 : (text.match(search) ?? []).length;
  if (count !== 1) {
    throw new Error(`SEC-14 : repère du build.gradle introuvable ou ambigu (${what}).`);
  }
  return text.replace(search, replacement);
};

/** Ajoute la signature de version au build.gradle de l'appli ; idempotent. */
const addReleaseSigning = (gradle) => {
  if (gradle.includes(MARKER)) return gradle;
  let result = replaceOnce(gradle, /^android \{$/gm, `${PREAMBLE}android {`, 'android');
  result = replaceOnce(
    result,
    /^( +)versionCode \d+$/gm,
    '$1versionCode kilaVersionCode',
    'versionCode',
  );
  result = replaceOnce(result, '    signingConfigs {', RELEASE_SIGNING, 'signingConfigs');
  return replaceOnce(
    result,
    /(release \{\n(?: +\/\/.*\n)*) +signingConfig signingConfigs\.debug\n/g,
    '$1            signingConfig kilaUploadReady ? signingConfigs.release : signingConfigs.debug\n',
    'buildTypes.release',
  );
};

const withReleaseSigning = (config) =>
  withAppBuildGradle(config, (modConfig) => {
    if (modConfig.modResults.language !== 'groovy') {
      throw new Error('SEC-14 : build.gradle en Groovy attendu.');
    }
    modConfig.modResults.contents = addReleaseSigning(modConfig.modResults.contents);
    return modConfig;
  });

module.exports = withReleaseSigning;
module.exports.BUNDLE_TASK_PATTERN = BUNDLE_TASK_PATTERN;
module.exports.SIGNING_ENV = SIGNING_ENV;
module.exports.VERSION_CODE_ENV = VERSION_CODE_ENV;
module.exports.addReleaseSigning = addReleaseSigning;
