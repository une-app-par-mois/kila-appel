// Fichiers laissés par l'ancienne version (1.1.3, 1.0.0) à la racine du cache (ticket 111f, EX-44,
// ABS-04, ABS-05 ; zone sensible). Liste blanche de motifs exacts, relevés dans le code de la 1.1.3
// (commit 33e19ac) et de la 1.0.0 (étiquette v1.0.0), noms seulement, rien n'est recopié ;
// décrits dans l'ADR-010, point 12 ;
// vérifiés sur une vraie 1.1.3 au ticket 113. Seul l'adaptateur `expoLegacyFiles.ts` liste et
// efface la racine du cache, avec `clearLegacyCache`. Erreurs sans chemin ; codes seuls au journal.
import { log } from '@/data/log';

const DATE = '\\d{2}-\\d{2}-\\d{4}';
const PERIOD = `du ${DATE} au ${DATE}`;
// Nom du groupe, ou « Tous les groupes », sans les caractères que la 1.1.3 remplace ; elle garde
// les caractères de contrôle autres que les blancs (changé après contradiction).
const GROUP = '( - [^\\\\/:*?"<>|]+)?';
// Annexes de SQLite : la 1.1.3 ouvre ses sauvegardes du cache par SQLite.
const ANNEX = '(-journal|-wal|-shm)?';

/** Noms de fichiers de l'ancienne version à la racine du cache ; ancrés, comparés en NFC. */
export const LEGACY_CACHE_PATTERNS: readonly RegExp[] = [
  // Sauvegarde : `kila-AAAAMMJJ-HHMM.jvpresence`.
  new RegExp(`^kila-\\d{8}-\\d{4}\\.jvpresence${ANNEX}$`),
  // Copie d'une restauration : `restauration-<millisecondes>.jvpresence`.
  new RegExp(`^restauration-\\d{13}\\.jvpresence${ANNEX}$`),
  // Export CSV, feuille de présence et rapport PDF.
  new RegExp(`^Présences ${PERIOD}${GROUP}\\.csv$`),
  new RegExp(`^Feuille de présence ${PERIOD}${GROUP}\\.pdf$`),
  new RegExp(`^Rapport de présence ${PERIOD}\\.pdf$`),
  // Export CSV de la 1.0.0 : `presences-AAAAMMJJ.csv`.
  /^presences-\d{8}\.csv$/,
];

/** Vrai si `name` est un nom de fichier que l'ancienne version écrit à la racine du cache. */
export const isLegacyCacheName = (name: string): boolean => {
  const nfc = name.normalize('NFC');
  return LEGACY_CACHE_PATTERNS.some((pattern) => pattern.test(nfc));
};

/** Entrée directe de la racine du cache, vue par l'adaptateur. */
export type CacheEntry = {
  name: string;
  /** Vrai pour un fichier existant ; faux pour un dossier (ou un lien vers un dossier). */
  isFile(): boolean;
  remove(): void;
};

const incomplete = () => new Error('Effacement du cache de l’ancienne version incomplet');

/**
 * Efface les fichiers de la 1.1.3 parmi les entrées de la racine (`list`), sans descendre dans les
 * sous-dossiers ; jamais un dossier. Un échec n'empêche pas les autres effacements ; à la fin,
 * rejette (sans chemin) si l'un a échoué. Journal : `LEGACY_CACHE_CLEARED` si un fichier a été
 * effacé, `LEGACY_CACHE_CLEAR_FAILED` en cas d'échec ; codes seuls (ABS-04).
 */
export const clearLegacyCache = async (list: () => CacheEntry[]): Promise<void> => {
  let entries: CacheEntry[];
  try {
    entries = list();
  } catch {
    log('LEGACY_CACHE_CLEAR_FAILED');
    throw incomplete();
  }
  let cleared = false;
  let failed = false;
  for (const entry of entries) {
    try {
      if (!isLegacyCacheName(entry.name) || !entry.isFile()) continue;
      entry.remove();
      cleared = true;
    } catch {
      failed = true;
    }
  }
  if (failed) {
    log('LEGACY_CACHE_CLEAR_FAILED');
    throw incomplete();
  }
  if (cleared) log('LEGACY_CACHE_CLEARED');
};
