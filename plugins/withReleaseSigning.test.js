/**
 * @jest-environment node
 */
// SEC-14 : signature de version lue dans l'environnement, jamais de clé de débogage pour
// l'AAB ; Q8 : versionCode tiré du tag (ticket 098).
const {
  BUNDLE_TASK_PATTERN,
  SIGNING_ENV,
  addReleaseSigning,
  VERSION_CODE_ENV,
} = require('./withReleaseSigning');
const { checkRelease, versionCodeFromTag } = require('../scripts/version-code');
const app = require('../app.json');

// Extrait du build.gradle produit par `expo prebuild` (Expo 58), valeurs de débogage publiques.
const TEMPLATE = `apply plugin: "com.android.application"

def enableMinifyInReleaseBuilds = (findProperty('android.enableMinifyInReleaseBuilds') ?: false).toBoolean()

android {
    namespace 'com.jitavision.kila'
    defaultConfig {
        applicationId 'com.jitavision.kila'
        versionCode 1
        versionName "2.0.0"
    }
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution! In production, you need to generate your own keystore file.
            signingConfig signingConfigs.debug
            minifyEnabled enableMinifyInReleaseBuilds
        }
    }
}
`;

/** Bloc `release { … }` de signingConfigs, placé avant le bloc `debug` de débogage. */
const releaseSigningBlock = (gradle) => {
  const start = gradle.indexOf('    signingConfigs {');
  const block = gradle.slice(start, gradle.indexOf('        debug {', start));
  expect(block).toContain('        release {');
  return block.slice(block.indexOf('release {'));
};

describe('SEC-14 plugin withReleaseSigning', () => {
  const gradle = addReleaseSigning(TEMPLATE);

  it('SEC-14 nomme les quatre variables de la clé d’envoi', () => {
    expect(SIGNING_ENV).toEqual([
      'KILA_UPLOAD_STORE_FILE',
      'KILA_UPLOAD_STORE_PASSWORD',
      'KILA_UPLOAD_KEY_ALIAS',
      'KILA_UPLOAD_KEY_PASSWORD',
    ]);
    expect(VERSION_CODE_ENV).toBe('KILA_VERSION_CODE');
  });

  it('SEC-14 lit chaque champ de la signature dans une variable, sans valeur littérale', () => {
    const block = releaseSigningBlock(gradle);
    expect(block).toContain("storeFile file(System.getenv('KILA_UPLOAD_STORE_FILE'))");
    expect(block).toContain("storePassword System.getenv('KILA_UPLOAD_STORE_PASSWORD')");
    expect(block).toContain("keyAlias System.getenv('KILA_UPLOAD_KEY_ALIAS')");
    expect(block).toContain("keyPassword System.getenv('KILA_UPLOAD_KEY_PASSWORD')");
    // Seules chaînes du bloc : les noms des variables.
    const quoted = [...block.matchAll(/'([^']*)'/g)].map((m) => m[1]);
    expect(quoted.every((q) => SIGNING_ENV.includes(q))).toBe(true);
  });

  it('SEC-14 garde la clé de débogage pour l’APK de test seulement si les variables manquent', () => {
    expect(gradle).toContain(
      'signingConfig kilaUploadReady ? signingConfigs.release : signingConfigs.debug',
    );
    // La signature de débogage du type debug reste inchangée.
    expect(gradle.match(/signingConfig signingConfigs\.debug$/gm)).toHaveLength(1);
  });

  it('SEC-14 fait échouer la construction de l’AAB sans clé d’envoi ni versionCode (vide compris)', () => {
    expect(gradle).toContain(`it.name ==~ /${BUNDLE_TASK_PATTERN}/`);
    expect(gradle).toContain('throw new GradleException("SEC-14 : l\'AAB exige');
    // Une variable vide vaut absente : `!` en Groovy, pas `== null`.
    expect(gradle).toContain('if (bundling && (!kilaUploadReady || !kilaVersionCodeEnv)) {');
    expect(gradle).not.toContain('== null');
  });

  // Groovy `==~` compare le nom entier : le motif est ancré ici de la même façon.
  const isBundleTask = (name) => new RegExp(`^(?:${BUNDLE_TASK_PATTERN})$`).test(name);

  it.each([
    'bundleRelease',
    'signReleaseBundle',
    'packageReleaseBundle',
    'buildReleasePreBundle',
    'bundleFreeRelease',
    'signFreeReleaseBundle',
  ])('SEC-14 reconnaît une tâche de l’AAB de version : %s', (name) => {
    expect(isBundleTask(name)).toBe(true);
  });

  it.each([
    'assembleRelease',
    'createBundleReleaseJsAndAssets',
    'bundleReleaseClassesToRuntimeJar',
    'bundleDebug',
    'signDebugBundle',
    'packageRelease',
  ])('SEC-14 laisse passer une tâche de l’APK ou du débogage : %s', (name) => {
    expect(isBundleTask(name)).toBe(false);
  });

  it('Q8 lit le versionCode dans KILA_VERSION_CODE, 1 par défaut pour l’APK de test', () => {
    expect(gradle).toContain("def kilaVersionCodeEnv = System.getenv('KILA_VERSION_CODE')");
    expect(gradle).toMatch(/^ {8}versionCode kilaVersionCode$/m);
    expect(gradle).not.toMatch(/versionCode 1$/m);
  });

  it('SEC-14 refuse un KILA_VERSION_CODE qui n’est pas un entier, avec un message clair', () => {
    expect(gradle).toContain(
      'if (kilaVersionCodeEnv && !(kilaVersionCodeEnv ==~ /[1-9]\\d{0,8}/)) {',
    );
    expect(gradle).toContain(
      'throw new GradleException("SEC-14 : KILA_VERSION_CODE doit être un entier positif.")',
    );
    expect(gradle.indexOf('==~ /[1-9]')).toBeLessThan(gradle.indexOf('.toInteger()'));
  });

  it('SEC-14 ne change rien s’il est appliqué deux fois', () => {
    expect(addReleaseSigning(gradle)).toBe(gradle);
  });

  it('SEC-14 échoue si le gabarit Gradle a changé (repère introuvable)', () => {
    expect(() => addReleaseSigning(TEMPLATE.replace('    signingConfigs {', ''))).toThrow(/SEC-14/);
    const releaseType = '            signingConfig signingConfigs.debug\n            minifyEnabled';
    expect(TEMPLATE).toContain(releaseType);
    expect(() =>
      addReleaseSigning(TEMPLATE.replace(releaseType, '            minifyEnabled')),
    ).toThrow(/SEC-14/);
    expect(() => addReleaseSigning(TEMPLATE.replace('versionCode 1', ''))).toThrow(/SEC-14/);
  });

  it('SEC-14 est déclaré dans app.json', () => {
    expect(app.expo.plugins).toContain('./plugins/withReleaseSigning.js');
  });
});

