#!/usr/bin/env node
// Pages légales en ligne (ticket 096, EX-40) : `site/<chemin>/index.html`, générées depuis
// `src/config/legal/` par `renderLegalPage`, puis téléversées à la main chez l'hébergeur.
// Le rendu et la comparaison vivent dans le test Jest `src/config/legal/siteHtml.test.ts`, qui lit
// le TypeScript sans dépendance de plus ; ce script ne fait que le lancer, arguments fixes, sans shell.
// Usage : node scripts/site.mjs          écrit les quatre pages, puis vérifie site/
//         node scripts/site.mjs --check  échoue (code 1) si un fichier manque, diffère ou est en trop
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const check = args.length === 1 && args[0] === '--check';

if (args.length > 0 && !check) {
  console.error('Usage : node scripts/site.mjs [--check]');
  process.exit(2);
}

const env = { ...process.env };
if (check) delete env.SITE_WRITE;
else env.SITE_WRITE = '1';

try {
  execFileSync('npx', ['--no-install', 'jest', '--ci', 'src/config/legal/siteHtml.test.ts'], {
    cwd: ROOT,
    env,
    stdio: 'inherit',
  });
} catch {
  console.error(
    check ? 'site/ n’est plus à jour : lancer node scripts/site.mjs' : 'Échec de site/',
  );
  process.exit(1);
}
