// Génération des effacements de la copie de secours (ticket 111m, ADR-010 point 8, ABS-05 ; zone
// sensible), en mémoire. La validation de « Reprendre les anciennes données » la change : la copie
// qui va être promue n'est plus celle que visaient les effacements déjà demandés, qui rendent alors
// `skipped` (`eraseSafetyCopyLocked`). Module à part : les tests qui imitent startupUpgrade.ts
// gardent le vrai compteur.

let generation = 0;

/** Génération courante, à retenir quand un effacement de la copie est demandé. */
export const safetyGeneration = (): number => generation;

/** Validation de « Reprendre », sous le verrou de la reprise (legacyResumeLocked.ts). */
export const supersedeSafetyErases = (): void => {
  generation += 1;
};

/** Tests seulement : un nouveau lancement de l'appli. */
export const resetSafetyGenerationForTests = (): void => {
  generation = 0;
};
