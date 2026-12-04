#!/usr/bin/env node
// Pages légales en ligne (ticket 096, EX-40) : `site/<chemin>/index.html`, générées depuis
// `src/config/legal/` par `renderLegalPage`, puis téléversées à la main chez l'hébergeur.
// Le rendu, la vérification et la comparaison vivent dans le test Jest
// `src/config/legal/siteHtml.test.ts`, qui lit le TypeScript sans dépendance de plus ; ce script ne
// fait que le lancer, arguments fixes, sans shell.
// Usage : node scripts/site.mjs          vérifie et écrit les quatre pages, puis contrôle site/
//         node scripts/site.mjs --check  échoue (code 1) si un fichier manque, diffère ou est en trop
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Variable qui demande l'écriture au test ; valeur improbable, jamais posée par hasard. */
export const WRITE_VAR = 'KILA_SITE_WRITE';
export const WRITE_VALUE = 'ecrire-site';

/**
 * Environnement du test selon les arguments : écriture demandée sans argument ; `--check` retire
 * toujours la variable, même déjà exportée ; tout autre argument : `null` (refusé).
 */
export const siteEnv = (args, env) => {
  const out = { ...env };
  if (args.length === 0) {
    out[WRITE_VAR] = WRITE_VALUE;
    return out;
  }
  if (args.length === 1 && args[0] === '--check') {
    delete out[WRITE_VAR];
    return out;
  }
  return null;
};

const main = () => {
  const env = siteEnv(process.argv.slice(2), process.env);
  if (env === null) {
    console.error('Usage : node scripts/site.mjs [--check]');
    process.exit(2);
  }
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  try {
    execFileSync('npx', ['--no-install', 'jest', '--ci', 'src/config/legal/siteHtml.test.ts'], {
      cwd: root,
      env,
      stdio: 'inherit',
    });
  } catch {
    console.error('Contrôle de site/ en échec, voir la sortie de Jest.');
    process.exit(1);
  }
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
