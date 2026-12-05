// Erreurs des adaptateurs de fichiers de la reprise (ticket 110b, ABS-04), sorties de
// `expoLegacyFiles.ts` au ticket 111q pour sa limite de 300 lignes : une erreur native peut citer
// un chemin, elle est remplacée par un message fixe ; seul le disque plein garde son code.

const SPACE = /ENOSPC|No space left on device/;

/** Erreur native remplacée : elle peut citer le chemin. Disque plein : code `ENOSPC` seul. */
const clean = (error: unknown): Error => {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
  if (code === 'ENOSPC' || (typeof message === 'string' && SPACE.test(message))) {
    return Object.assign(new Error('Place insuffisante'), { code: 'ENOSPC' });
  }
  return new Error('Opération sur un fichier impossible');
};

/** Exécute `work` ; toute erreur est remplacée par `clean`. */
export const guarded = async <T>(work: () => T | Promise<T>): Promise<T> => {
  try {
    return await work();
  } catch (error) {
    throw clean(error);
  }
};