// SEC-14 : le Groovy produit est figé en entier. Une égalité exacte fait échouer toute mutation
// (any/every, ==/!=, whenReady, if (true)…) que des recherches de fragments laisseraient passer.
// Le comportement réel de Gradle n'est vérifié qu'à la main (`--dry-run`, voir la fiche 098).
describe('SEC-14 Groovy produit par withReleaseSigning, figé', () => {
  const MINIMAL = `android {
    defaultConfig {
        versionCode 1
    }
    signingConfigs {
        debug {
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.debug
        }
    }
}
`;
  const EXPECTED = String.raw`// SEC-14 (plugins/withReleaseSigning.js) : clé d'envoi et versionCode lus dans l'environnement.
def kilaUploadReady = ['KILA_UPLOAD_STORE_FILE', 'KILA_UPLOAD_STORE_PASSWORD', 'KILA_UPLOAD_KEY_ALIAS', 'KILA_UPLOAD_KEY_PASSWORD'].every { System.getenv(it) }
def kilaVersionCodeEnv = System.getenv('KILA_VERSION_CODE')
if (kilaVersionCodeEnv && !(kilaVersionCodeEnv ==~ /[1-9]\d{0,8}/)) {
    throw new GradleException("SEC-14 : KILA_VERSION_CODE doit être un entier positif.")
}
def kilaVersionCode = (kilaVersionCodeEnv ?: '1').toInteger()
gradle.taskGraph.whenReady { graph ->
    def bundling = graph.allTasks.any { it.project == project && it.name ==~ /bundle\w*Release|\w*Release\w*Bundle/ }
    if (bundling && (!kilaUploadReady || !kilaVersionCodeEnv)) {
        throw new GradleException("SEC-14 : l'AAB exige la clé d'envoi (KILA_UPLOAD_*) et KILA_VERSION_CODE ; jamais de clé de débogage.")
    }
}

android {
    defaultConfig {
        versionCode kilaVersionCode
    }
    signingConfigs {
        release {
            if (kilaUploadReady) {
                storeFile file(System.getenv('KILA_UPLOAD_STORE_FILE'))
                storePassword System.getenv('KILA_UPLOAD_STORE_PASSWORD')
                keyAlias System.getenv('KILA_UPLOAD_KEY_ALIAS')
                keyPassword System.getenv('KILA_UPLOAD_KEY_PASSWORD')
            }
        }
        debug {
        }
    }
    buildTypes {
        release {
            signingConfig kilaUploadReady ? signingConfigs.release : signingConfigs.debug
        }
    }
}
`;

  it('SEC-14 produit exactement le Groovy attendu (préambule, signature, versionCode)', () => {
    expect(addReleaseSigning(MINIMAL)).toBe(EXPECTED);
  });
});

describe('Q8 versionCode tiré du tag', () => {
  it('Q8 v2.0.0 donne 20000', () => {
    expect(versionCodeFromTag('v2.0.0')).toBe(20000);
  });

  it('Q8 calcule X*10000 + Y*100 + Z aux bornes', () => {
    expect(versionCodeFromTag('v0.0.1')).toBe(1);
    expect(versionCodeFromTag('v1.2.3')).toBe(10203);
    expect(versionCodeFromTag('v99.99.99')).toBe(999999);
  });

  it.each(['v100.0.0', 'v1.100.0', 'v1.0.100'])(
    'Q8 refuse une partie au-delà de 99 : %s',
    (tag) => {
      expect(() => versionCodeFromTag(tag)).toThrow(/99/);
    },
  );

  it.each([
    '',
    '1.0.0',
    'v1.0',
    'v1.0.0-rc1',
    'v01.0.0',
    'v1.0.0 ',
    'V1.0.0',
    'v1..0',
    'refs/tags/v1.0.0',
  ])('Q8 refuse un tag mal formé : "%s"', (tag) => {
    expect(() => versionCodeFromTag(tag)).toThrow(/mal formé/);
  });

  it('Q8 refuse v0.0.0 (versionCode 0 invalide sur Android)', () => {
    expect(() => versionCodeFromTag('v0.0.0')).toThrow(/au moins 1/);
  });

  it('Q8 exige la version d’app.json égale à celle du tag', () => {
    expect(checkRelease('v2.0.0', '2.0.0')).toBe(20000);
    expect(() => checkRelease('v2.0.1', '2.0.0')).toThrow(/app\.json/);
  });

  it('Q8 app.json porte la version 2.0.0', () => {
    expect(app.expo.version).toBe('2.0.0');
  });
});
